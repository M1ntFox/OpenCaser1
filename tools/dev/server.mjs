// Локальная игра для тестов — без деплоя, без Telegram и без настоящей базы.
//
//   Запуск: двойной клик по dev.cmd в корне проекта
//   (или: cd tools/dev, npm install, потом node tools/dev/server.mjs из корня)
//
// Что внутри:
//   • настоящий серверный код игры (api/_lib/game.js) — те же правила, что на сайте;
//   • своя база Postgres прямо в памяти (PGlite) со всеми миграциями из supabase/;
//     после перезапуска сервера всё начинается заново;
//   • Telegram и Supabase в браузере подменяются заглушками;
//   • панель DEV в углу страницы: сменить игрока, открыть второго, добавить звёзд.
//
// Игрок выбирается в адресе: http://localhost:5179/?uid=1, ?uid=2 и т.д.
// Сервер слушает только этот компьютер (127.0.0.1) — из сети к нему не попасть.
import { PGlite } from '@electric-sql/pglite';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = Number(process.env.PORT || process.argv.slice(2).find(a => /^\d+$/.test(a)) || 5179);
const require = createRequire(import.meta.url);
const { handleAction, GameError } = require(path.join(ROOT, 'api/_lib/game.js'));
const { validateInitData } = require(path.join(ROOT, 'api/_lib/telegram.js'));
const { USER_COLUMNS } = require(path.join(ROOT, 'api/_lib/store.js'));

const BOT = '123456:LOCAL_DEV_ONLY';
const J = v => JSON.stringify(v, (k, x) => (typeof x === 'bigint' ? Number(x) : x));

