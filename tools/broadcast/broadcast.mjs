// Рассылка поста всем игрокам от бота — каждому строго один раз.
//
// Запуск (PowerShell, из папки проекта):
//   $env:BOT_TOKEN = "токен от BotFather"
//   node tools/broadcast/broadcast.mjs update-2026-12             — проверка: сколько игроков получит, ничего не шлёт
//   node tools/broadcast/broadcast.mjs update-2026-12 --test 123  — отправить только игроку с id 123 (себе, посмотреть)
//   node tools/broadcast/broadcast.mjs update-2026-12 --send      — разослать всем
//
// Текст берётся из tools/broadcast/<имя>.txt. Если рядом лежит <имя>.jpg, пост уходит картинкой
// с подписью (тогда текст — не длиннее 1024 символов). Кому уже отправлено, записывается в
// tools/broadcast/sent/<имя>.json (в git не попадает) — повторный запуск дошлёт только
// тем, кому ещё не ушло, и никому не пришлёт второй раз.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const BOT = 'BattleCaser_bot';
const APP_URL = 'https://open-caser1.vercel.app';
const CHANNEL = 'https://t.me/BattleCaser';
// публичные адрес и ключ базы — те же, что в index.html (список id игроков виден всем)
const SB_URL = process.env.SB_URL || 'https://jbywybwncekaoawzqury.supabase.co';
const SB_KEY = process.env.SB_KEY || 'sb_publishable_WAL11ngzElD9llZZKnpJ9g_cWMgT1kz';
const TG_API = process.env.TG_API || 'https://api.telegram.org';
const PER_SEC = 20; // Telegram разрешает ~30 сообщений в секунду, берём с запасом

const args = process.argv.slice(2);
const name = args.find(a => !a.startsWith('--') && !/^\d+$/.test(a));
const send = args.includes('--send');
const testIdx = args.indexOf('--test');
const testId = testIdx >= 0 ? args[testIdx + 1] : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const die = msg => { console.error('✖ ' + msg); process.exit(1); };

if (!name || !/^[\w-]+$/.test(name)) die('Укажите имя поста, например: node tools/broadcast/broadcast.mjs update-2026-12');
const textFile = path.join(DIR, name + '.txt');
if (!fs.existsSync(textFile)) die('Нет файла с текстом: ' + textFile);
const text = fs.readFileSync(textFile, 'utf8').replace(/\r\n/g, '\n').trim();
const photoFile = path.join(DIR, name + '.jpg');
const photo = fs.existsSync(photoFile) ? fs.readFileSync(photoFile) : null;
const maxLen = photo ? 1024 : 4096;
if (!text || text.length > maxLen) die(`Текст пустой или длиннее ${maxLen} символов`);
if (testId !== null && !/^\d{1,20}$/.test(testId || '')) die('После --test нужен числовой id игрока');

const token = (process.env.BOT_TOKEN || '').trim();
if ((send || testId) && !/^\d+:[\w-]{30,}$/.test(token)) die('Сначала задайте токен бота: $env:BOT_TOKEN = "..."');

const sentFile = path.join(DIR, 'sent', name + '.json');
const log = fs.existsSync(sentFile) ? JSON.parse(fs.readFileSync(sentFile, 'utf8')) : { sent: [], gone: {} };
const done = new Set([...log.sent, ...Object.keys(log.gone)]);
const save = () => { fs.mkdirSync(path.dirname(sentFile), { recursive: true }); fs.writeFileSync(sentFile, JSON.stringify(log)); };

async function tg(method, body) {
  for (let attempt = 0; attempt < 5; attempt++) {
    let d;
    try {
      const r = await fetch(`${TG_API}/bot${token}/${method}`, body instanceof FormData ? { method: 'POST', body }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      d = await r.json();
    } catch (e) { await sleep(2000); continue; }
    if (d.ok) return d;
    const wait = d.parameters && d.parameters.retry_after;
    if (d.error_code === 429 && wait) { console.log(`  Telegram просит подождать ${wait} с…`); await sleep((wait + 1) * 1000); continue; }
    return d;
  }
  return { ok: false, description: 'сеть недоступна' };
}

async function playerIds() {
  const ids = [];
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${SB_URL}/rest/v1/users?select=user_id&order=user_id`, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Range: `${from}-${from + 999}` }
    });
    if (!r.ok) die('Не удалось получить список игроков: ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const rows = await r.json();
    for (const row of rows) { const id = String(row.user_id); if (/^\d{1,20}$/.test(id) && id !== '0') ids.push(id); }
    if (rows.length < 1000) break;
  }
  return [...new Set(ids)];
}

const keyboard = { inline_keyboard: [[{ text: '🎮 Играть', web_app: { url: APP_URL } }], [{ text: '📢 Наш канал', url: CHANNEL }]] };
// картинка загружается в Telegram один раз, дальше отправляется по её file_id
let photoId = null;
async function sendPost(chatId) {
  if (!photo) return tg('sendMessage', { chat_id: chatId, text, link_preview_options: { is_disabled: true }, reply_markup: keyboard });
  if (photoId) return tg('sendPhoto', { chat_id: chatId, photo: photoId, caption: text, reply_markup: keyboard });
  const form = new FormData();
  form.append('chat_id', chatId);
  form.append('caption', text);
  form.append('reply_markup', JSON.stringify(keyboard));
  form.append('photo', new Blob([photo], { type: 'image/jpeg' }), name + '.jpg');
  const d = await tg('sendPhoto', form);
  if (d.ok) photoId = d.result.photo.at(-1).file_id;
  return d;
}

// навсегда недоступные: бот заблокирован, чат не найден, аккаунт удалён
const isGone = d => d.error_code === 403 || (d.error_code === 400 && /chat not found|user not found|deactivated|PEER_ID_INVALID/i.test(d.description || ''));

if (send || testId) {
  const me = await tg('getMe', {});
  if (!me.ok) die('Токен не подошёл: ' + me.description);
  if (me.result.username !== BOT) die(`Это токен бота @${me.result.username}, а не @${BOT}`);
}

if (testId) {
  const d = await sendPost(testId);
  console.log(d.ok ? `✔ Тестовое сообщение отправлено игроку ${testId}. В список «отправлено» не записано.` : '✖ ' + d.description);
  process.exit(d.ok ? 0 : 1);
}

const all = await playerIds();
const todo = all.filter(id => !done.has(id));
console.log(`Игроков в базе: ${all.length}. Уже получили или недоступны: ${all.length - todo.length}. Осталось отправить: ${todo.length}.`);
if (!send) { console.log('Это была проверка. Чтобы разослать, добавьте --send'); process.exit(0); }

let ok = 0, gone = 0, failed = 0;
for (const [i, id] of todo.entries()) {
  const t0 = Date.now();
  const d = await sendPost(id);
  if (d.ok) { log.sent.push(id); ok++; }
  else if (isGone(d)) { log.gone[id] = (d.description || '').slice(0, 80); gone++; }
  else { failed++; console.log(`  ${id}: ${d.description}`); }
  save();
  if ((i + 1) % 50 === 0 || i + 1 === todo.length) console.log(`  ${i + 1} / ${todo.length}`);
  await sleep(Math.max(0, 1000 / PER_SEC - (Date.now() - t0)));
}
console.log(`\nГотово. Доставлено: ${ok}. Бот заблокирован или чат не найден: ${gone}. Ошибки (можно запустить ещё раз): ${failed}.`);