// ---------- база ----------
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;`);
for (const f of ['migration_security.sql', 'migration_music.sql', 'migration_battles.sql', 'migration_features.sql']) {
  const file = path.join(ROOT, 'supabase', f);
  if (fs.existsSync(file)) await db.exec(fs.readFileSync(file, 'utf8'));
}
// Тестовые игроки: у каждого по миллиону звёзд
const PLAYERS = [
  ['1', 'Игрок 1'], ['2', 'Игрок 2'], ['3', 'Игрок 3'], ['4', 'Игрок 4']
];
for (const [id, name] of PLAYERS) {
  await db.query(`insert into users (user_id, username, balance, last_seen) values ($1, $2, 1000000, now()) on conflict do nothing`, [id, name]);
}
await db.exec(`insert into promo_codes (code, reward_type, amount, max_uses) values ('DEVTEST', 'stars', 100000, 1000) on conflict do nothing`);

const vals = obj => Object.keys(obj).map(k => (obj[k] !== null && typeof obj[k] === 'object') ? J(obj[k]) : obj[k]);
const cols = USER_COLUMNS;
const one = async (q, p) => (await db.query(q, p)).rows[0] || null;
const store = {
  getUser: id => one(`select ${cols} from users where user_id = $1`, [id]),
  insertUser(row) {
    const k = Object.keys(row);
    return one(`insert into users (${k.join(',')}) values (${k.map((_, i) => '$' + (i + 1)).join(',')}) on conflict (user_id) do nothing returning ${cols}`, vals(row));
  },
  updateUser(id, rev, patch) {
    const k = Object.keys(patch);
    return one(`update users set ${k.map((x, i) => `${x} = $${i + 1}`).join(', ')} where user_id = $${k.length + 1} and rev = $${k.length + 2} returning ${cols}`, [...vals(patch), id, rev]);
  },
  async touchUser(id, p) { await db.query(`update users set last_seen = $1 where user_id = $2`, [p.last_seen, id]); },
  async rpc(name, args) {
    const k = Object.keys(args);
    return (await db.query(`select ${name}(${k.map((x, i) => `${x} => $${i + 1}`).join(', ')}) as r`, vals(args))).rows[0].r;
  },
  getTrade: id => one(`select * from trades where id::text = $1`, [id]),
  insertTrade: r => one(`insert into trades (sender_id, receiver_id, status, sender_items, receiver_items, sender_ready, receiver_ready) values ($1,$2,$3,'[]','[]',false,false) returning *`, [r.sender_id, r.receiver_id, r.status]),
  updateTradeIfStatus: (id, st, p) => one(`update trades set status = $1 where id::text = $2 and status = any($3) returning *`, [p.status, id, st]),
  async cancelPendingTradesFrom(u) { await db.query(`update trades set status='cancelled' where sender_id=$1 and status='pending'`, [u]); },
  async listOpenBattles(n) { return (await db.query(`select * from battles where status='open' order by created_at desc limit ${Number(n)}`)).rows; },
  async listUserBattles(u, n) { return (await db.query(`select * from battles where status in ('playing','done') and (creator_id=$1 or opponent_id=$1) order by finished_at desc nulls first limit ${Number(n)}`, [u])).rows; },
  getBattle: id => one(`select * from battles where id = $1`, [id]),
  async countBattlesSince(u, since) { return (await db.query(`select id from battles where status='done' and finished_at >= $2 and (creator_id=$1 or opponent_id=$1)`, [u, since])).rows.length; },
  async countCaseBattlesSince(u, since) { return (await db.query(`select id from case_battles where status='done' and finished_at >= $2 and slots @> $1::jsonb`, [J([{ id: u }]), since])).rows.length; },
  async listOpenCaseBattles(n) { return (await db.query(`select id, creator_id, players, cases, cost, slots, status, created_at from case_battles where status='open' order by created_at desc limit ${Number(n)}`)).rows; },
  async listUserCaseBattles(u, n) { return (await db.query(`select * from case_battles where status in ('open','done') and slots @> $1::jsonb order by created_at desc limit ${Number(n)}`, [J([{ id: u }])])).rows; },
  getCaseBattle: id => one(`select * from case_battles where id = $1`, [id]),
  getReaction: (t, f) => one(`select emoji from reactions where target_id = $1 and from_id = $2`, [t, f]),
  getPromo: c => one(`select * from promo_codes where code = $1`, [c]),
  async insertRedemption(c, u) { return (await db.query(`insert into promo_redemptions (code, user_id) values ($1,$2) on conflict do nothing returning *`, [c, u])).rows.length > 0; },
  async deleteRedemption(c, u) { await db.query(`delete from promo_redemptions where code=$1 and user_id=$2`, [c, u]); }
};

// ---------- заглушки Telegram и Supabase для браузера ----------
function signInitData(user) {
  const fields = { auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'DEV', user: J(user) };
  const dcs = Object.keys(fields).sort().map(k => `${k}=${fields[k]}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT).digest();
  const hash = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  return new URLSearchParams({ ...fields, hash }).toString();
}
function stubs(uid) {
  const name = (PLAYERS.find(p => p[0] === uid) || [uid, 'Игрок ' + uid])[1];
  const user = { id: Number(uid), first_name: name };
  return `<script>
window.Telegram = { WebApp: { initData: ${J(signInitData(user))}, initDataUnsafe: { user: ${J(user)} }, expand(){}, ready(){}, HapticFeedback: null,
  openTelegramLink(u){ console.log('[dev] ссылка Telegram:', u); } } };
(function(){
  function q(table){ const d={table, columns:'*', filters:[], order:null, limit:null, single:false};
    const b={ select(c){d.columns=c;return b}, eq(c,v){d.filters.push(['eq',c,v]);return b}, neq(c,v){d.filters.push(['neq',c,v]);return b},
      gt(c,v){d.filters.push(['gt',c,v]);return b}, in(c,v){d.filters.push(['in',c,v]);return b}, order(c,o){d.order=[c,!!(o&&o.ascending)];return b}, limit(n){d.limit=n;return b},
      maybeSingle(){d.single=true;return b}, single(){d.single=true;return b},
      insert(){ return Promise.resolve({data:null,error:{message:'запись из браузера запрещена'}}) },
      update(){ d.write=true; return b }, upsert(){ d.write=true; return b }, delete(){ d.write=true; return b },
      then(res,rej){ return fetch('/dev/anon-query',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(r=>r.json()).then(res,rej) } };
    return b; }
  const ch={ on(){return ch}, subscribe(){return ch} };
  window.supabase = { createClient(){ return { from:q, channel(){return ch}, removeChannel(){} } } };
})();
</script>`;
}
// Фоновая музыка на пробу: файлы из tools/sounds/bgm (готовит tools/sounds/bgm.py), выбор в панели DEV
const BGM_DIR = path.join(ROOT, 'tools', 'sounds', 'bgm');
const bgmList = () => { try { return JSON.parse(fs.readFileSync(path.join(BGM_DIR, 'list.json'), 'utf8')); } catch { return {}; } };
// Панель DEV: кто я, сменить игрока, открыть второго в новом окне, добавить звёзд
function panel(uid, bgm) {
  const tracks = Object.keys(bgmList());
  const links = PLAYERS.map(([id, n]) => `<a href="/?uid=${id}"${id === uid ? ' class="on"' : ''}>${n}</a>`).join('');
  const other = (PLAYERS.find(p => p[0] !== uid) || PLAYERS[1])[0];
  return `<style>
#devp{position:fixed;left:8px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:9999;font:700 12px/1.2 system-ui,sans-serif}
#devp>button{background:#ffd23f;color:#0d0e1a;border:2px solid #0d0e1a;border-radius:10px;padding:6px 9px;font:inherit;cursor:pointer;box-shadow:0 2px 0 #000}
#devp .box{display:none;margin-bottom:6px;background:#fff;color:#0d0e1a;border:2px solid #0d0e1a;border-radius:12px;padding:8px;width:190px;box-shadow:0 3px 0 #000}
#devp.open .box{display:grid;gap:5px}
#devp a,#devp .box button{display:block;text-align:left;color:#0d0e1a;text-decoration:none;padding:6px 8px;border-radius:8px;background:#eef0f8;border:0;font:inherit;cursor:pointer}
#devp a.on{background:#ff4f9a;color:#fff}
#devp small{color:#5e6483;font-weight:600;padding:2px 2px 0}
</style>
<div id="devp"><div class="box"><small>Играть за:</small>${links}
<button onclick="window.open('/?uid=${other}','_blank','width=420,height=860')">Открыть второго игрока в окне</button>
<button onclick="fetch('/dev/give?uid=${uid}',{method:'POST'}).then(()=>location.reload())">+1 млн звёзд себе</button>
${tracks.length ? `<small>Музыка на фоне:</small>${tracks.map(t => `<a href="/?uid=${uid}&bgm=${t}"${t === bgm ? ' class="on"' : ''}>${t}</a>`).join('')}` : ''}
<small>Локальная игра. Перезапуск сервера — всё с нуля.</small></div>
<button onclick="this.parentNode.classList.toggle('open')">DEV · ${(PLAYERS.find(p => p[0] === uid) || [0, 'Игрок ' + uid])[1]}</button></div>`;
}

async function anonQuery(d) {
  const ident = /^[a-z_]+$/;
  if (!ident.test(d.table)) return { data: null, error: { message: 'bad table' } };
  if (d.write) return { data: null, error: { message: 'запись из браузера запрещена' } };
  const columns = d.columns === '*' ? '*' : d.columns.split(',').map(s => s.trim()).filter(c => ident.test(c)).join(', ');
  const where = []; const params = [];
  for (const [op, c, v] of d.filters) {
    if (!ident.test(c)) continue;
    params.push(v);
    if (op === 'in') where.push(`${c} = any($${params.length})`);
    else where.push(`${c} ${op === 'eq' ? '=' : op === 'neq' ? '<>' : '>'} $${params.length}`);
  }
  let sql = `select ${columns} from ${d.table}` + (where.length ? ' where ' + where.join(' and ') : '');
  if (d.order && ident.test(d.order[0])) sql += ` order by ${d.order[0]} ${d.order[1] ? 'asc' : 'desc'}`;
  if (d.limit) sql += ` limit ${Number(d.limit)}`;
  try {
    // браузер читает базу под ролью anon — с теми же запретами, что в Supabase
    const r = await db.transaction(async (tx) => {
      await tx.exec('set local role anon');
      return tx.query(sql, params);
    });
    return { data: d.single ? (r.rows[0] || null) : r.rows, error: null };
  } catch (e) {
    return { data: null, error: { message: e.message } };
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.avif': 'image/avif', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css; charset=utf-8' };
const readBody = req => new Promise(r => { let b = ''; req.on('data', c => { b += c; }); req.on('end', () => r(b)); });
const sendJSON = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(J(obj)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/game' && req.method === 'POST') {
      const auth = validateInitData(req.headers['x-telegram-init-data'], BOT);
      if (!auth) return sendJSON(res, 401, { ok: false, error: 'unauthorized', message: 'Откройте страницу заново' });
      let body; try { body = JSON.parse(await readBody(req)); } catch { body = {}; }
      try {
        const out = await handleAction(body.action, body.params, {
          store, userId: auth.user.id, tgUser: auth.user, startParam: auth.startParam, now: () => Date.now(),
          notify: async (chat, text) => console.log(`[бот → ${chat}]`, text.replace(/<\/?b>/g, '').replace(/\n+/g, ' | '))
        });
        return sendJSON(res, 200, { ok: true, ...out });
      } catch (e) {
        if (e instanceof GameError) return sendJSON(res, e.status, { ok: false, error: e.code, message: e.message, ...(e.extra || {}) });
        console.error(`[ошибка] ${body.action}:`, e.message);
        return sendJSON(res, 500, { ok: false, error: 'server_error', message: e.message });
      }
    }
    if (url.pathname === '/dev/anon-query' && req.method === 'POST') return sendJSON(res, 200, await anonQuery(JSON.parse(await readBody(req))));
    if (url.pathname === '/dev/give' && req.method === 'POST') {
      await db.query(`update users set balance = balance + 1000000, rev = rev + 1 where user_id = $1`, [url.searchParams.get('uid')]);
      return sendJSON(res, 200, { ok: true });
    }
    if (url.pathname.startsWith('/dev/bgm/')) {
      const name = path.basename(url.pathname, '.mp3');
      if (!bgmList()[name]) { res.statusCode = 404; return res.end('not found'); }
      res.setHeader('Content-Type', 'audio/mpeg'); return res.end(fs.readFileSync(path.join(BGM_DIR, name + '.mp3')));
    }
    if (url.pathname === '/version.json') return sendJSON(res, 200, { version: 'dev' });

    const rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || rel.includes('..') || /[\\/](tools|supabase|api|\.git)[\\/]/.test(rel) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404; return res.end('not found');
    }
    let data = fs.readFileSync(file);
    if (rel === '/index.html') {
      const uid = /^\d{1,12}$/.test(url.searchParams.get('uid') || '') ? url.searchParams.get('uid') : '1';
      const bgm = url.searchParams.get('bgm'), len = bgmList()[bgm];
      data = Buffer.from(data.toString('utf8')
        .replace(/const BGM = \{.*?\};/, m => (len ? `const BGM = { src: '/dev/bgm/${bgm}.mp3', len: ${len} };` : m))
        .replace('<script src="https://telegram.org/js/telegram-web-app.js"></script>', '')
        .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>', stubs(uid))
        .replace('</body>', panel(uid, bgm) + '</body>'));
      res.setHeader('Cache-Control', 'no-store');
    }
    res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    const rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (rg) {
      const a = rg[1] ? +rg[1] : 0, b = rg[2] ? Math.min(+rg[2], data.length - 1) : data.length - 1;
      res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${b}/${data.length}`);
      return res.end(data.subarray(a, b + 1));
    }
    res.end(data);
  } catch (e) {
    console.error('[ошибка]', e);
    if (!res.headersSent) sendJSON(res, 500, { ok: false, error: 'server_error', message: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Игра запущена: http://localhost:${PORT}/?uid=1`);
  console.log(`  Второй игрок:  http://localhost:${PORT}/?uid=2`);
  console.log('  Остановить — закрыть это окно или Ctrl+C\n');
  // dev.cmd просит сразу открыть игру в браузере
  if (process.argv.includes('--open')) {
    const link = `http://localhost:${PORT}/?uid=1`;
    const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', link]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [link]];
    spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).unref();
  }
});
