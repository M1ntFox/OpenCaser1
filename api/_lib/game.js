// Игровая логика на сервере. Клиент присылает только НАМЕРЕНИЕ
// («открыть кейс X», «продать предмет uid»), а результат, цены и шансы
// считаются здесь — по shared/catalog.js.
const crypto = require('crypto');
const catalog = require('../../shared/catalog.js');
const { APP_URL, BOT } = require('./telegram.js');

const {
  casesData, WALLPAPERS, MUSIC_KITS, dailyRewards, TON_PACKAGES,
  RAINBOW_COLORS, TON_BANK_TOTAL, LIMITS,
  XP, xpFor, levelInfo, xpStart, QUESTS, QUEST_REWARD, QUEST_BONUS_REWARD, questDay, questsFor, REACTIONS,
  casePrice, marketBase, marketFee, CLAN, clanWeek, clanWeekEnd,
  ACHIEVEMENTS, itemCode, RENAMED, itemName
} = catalog;
const STARS_PER_TON = 10000000;  // для опыта: 1 PON считается как 10 млн звёзд

class GameError extends Error {
  constructor(code, message, status = 400, extra = undefined) {
    super(message);
    this.code = code;
    this.status = status;
    this.extra = extra;
  }
}

// ---------------------------------------------------------------------
// Каталог предметов
// ---------------------------------------------------------------------
const ITEM_BY_KEY = new Map();   // "caseKey::name" -> { caseKey, item }
const ITEM_BY_NAME = new Map();  // name -> первое вхождение (как в клиенте)
const LEGENDARY_POOL = [];
for (const [caseKey, c] of Object.entries(casesData)) {
  for (const item of c.pool) {
    const ref = { caseKey, item };
    ITEM_BY_KEY.set(`${caseKey}::${item.name}`, ref);
    if (!ITEM_BY_NAME.has(item.name)) ITEM_BY_NAME.set(item.name, ref);
    if (item.rarity === 'legendary') LEGENDARY_POOL.push(ref);
  }
}
// старые названия ведут к тем же предметам
for (const [old, name] of Object.entries(RENAMED)) ITEM_BY_NAME.set(old, ITEM_BY_NAME.get(name));
const WALLPAPER_BY_ID = new Map(WALLPAPERS.map(w => [w.id, w]));
const MUSIC_BY_ID = new Map(MUSIC_KITS.map(k => [k.id, k]));
const FREE_MUSIC = MUSIC_KITS.filter(k => k.price === 0).map(k => k.id);
// раньше этот трек был бесплатным: у тех, кто успел поставить его в профиль, он остаётся навсегда
const LEGACY_FREE_MUSIC = ['5opka-balensiagi'].filter(id => MUSIC_BY_ID.has(id));
// Отрезок трека [начало, конец] в секундах: внутри трека, от MUSIC_CLIP_MIN до MUSIC_CLIP_MAX
function validClip(kitId, v) {
  const kit = MUSIC_BY_ID.get(kitId);
  if (!kit || !Array.isArray(v) || v.length !== 2) return null;
  const s = Math.round(Number(v[0]) * 10) / 10, e = Math.round(Number(v[1]) * 10) / 10;
  if (!Number.isFinite(s) || !Number.isFinite(e) || s < 0 || e > kit.dur) return null;
  const len = Math.round((e - s) * 10) / 10;
  if (len < LIMITS.MUSIC_CLIP_MIN || len > LIMITS.MUSIC_CLIP_MAX) return null;
  return [s, e];
}
// Свой цвет витрины хранится там же, где фон: строго «#rrggbb»
const HEX_RE = /^#[0-9a-f]{6}$/;
const RARITIES = new Set(['common', 'uncommon', 'rare', 'epic', 'legendary']);
const UID_RE = /^[A-Za-z0-9_-]{6,64}$/;
const ICON_RE = /^\.?\/images\/[A-Za-z0-9_\-/]+\.(png|gif|svg|jpe?g|webp)$/;
const PLAYER_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const TRADE_ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const MAX_INVENTORY = LIMITS.MAX_INVENTORY || 1000;

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function newUid() {
  return crypto.randomBytes(9).toString('base64url');
}

// Случайное число в [0, 100) с шагом 0.0001
function roll100() {
  return crypto.randomInt(0, 1000000) / 10000;
}

function pick(arr) {
  return arr[crypto.randomInt(0, arr.length)];
}

function toInt(v, fallback = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.trunc(n));
}

function makeItem(ref) {
  const { caseKey, item } = ref;
  return { uid: newUid(), name: item.name, rarity: item.rarity, price: item.price, icon: item.icon, caseKey };
}

function rollFromCase(caseKey) {
  const c = casesData[caseKey];
  const r = roll100();
  let sum = 0;
  for (const item of c.pool) {
    sum += item.chance;
    if (r < sum) return ITEM_BY_KEY.get(`${caseKey}::${item.name}`);
  }
  const last = c.pool[c.pool.length - 1];
  return ITEM_BY_KEY.get(`${caseKey}::${last.name}`);
}

function nftPriceFor(baseItem) {
  return Math.max(1, Math.round((baseItem.price || LIMITS.NFT_STAR_DIVISOR) / LIMITS.NFT_STAR_DIVISOR));
}

function generateNftId(existing) {
  let id;
  let tries = 0;
  do {
    id = `#NFT-${crypto.randomInt(10000, 100000)}`;
    tries++;
  } while (existing.has(id) && tries < 200);
  return id;
}

function findBase(raw) {
  if (typeof raw.name !== 'string') return null;
  if (typeof raw.caseKey === 'string') {
    const exact = ITEM_BY_KEY.get(`${raw.caseKey}::${itemName(raw.name)}`);
    if (exact) return exact;
  }
  return ITEM_BY_NAME.get(raw.name) || null;
}

function unknownItem(raw, uid) {
  const name = typeof raw.name === 'string' && raw.name.trim()
    ? raw.name.trim().slice(0, 80)
    : 'Неизвестный предмет';
  const icon = typeof raw.icon === 'string' && ICON_RE.test(raw.icon) ? raw.icon : './images/logos/upgrade.png';
  return { uid, name, rarity: 'common', price: 0, icon, unknown: true };
}

// Приводит предмет из базы к каноническому виду: цена/редкость/иконка — ТОЛЬКО из каталога.
// Предметы, которых нет в каталоге, остаются у игрока, но стоят 0.
function normalizeItem(raw, seenUids, nftIds) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  let uid = typeof raw.uid === 'string' && UID_RE.test(raw.uid) && !seenUids.has(raw.uid) ? raw.uid : newUid();
  seenUids.add(uid);

  const base = findBase(raw);
  if (!base) return unknownItem(raw, uid);
  const { caseKey, item } = base;

  if (raw.isNft) {
    const color = RAINBOW_COLORS.find(c => c.hex === raw.nftColor)
      || RAINBOW_COLORS.find(c => c.name === raw.nftColorName)
      || RAINBOW_COLORS[RAINBOW_COLORS.length - 1];
    let nftId = typeof raw.nftId === 'string' && /^#NFT-\d{5}$/.test(raw.nftId) && !nftIds.has(raw.nftId)
      ? raw.nftId
      : generateNftId(nftIds);
    nftIds.add(nftId);
    return {
      uid, name: item.name, rarity: RARITIES.has(item.rarity) ? item.rarity : 'legendary',
      price: nftPriceFor(item), icon: item.icon, caseKey,
      currency: 'ton', isNft: true, nftId,
      nftColor: color.hex, nftColorName: color.name, nftColorGlow: color.glow
    };
  }
  return { uid, name: item.name, rarity: item.rarity, price: item.price, icon: item.icon, caseKey };
}

// Управляющие и невидимые символы (zero-width, bidi-override и т.п.)
const INVISIBLE_CHARS_RE = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]', 'g');

function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(INVISIBLE_CHARS_RE, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.NAME_MAX_LENGTH);
}

function stringArray(v) {
  if (!Array.isArray(v)) return [];
  return v.filter(x => typeof x === 'string');
}

// ---------------------------------------------------------------------
// Состояние игрока
// ---------------------------------------------------------------------
function readState(row) {
  const seen = new Set();
  const nftIds = new Set();
  const inventory = (Array.isArray(row.inventory) ? row.inventory : [])
    .map(r => normalizeItem(r, seen, nftIds))
    .filter(Boolean);
  const rawShowcase = Array.isArray(row.showcase) ? row.showcase : [];
  const showcase = [0, 1, 2].map(i => (rawShowcase[i] ? normalizeItem(rawShowcase[i], seen, nftIds) : null));

  const purchasedWallpapers = [...new Set(stringArray(row.purchased_wallpapers).filter(id => WALLPAPER_BY_ID.has(id)))];
  const ew = typeof row.equipped_wallpaper === 'string' ? row.equipped_wallpaper : null;
  const equippedWallpaper = ew && (purchasedWallpapers.includes(ew) || HEX_RE.test(ew)) ? ew : null;

  // Музыка: бесплатные наборы есть у всех; колонок может не быть, пока не запущен SQL
  const musicReady = hasOwn(row, 'music_kits');
  const legacy = LEGACY_FREE_MUSIC.includes(row.equipped_music) ? [row.equipped_music] : [];
  const musicKits = [...new Set([...FREE_MUSIC, ...legacy, ...stringArray(row.music_kits).filter(id => MUSIC_BY_ID.has(id))])];
  const equippedMusic = typeof row.equipped_music === 'string' && musicKits.includes(row.equipped_music)
    ? row.equipped_music
    : null;
  const clipReady = hasOwn(row, 'music_clip');
  const musicClip = validClip(equippedMusic, row.music_clip);

  return {
    username: cleanName(row.username) || 'Игрок',
    musicReady,
    musicKits,
    equippedMusic,
    clipReady,
    musicClip,
    // Листики (осенний ивент) отменены: остаток и реферальные начисления,
    // которые база ещё кладёт в autumn_leaves, переводятся в звёзды 1:1
    balance: toInt(row.balance) + toInt(row.autumn_leaves),
    ton: toInt(row.ton_balance),
    leaves: 0,
    inventory,
    showcase,
    lastDailyClaim: row.last_daily_claim || null,
    dailyStreak: toInt(row.daily_streak),
    redeemedLegacy: stringArray(row.redeemed_promo_codes).map(c => c.toUpperCase()),
    purchasedWallpapers,
    equippedWallpaper,
    referralsCount: toInt(row.referrals_count),
    referralsEarnings: toInt(row.referrals_earnings),
    lastCaseOpen: row.last_case_open || null,
    // колонка осталась от удалённого осеннего ивента — теперь здесь пауза бесплатного кейса
    lastFreeOpen: row.autumn_last_play || null,
    createdAt: row.created_at || null,
    // уровни и задания: колонки появляются после supabase/migration_features.sql
    featuresReady: hasOwn(row, 'xp'),
    xp: toInt(row.xp),
    levelPaid: Math.max(1, toInt(row.level_paid, 1)),
    quests: readQuests(row.quests),
    // статистика и достижения: колонки появляются после supabase/migration_stats.sql
    statsReady: hasOwn(row, 'stats'),
    stats: readStats(row.stats),
    wins: toInt(row.wins),     // победы и битвы считает сама база, отсюда их не пишем
    games: toInt(row.games),
    title: badgeId(row.title, 'title'),
    frame: badgeId(row.frame, 'frame'),
    week: { w: typeof row.wk === 'string' ? row.wk : null, price: toInt(row.wk_price), item: row.wk_item ? { ...row.wk_item, name: itemName(row.wk_item.name) } : null }
  };
}

// ---------------------------------------------------------------------
// Статистика и достижения
// ---------------------------------------------------------------------
const ACH_BY_ID = new Map(ACHIEVEMENTS.map(a => [a.id, a]));
const badgeId = (id, kind) => (ACH_BY_ID.has(id) && ACH_BY_ID.get(id)[kind] ? id : null);
const CODE_LEN = itemCode('').length;
// коды всех предметов каждого кейса — чтобы понять, собран ли он целиком
const CASE_CODES = new Map(Object.entries(casesData).map(([k, v]) => [k, [...new Set(v.pool.map(i => itemCode(i.name)))]]));
const RENAMED_CODES = new Map(Object.entries(RENAMED).map(([old, name]) => [itemCode(old), itemCode(name)]));
const codesOf = str => {
  const out = new Set();
  if (typeof str === 'string') for (let i = 0; i + CODE_LEN <= str.length; i += CODE_LEN) {
    const code = str.slice(i, i + CODE_LEN);
    out.add(RENAMED_CODES.get(code) || code);
  }
  return out;
};

function readStats(raw) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const b = s.best && typeof s.best === 'object' ? ITEM_BY_NAME.get(s.best.name) : null;
  const col = {};
  // col: кейс → 1 (собран целиком) или коды найденных предметов подряд
  if (s.col && typeof s.col === 'object') {
    for (const k of Object.keys(s.col)) if (CASE_CODES.has(k) && (s.col[k] === 1 || typeof s.col[k] === 'string')) col[k] = s.col[k];
  }
  return {
    open: toInt(s.open), leg: toInt(s.leg), up: toInt(s.up), risk: toInt(s.risk), nft: toInt(s.nft),
    best: b ? dropOf({ ...b.item, caseKey: b.caseKey }) : null,
    col,
    ach: stringArray(s.ach).filter(id => ACH_BY_ID.has(id)),
    // новичок: сколько миллисекунд отыграл (null — бонусы открыты, в т.ч. у всех старых игроков),
    // когда был последний «пульс», сколько звёзд ждёт от друга и кто пригласил (ещё не получил награду)
    play: s.play === undefined || s.play === null ? null : toInt(s.play),
    beat: toInt(s.beat), wel: toInt(s.wel),
    ref: typeof s.ref === 'string' && /^\d{1,20}$/.test(s.ref) ? s.ref : null
  };
}

// ----- Бонусы после 10 минут игры -----
// Время копится «пульсом» (раз в 15 секунд, только пока игра на экране); перерыв длиннее MAX_BEAT не считается.
const MAX_BEAT = 40000;
const sinceBeat = (st, now) => (st.stats.beat && now > st.stats.beat && now - st.stats.beat <= MAX_BEAT ? now - st.stats.beat : 0);
function unlockLeft(st, now) {
  if (!st.statsReady || st.stats.play === null) return 0;
  return Math.max(0, LIMITS.UNLOCK_SEC * 1000 - st.stats.play - sinceBeat(st, now));
}
function requireUnlocked(st, now) {
  const left = unlockLeft(st, now);
  if (left > 0) throw new GameError('locked', `Бонусы откроются через ${Math.ceil(left / 60000)} мин игры`, 403, { unlockMs: left });
}
async function tickPlay(ctx) {
  try {
    const res = await mutate(ctx, (st, now) => {
      if (!st.statsReady || st.stats.play === null) return { open: true };
      st.stats.play += sinceBeat(st, now);
      st.stats.beat = now;
      if (st.stats.play < LIMITS.UNLOCK_SEC * 1000) return {};
      const welcome = st.stats.wel;
      st.balance += welcome;
      st.stats.play = null; st.stats.beat = 0; st.stats.wel = 0;
      return { unlocked: true, welcome };
    });
    if (res.unlocked) return { unlocked: true, welcome: res.welcome, state: res.state };
    return { unlockMs: res.state.unlockMs };
  } catch (e) {
    return {};   // не сохранилось — досчитается в следующий раз
  }
}
// Награда пригласившему: друг поиграл по-настоящему. Повторно база не заплатит (одна запись на друга).
async function payReferrer(ctx, referrer) {
  try {
    const me = await ctx.store.getUser(ctx.userId);
    const refRow = await ctx.store.getUser(referrer);
    const name = cleanName(me && me.username) || 'Друг';
    const reward = refRow ? toInt(await creditReferral(ctx, refRow, name)) : 0;
    await mutate(ctx, (st) => { st.stats.ref = null; return {}; });
    if (reward && ctx.notify) {
      await ctx.notify(referrer, `👥 <b>${htmlEsc(name)} дошёл до ${LIMITS.REFERRAL_LEVEL}-го уровня!</b>\n\nВам за друга: +${fmtStars(reward)} ⭐`);
    }
  } catch (e) {
    console.error('referral reward failed:', e.message);   // отметка осталась — попробуем при следующем действии
  }
}
const creditReferral = (ctx, refRow, name) => ctx.store.rpc('credit_referral', {
  p_referrer: String(refRow.user_id),
  p_referee: ctx.userId,
  p_referee_name: name,
  p_base: Math.min(LIMITS.REFERRAL_MAX_REWARD, LIMITS.REFERRAL_BASE_REWARD + toInt(refRow.referrals_count) * LIMITS.REFERRAL_STEP_REWARD),
  p_step: 0
});
// что показываем в статистике, топе и ленте
function dropOf(it) {
  return { name: itemName(it.name), icon: it.icon, rarity: it.rarity, price: it.price, ...(it.currency === 'ton' ? { currency: 'ton' } : {}) };
}

// Всё, что побывало в рюкзаке или на витрине, попадает в коллекцию
function collectItems(st) {
  const fresh = new Map();
  for (const it of [...st.inventory, ...st.showcase]) {
    if (!it || it.unknown || !it.caseKey || st.stats.col[it.caseKey] === 1) continue;
    if (!fresh.has(it.caseKey)) fresh.set(it.caseKey, codesOf(st.stats.col[it.caseKey]));
    fresh.get(it.caseKey).add(itemCode(it.name));
  }
  for (const [k, set] of fresh) st.stats.col[k] = CASE_CODES.get(k).every(x => set.has(x)) ? 1 : [...set].join('');
}
const fullCases = st => Object.values(st.stats.col).filter(v => v === 1).length;
function achValues(st) {
  const s = st.stats;
  return { open: s.open, leg: s.leg, up: s.up, risk: s.risk, nft: s.nft, best: s.best ? s.best.price : 0, cases: fullCases(st), wins: st.wins, level: levelInfo(st.xp).level };
}
// новые достижения: записываются навсегда, даже если потом всё продать
function settleAch(st) {
  if (!st.statsReady || LIMITS.ACHIEVEMENTS_OFF) return [];
  const v = achValues(st);
  const got = ACHIEVEMENTS.filter(a => !st.stats.ach.includes(a.id) && v[a.stat] >= a.target).map(a => a.id);
  st.stats.ach.push(...got);
  return got;
}
// есть ли за что выдать награду: опыт и победы приходят из битв мимо mutate
function hasPending(st) {
  if (st.featuresReady && levelInfo(st.xp).level > st.levelPaid) return true;
  if (!st.statsReady || LIMITS.ACHIEVEMENTS_OFF) return false;
  const v = achValues(st);
  return ACHIEVEMENTS.some(a => !st.stats.ach.includes(a.id) && v[a.stat] >= a.target);
}
// выпавшее из кейса: счётчики, лучший дроп за всё время и за неделю
function countDrops(st, now, items, paid) {
  if (!st.statsReady) return;
  if (paid) {
    st.stats.open += items.length;
    st.stats.leg += items.filter(i => i.rarity === 'legendary').length;
  }
  const top = items.reduce((a, b) => (b.price > a.price ? b : a));
  if (!st.stats.best || top.price > st.stats.best.price) st.stats.best = dropOf(top);
  const w = clanWeek(now);
  if (st.week.w !== w || top.price > st.week.price) st.week = { w, price: top.price, item: dropOf(top) };
}
function publicStats(st) {
  if (!st.statsReady) return null;
  // ближе всего к полному кейсу — подсказка к достижению «Собрал весь кейс»
  let near = null;
  for (const [k, v] of Object.entries(st.stats.col)) {
    if (v === 1) continue;
    const n = codesOf(v).size, of = CASE_CODES.get(k).length;
    if (!near || of - n < near.of - near.n || (of - n === near.of - near.n && of > near.of)) near = { k, n, of };
  }
  const off = LIMITS.ACHIEVEMENTS_OFF;
  return { ...achValues(st), best: st.stats.best, games: st.games, ach: off ? [] : st.stats.ach, title: off ? null : st.title, frame: off ? null : st.frame, near };
}

// ----- Живая лента -----
const FEED_MIN = 5000;
// в ленту идёт не всё подряд: легендарки и то, что окупило кейс хотя бы в пять раз
function notableDrops(caseKey, items) {
  const c = casesData[caseKey];
  const cost = c.price * (c.currency === 'ton' ? STARS_PER_TON : 1);
  return items.filter(i => i.price >= FEED_MIN && i.price >= cost && (i.rarity === 'legendary' || i.price >= cost * 5))
    .sort((a, b) => b.price - a.price).slice(0, 3);
}
async function addFeed(ctx, name, kind, items) {
  if (!items.length) return;
  try {
    await ctx.store.rpc('feed_add', { p_user: ctx.userId, p_name: name, p_rows: items.map(i => ({ kind, item: dropOf(i) })) });
  } catch (e) {
    // ленты ещё нет (не запущен SQL) — кейс всё равно открыт
  }
}
async function readFeed(ctx, after) {
  try {
    const list = await ctx.store.rpc('feed_list', { p_after: toInt(after), p_limit: 15, p_delay: 7 });
    return (Array.isArray(list) ? list : []).map(r => ({
      id: toInt(r.id), userId: String(r.user_id), name: cleanName(r.name) || 'Игрок', kind: String(r.kind),
      item: dropOf({ name: String(r.item && r.item.name || ''), icon: String(r.item && r.item.icon || ''), rarity: String(r.item && r.item.rarity || ''), price: toInt(r.item && r.item.price), currency: r.item && r.item.currency }),
      at: iso(r.created_at)
    }));
  } catch (e) {
    return [];
  }
}

function readQuests(q) {
  const ok = q && typeof q === 'object' && !Array.isArray(q) && typeof q.day === 'string';
  const c = {};
  if (ok && q.c && typeof q.c === 'object') {
    for (const [k, v] of Object.entries(q.c)) if (/^[a-z_]{1,20}$/.test(k)) c[k] = toInt(v);
  }
  return {
    day: ok ? q.day : '',
    c,
    done: ok ? stringArray(q.done).filter(id => QUESTS.some(x => x.id === id)) : [],
    bonus: ok && q.bonus === true,
    x0: ok && Number.isFinite(Number(q.x0)) && q.x0 !== null ? toInt(q.x0) : null,
    ...weekPart(q)
  };
}
// Неделя клана живёт рядом с заданиями: w — какая неделя, w0 — опыт на её начало,
// cl — какие награды клана за неё уже забраны
function weekPart(q) {
  if (!q || typeof q !== 'object' || typeof q.w !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(q.w)) return {};
  return { w: q.w, w0: toInt(q.w0), cl: Array.isArray(q.cl) ? q.cl.filter(i => Number.isInteger(i) && i >= 0 && i < CLAN.TIERS.length) : [] };
}

// Опыт и счётчики заданий меняются внутри mutate — вместе с остальным состоянием
function gainXp(st, n) {
  if (st.featuresReady && n > 0) st.xp += Math.floor(n);
}
function questBump(st, now, counter, n = 1) {
  if (!st.featuresReady || !(n > 0)) return;
  const day = questDay(now);
  if (st.quests.day !== day) st.quests = { day, c: {}, done: [], bonus: false, ...weekPart(st.quests) };
  st.quests.c[counter] = (st.quests.c[counter] || 0) + n;
}
// Дневной потолок опыта. Считаем от опыта на начало дня (quests.x0) — так он касается
// и опыта, который начисляют SQL-функции битв мимо этого кода.
function xpBase(st) {
  // нет отметки (старый игрок или первый заход): не больше начала следующего неоплаченного уровня
  return Math.min(st.xp, xpStart(st.levelPaid + 1));
}
function startXpDay(st, now) {
  if (!st.featuresReady) return;
  const day = questDay(now);
  if (st.quests.day !== day) {
    // опыт, пришедший после последнего захода, засчитываем в прошлый день — в его потолок
    const prev = st.quests.x0 !== null ? st.quests.x0 : xpBase(st);
    st.xp = Math.min(st.xp, prev + XP.DAILY_CAP);
    st.quests = { day, c: {}, done: [], bonus: false, x0: st.xp, ...weekPart(st.quests) };
  } else if (st.quests.x0 === null) {
    st.quests.x0 = xpBase(st);
  }
  const week = clanWeek(now);
  if (st.quests.w !== week) Object.assign(st.quests, { w: week, w0: st.xp, cl: [] });
}
function capXp(st) {
  if (st.featuresReady && st.quests.x0 !== null) st.xp = Math.min(st.xp, st.quests.x0 + XP.DAILY_CAP);
}
function xpToday(st, now) {
  if (!st.featuresReady || st.quests.day !== questDay(now) || st.quests.x0 === null) return 0;
  return Math.max(0, Math.min(XP.DAILY_CAP, st.xp - st.quests.x0));
}

// Новый уровень — сразу награда звёздами (за все пройденные уровни, если опыт пришёл из битв)
function settleLevel(st) {
  if (!st.featuresReady) return null;
  const { level } = levelInfo(st.xp);
  if (level <= st.levelPaid) return null;
  let reward = 0;
  for (let l = st.levelPaid + 1; l <= level; l++) reward += l * XP.LEVEL_REWARD;
  st.levelPaid = level;
  st.balance += reward;
  return { level, reward };
}

// Поля, которые сервер записывает при любом изменении игрока
function statePatch(st) {
  return {
    username: st.username,
    balance: st.balance,
    ton_balance: st.ton,
    autumn_leaves: st.leaves,
    inventory: st.inventory,
    showcase: st.showcase,
    last_daily_claim: st.lastDailyClaim,
    daily_streak: st.dailyStreak,
    purchased_wallpapers: st.purchasedWallpapers,
    equipped_wallpaper: st.equippedWallpaper,
    last_case_open: st.lastCaseOpen,
    autumn_last_play: st.lastFreeOpen,
    ...(st.musicReady ? {
      music_kits: st.musicKits.filter(id => !FREE_MUSIC.includes(id)),
      equipped_music: st.equippedMusic
    } : {}),
    ...(st.clipReady ? { music_clip: st.musicClip } : {}),
    ...(st.featuresReady ? { xp: st.xp, level_paid: st.levelPaid, quests: st.quests } : {}),
    ...(st.statsReady ? { stats: st.stats, title: st.title, frame: st.frame, wk: st.week.w, wk_price: st.week.price, wk_item: st.week.item } : {})
  };
}

const CANONICAL_KEYS = ['inventory', 'showcase', 'purchased_wallpapers', 'equipped_wallpaper', 'balance', 'ton_balance', 'autumn_leaves'];

function needsPersist(row, st) {
  const patch = statePatch(st);
  return CANONICAL_KEYS.some(k => JSON.stringify(patch[k] ?? null) !== JSON.stringify(row[k] ?? null));
}

function publicState(st, userId, now) {
  return {
    userId,
    username: st.username,
    balance: st.balance,
    tonBalance: st.ton,
    inventory: st.inventory,
    showcase: st.showcase,
    lastDailyClaim: st.lastDailyClaim,
    dailyStreak: st.dailyStreak,
    purchasedWallpapers: st.purchasedWallpapers,
    equippedWallpaper: st.equippedWallpaper,
    musicKits: st.musicKits,
    equippedMusic: st.equippedMusic,
    musicClip: st.musicClip,
    referralsCount: st.referralsCount,
    referralsEarnings: st.referralsEarnings,
    featuresReady: st.featuresReady,
    xp: st.xp,
    level: levelInfo(st.xp),
    xpToday: xpToday(st, now),
    xpCap: XP.DAILY_CAP,
    stats: publicStats(st),
    unlockMs: unlockLeft(st, now),
    welcomeWait: st.stats.wel,
    serverTime: now
  };
}

// Прочитать → изменить → записать, только если никто не успел изменить игрока раньше.
async function mutate(ctx, fn) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    const now = ctx.now();
    startXpDay(st, now);
    const result = (await fn(st, now)) || {};
    capXp(st);
    const levelUp = settleLevel(st);
    if (levelUp) result.levelUp = levelUp;
    if (st.statsReady) collectItems(st);
    const newAch = settleAch(st);
    const patch = statePatch(st);
    const rev = toInt(row.rev);
    patch.rev = rev + 1;
    const saved = await ctx.store.updateUser(ctx.userId, rev, patch);
    if (saved) {
      if (newAch.length) ctx.newAch = [...(ctx.newAch || []), ...newAch];  // уйдут с ответом, см. handleAction
      if (st.stats.ref && st.stats.play === null && levelInfo(st.xp).level >= LIMITS.REFERRAL_LEVEL) ctx.payRef = st.stats.ref;
      return { ...result, state: publicState(readState(saved), ctx.userId, now) };
    }
  }
  throw new GameError('busy', 'Сервер занят, попробуйте ещё раз.', 409);
}

function requireItem(st, uid) {
  if (typeof uid !== 'string') throw new GameError('bad_request', 'Не указан предмет');
  const idx = st.inventory.findIndex(it => it.uid === uid);
  if (idx === -1) throw new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
  return idx;
}

function intIn(v, min, max, name) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new GameError('bad_request', `Неверный параметр: ${name}`);
  return n;
}

function getDailyStatus(st, now) {
  if (!st.lastDailyClaim) return { canClaim: true, nextDayIndex: 0 };
  const diffMs = now - Date.parse(st.lastDailyClaim);
  if (!Number.isFinite(diffMs)) return { canClaim: true, nextDayIndex: 0 };
  const hours = diffMs / 3600000;
  if (hours < 24) return { canClaim: false, remainingMs: 24 * 3600000 - diffMs };
  if (hours < 48) {
    const idx = st.dailyStreak >= dailyRewards.length ? 0 : st.dailyStreak;
    return { canClaim: true, nextDayIndex: idx };
  }
  return { canClaim: true, nextDayIndex: 0, streakReset: true };
}

function parseReferrer(startParam) {
  if (typeof startParam !== 'string') return null;
  const m = startParam.trim().match(/^ref_?(\d{1,20})$/i) || startParam.trim().match(/^(\d{1,20})$/);
  return m ? m[1] : null;
}

function mapRpcError(e) {
  const msg = String(e && e.message || '');
  if (msg.includes('trade_not_found')) return new GameError('trade_not_found', 'Обмен не найден', 404);
  if (msg.includes('trade_not_active')) return new GameError('trade_not_active', 'Обмен уже завершён или отменён', 409);
  if (msg.includes('not_participant')) return new GameError('forbidden', 'Это не ваш обмен', 403);
  return e;
}

async function freshState(ctx) {
  const row = await ctx.store.getUser(ctx.userId);
  if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
  const st = readState(row);
  // победа в битве могла открыть достижение — сохранить его сразу
  if (st.statsReady && hasPending(st)) return (await mutate(ctx, () => ({}))).state;
  return publicState(st, ctx.userId, ctx.now());
}

// ---------------------------------------------------------------------
// Действия
// ---------------------------------------------------------------------
const actions = {
  // Вход в игру: создаёт профиль (с реферальным бонусом) или загружает существующий
  async init(ctx) {
    const { store, userId } = ctx;
    let row = await store.getUser(userId);
    let welcomeBonus = 0;
    let setup = null;   // что записать только что созданному игроку

    if (!row) {
      const tgName = cleanName([ctx.tgUser && ctx.tgUser.first_name, ctx.tgUser && ctx.tgUser.last_name].filter(Boolean).join(' '));
      const referrer = parseReferrer(ctx.startParam);
      const refRow = referrer && referrer !== userId ? await store.getUser(referrer) : null;
      const welcome = refRow ? LIMITS.REFERRAL_WELCOME_STARS : 0;

      const inserted = await store.insertUser({
        user_id: userId,
        username: tgName || 'Игрок',
        balance: 1000,
        ton_balance: 0,
        autumn_leaves: 0,
        inventory: [],
        showcase: [null, null, null],
        last_daily_claim: null,
        daily_streak: 0,
        redeemed_promo_codes: [],
        purchased_wallpapers: [],
        equipped_wallpaper: null,
        referred_by: refRow ? referrer : null,
        rev: 0,
        created_at: new Date(ctx.now()).toISOString()
      });

      if (inserted) {
        row = inserted;
        if (hasOwn(row, 'stats')) {
          // бонусы откроются после 10 минут игры, пригласивший получит награду, когда друг дойдёт до 2-го уровня
          setup = (st) => { st.stats.play = 0; st.stats.beat = 0; st.stats.wel = welcome; st.stats.ref = refRow ? referrer : null; return {}; };
        } else if (refRow) {
          welcomeBonus = welcome;
          setup = (st) => { st.balance += welcome; return {}; };
          await creditReferral(ctx, refRow, tgName || 'Друг').catch(e => console.error('credit_referral failed:', e.message));
        }
      } else {
        row = await store.getUser(userId);
        if (!row) throw new GameError('no_user', 'Не удалось создать профиль', 500);
      }
    }

    const st = readState(row);
    if (setup || needsPersist(row, st) || hasPending(st) || (st.statsReady && !row.stats)) {
      // Однократная «чистка»: uid у предметов, цены из каталога, валидные обои
      const res = await mutate(ctx, setup || (() => ({})));
      return { state: res.state, welcomeBonus, levelUp: res.levelUp, gifts: await takeGifts(ctx) };
    }
    return { state: publicState(st, userId, ctx.now()), welcomeBonus, gifts: await takeGifts(ctx) };
  },

  async heartbeat(ctx, params) {
    // пока игрок в игре, сюда же приходят подарки от других игроков и живая лента
    const [, gifts, feed, play] = await Promise.all([
      ctx.store.touchUser(ctx.userId, { last_seen: new Date(ctx.now()).toISOString() }),
      takeGifts(ctx),
      readFeed(ctx, params.feed),
      params.play ? tickPlay(ctx) : {}   // новичок: копим 10 минут до бонусов
    ]);
    return { ...play, ...(feed.length ? { feed } : {}), ...(gifts.length ? { gifts, state: await freshState(ctx) } : {}) };
  },

  async open_case(ctx, params) {
    const caseKey = params.caseKey;
    if (typeof caseKey !== 'string' || !hasOwn(casesData, caseKey)) throw new GameError('bad_request', 'Кейс не найден');
    const c = casesData[caseKey];
    const qty = intIn(params.qty ?? 1, 1, c.price === 0 ? LIMITS.FREE_CASE_MAX_QTY : LIMITS.MAX_CASES_PER_OPEN, 'qty');
    const currency = c.currency || 'stars';
    let tonSpent = 0;

    const res = await mutate(ctx, (st, now) => {
      tonSpent = 0;
      // у кейса дня цена со скидкой; игра присылает цену, которую видел игрок, — если в полночь
      // кейс дня сменился, дороже без спроса не спишем
      const price = casePrice(caseKey, questDay(now));
      const total = price * qty;
      if (params.price !== undefined && toInt(params.price) < price) {
        throw new GameError('price_changed', 'Кейс дня сменился — цена обновилась', 409);
      }
      // у бесплатного и платных кейсов свои паузы, друг другу они не мешают
      const free = c.price === 0;
      const last = free ? st.lastFreeOpen : st.lastCaseOpen;
      const cooldown = free ? LIMITS.FREE_CASE_COOLDOWN_MS : LIMITS.CASE_OPEN_COOLDOWN_MS;
      if (last && now - Date.parse(last) < cooldown) {
        throw new GameError('too_fast', 'Слишком быстро! Подождите пару секунд.', 429);
      }
      if (st.inventory.length + qty > MAX_INVENTORY) {
        throw new GameError('inventory_full', `Инвентарь переполнен (максимум ${MAX_INVENTORY}). Продайте лишние предметы.`);
      }
      if (currency === 'ton') {
        if (st.ton < total) throw new GameError('no_funds', 'Недостаточно PON!');
        st.ton -= total;
        tonSpent = total;
      } else {
        if (st.balance < total) throw new GameError('no_funds', 'Недостаточно средств!');
        st.balance -= total;
      }
      const items = [];
      for (let i = 0; i < qty; i++) items.push(makeItem(rollFromCase(caseKey)));
      for (const it of items) st.inventory.unshift(it);
      countDrops(st, now, items, !free);
      if (free) st.lastFreeOpen = new Date(now).toISOString();
      else {
        st.lastCaseOpen = new Date(now).toISOString();
        // опыт и задания — только за платные кейсы
        const spent = currency === 'ton' ? total * STARS_PER_TON : total;
        gainXp(st, xpFor(spent));
        questBump(st, now, 'open', qty);
        if (c.price * (currency === 'ton' ? STARS_PER_TON : 1) > 10000) questBump(st, now, 'open_big', qty);
      }
      return { items };
    });

    if (tonSpent > 0) {
      try {
        await ctx.store.rpc('ton_bank_adjust', { p_delta: tonSpent, p_cap: TON_BANK_TOTAL });
      } catch (e) {
        console.error('ton_bank return failed:', e.message);
      }
    }
    await addFeed(ctx, res.state.username, 'case', notableDrops(caseKey, res.items));
    return res;
  },

  async sell(ctx, params) {
    const uids = params.uids;
    if (!Array.isArray(uids) || uids.length === 0 || uids.length > MAX_INVENTORY || !uids.every(u => typeof u === 'string')) {
      throw new GameError('bad_request', 'Не указаны предметы');
    }
    const wanted = new Set(uids);
    return mutate(ctx, (st, now) => {
      let stars = 0;
      let ton = 0;
      let sold = 0;
      st.inventory = st.inventory.filter(it => {
        if (!wanted.has(it.uid)) return true;
        if (it.currency === 'ton') ton += it.price; else stars += it.price;
        sold++;
        return false;
      });
      if (sold === 0) throw new GameError('item_not_found', 'Предметы не найдены. Обновите инвентарь.', 404);
      st.balance += stars;
      st.ton += ton;
      questBump(st, now, 'sell', sold);
      return { sold, stars, ton };
    });
  },

  async sell_all(ctx) {
    return mutate(ctx, (st, now) => {
      if (st.inventory.length === 0) throw new GameError('empty', 'Инвентарь пуст!');
      let stars = 0;
      let ton = 0;
      for (const it of st.inventory) {
        if (it.currency === 'ton') ton += it.price; else stars += it.price;
      }
      const sold = st.inventory.length;
      st.inventory = [];
      st.balance += stars;
      st.ton += ton;
      questBump(st, now, 'sell', sold);
      return { sold, stars, ton };
    });
  },

  async upgrade(ctx, params) {
    const target = typeof params.targetName === 'string' ? ITEM_BY_NAME.get(params.targetName) : null;
    if (!target) throw new GameError('bad_request', 'Желаемый предмет не найден');
    const res = await mutate(ctx, (st, now) => {
      const idx = requireItem(st, params.uid);
      const mine = st.inventory[idx];
      if (!(mine.price > 0)) throw new GameError('bad_request', 'Этот предмет нельзя апгрейдить');
      // NFT стоят в PON, а шанс считается в звёздах — их апгрейдить нельзя
      if (mine.currency === 'ton' || mine.isNft) throw new GameError('bad_request', 'NFT нельзя апгрейдить — их можно продать или обменять');
      const exact = (mine.price / target.item.price) * 100;
      const shown = Math.round(exact);
      if (shown < LIMITS.UPGRADE_MIN_CHANCE || shown > LIMITS.UPGRADE_MAX_CHANCE) {
        throw new GameError('bad_request', `Шанс апгрейда должен быть от ${LIMITS.UPGRADE_MIN_CHANCE}% до ${LIMITS.UPGRADE_MAX_CHANCE}%`);
      }
      // Бросаем по ТОЧНОМУ шансу (без округления вверх) — апгрейд никогда не выгоднее продажи в среднем
      const rollChance = Math.min(exact, LIMITS.UPGRADE_MAX_CHANCE);
      st.inventory.splice(idx, 1);
      const success = roll100() < rollChance;
      let item = null;
      if (success) {
        item = makeItem(target);
        st.inventory.unshift(item);
        st.stats.up += 1;
        if (shown <= 10) st.stats.risk += 1;
      }
      gainXp(st, xpFor(mine.price));
      questBump(st, now, 'upgrade');
      return { success, chance: shown, item };
    });
    if (res.success && res.chance <= 35 && res.item.price >= FEED_MIN * 10) await addFeed(ctx, res.state.username, 'upgrade', [res.item]);
    return res;
  },

  async fuse(ctx, params) {
    const name = itemName(params.name);
    if (typeof name !== 'string') throw new GameError('bad_request', 'Не указан предмет');
    const res = await mutate(ctx, (st) => {
      const matching = st.inventory.filter(it => !it.isNft && !it.unknown && it.name === name);
      if (matching.length < 5) throw new GameError('bad_request', 'Недостаточно предметов для слияния (нужно 5)');
      const base = findBase(matching[0]);
      if (!base || !(base.item.price >= LIMITS.FUSE_MIN_PRICE)) {
        throw new GameError('bad_request', `В NFT можно сплавить только предметы дороже ${LIMITS.FUSE_MIN_PRICE.toLocaleString('ru-RU')} звёзд`);
      }
      const remove = new Set(matching.slice(0, 5).map(it => it.uid));
      st.inventory = st.inventory.filter(it => !remove.has(it.uid));

      const nftIds = new Set(st.inventory.filter(it => it.nftId).map(it => it.nftId));
      const color = pick(RAINBOW_COLORS);
      const nft = {
        uid: newUid(),
        name: base.item.name,
        rarity: base.item.rarity || 'legendary',
        price: nftPriceFor(base.item),
        icon: base.item.icon,
        caseKey: base.caseKey,
        currency: 'ton',
        isNft: true,
        nftId: generateNftId(nftIds),
        nftColor: color.hex,
        nftColorName: color.name,
        nftColorGlow: color.glow
      };
      st.inventory.unshift(nft);
      st.stats.nft += 1;
      return { nft };
    });
    await addFeed(ctx, res.state.username, 'nft', [res.nft]);
    return res;
  },

  // Надеть титул или рамку за достижение (id: null — снять)
  async badge_set(ctx, params) {
    if (LIMITS.ACHIEVEMENTS_OFF) throw new GameError('disabled', 'Достижения сейчас выключены');
    const kind = params.kind;
    if (kind !== 'title' && kind !== 'frame') throw new GameError('bad_request', 'Неверный параметр: kind');
    const id = params.id === null || params.id === undefined || params.id === '' ? null : params.id;
    if (id !== null && !badgeId(id, kind)) throw new GameError('bad_request', 'Такой награды нет');
    return mutate(ctx, (st) => {
      if (!st.statsReady) throw new GameError('not_ready', 'Достижения скоро появятся', 503);
      settleAch(st);
      if (id !== null && !st.stats.ach.includes(id)) throw new GameError('not_owned', 'Сначала откройте это достижение');
      st[kind] = id;
      return {};
    });
  },

  // «Поделиться»: готовит сообщение с карточкой предмета. Картинка, цена и ссылка берутся здесь,
  // поэтому подделать карточку нельзя.
  async share_drop(ctx, params) {
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    const it = [...st.inventory, ...st.showcase].find(x => x && x.uid === params.uid);
    if (!it) throw new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
    if (it.unknown) throw new GameError('bad_request', 'Этим предметом поделиться нельзя');
    if (!ctx.prepareShare) throw new GameError('share_failed', 'Не получилось подготовить карточку', 503);
    // у NFT своя карточка — с ценой в PON (tools/cards/build.py)
    const nftCard = it.isNft && ITEM_BY_NAME.get(it.name).item.price >= LIMITS.FUSE_MIN_PRICE;
    const card = `${APP_URL}/images/cards/${itemCode(it.name)}${nftCard ? 'n' : ''}.jpg?v=4`; // v — чтобы Telegram не показывал старую картинку из памяти
    const price = it.currency === 'ton' ? `${fmtStars(it.price)} PON` : `${fmtStars(it.price)} ⭐`;
    try {
      const id = await ctx.prepareShare(ctx.userId, {
        type: 'photo',
        id: itemCode(it.name),
        photo_url: card,
        thumbnail_url: card,
        photo_width: 800,
        photo_height: 800,
        caption: `🎁 <b>${htmlEsc(it.name)}</b>${it.isNft ? ` ${it.nftId}` : ''} — ${price}\n\n` +
          `Моя добыча в Case Battle! Заходи по кнопке — получишь +${fmtStars(LIMITS.REFERRAL_WELCOME_STARS)} ⭐ в подарок.`,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: '🎮 Открыть кейсы', url: `https://t.me/${BOT}?startapp=ref_${ctx.userId}` }]] }
      });
      return { id };
    } catch (e) {
      console.error('share failed:', e.message);
      throw new GameError('share_failed', 'Не получилось подготовить карточку', 502);
    }
  },

  async claim_daily(ctx) {
    return mutate(ctx, (st, now) => {
      requireUnlocked(st, now);
      const status = getDailyStatus(st, now);
      if (!status.canClaim) {
        throw new GameError('cooldown', 'Ежедневная награда ещё не готова', 429, { remainingMs: status.remainingMs });
      }
      const idx = status.nextDayIndex;
      const reward = dailyRewards[idx];
      let item = null;
      if (reward.type === 'stars') st.balance += reward.amount;
      else if (reward.type === 'ton') st.ton += reward.amount;
      else if (reward.type === 'wallpaper') {
        if (!st.purchasedWallpapers.includes(reward.wallpaperId)) st.purchasedWallpapers.push(reward.wallpaperId);
      } else if (reward.type === 'gift') {
        const gifts = [...ITEM_BY_KEY.values()].filter(r => (r.item.rarity === 'rare' || r.item.rarity === 'epic') && !casesData[r.caseKey].noDaily);
        item = makeItem(pick(gifts));
        st.inventory.unshift(item);
      }
      st.lastDailyClaim = new Date(now).toISOString();
      st.dailyStreak = status.streakReset ? 1 : idx + 1;
      gainXp(st, XP.DAILY);
      return { day: idx + 1, reward, item };
    });
  },

  async redeem_promo(ctx, params) {
    const code = typeof params.code === 'string' ? params.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9_-]{2,32}$/.test(code)) throw new GameError('promo_not_found', 'Промокод не найден');
    const { store, userId } = ctx;

    const promo = await store.getPromo(code);
    if (!promo || !promo.active) throw new GameError('promo_not_found', 'Промокод не найден');

    const row = await store.getUser(userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден', 404);
    requireUnlocked(readState(row), ctx.now());
    if (readState(row).redeemedLegacy.includes(code)) {
      throw new GameError('promo_used', 'Промокод уже был использован');
    }

    const created = await store.insertRedemption(code, userId);
    if (!created) throw new GameError('promo_used', 'Промокод уже был использован');

    const reward = await store.rpc('promo_use', { p_code: code });
    if (!reward) {
      await store.deleteRedemption(code, userId);
      throw new GameError('promo_expired', 'Промокод больше не действует');
    }

    try {
      return await mutate(ctx, (st) => {
        const amount = toInt(reward.amount);
        let item = null;
        if (reward.type === 'stars') st.balance += amount;
        else if (reward.type === 'ton') st.ton += amount;
        else if (reward.type === 'leaves') st.balance += amount; // старые «листиковые» промокоды — звёздами
        else if (reward.type === 'item') {
          const ref = ITEM_BY_NAME.get(reward.item_name);
          if (!ref) throw new GameError('promo_broken', 'Промокод настроен неверно');
          item = makeItem(ref);
          st.inventory.unshift(item);
        } else {
          throw new GameError('promo_broken', 'Промокод настроен неверно');
        }
        return { reward: { type: reward.type, amount }, item };
      });
    } catch (e) {
      await store.deleteRedemption(code, userId).catch(() => {});
      await store.rpc('promo_unuse', { p_code: code }).catch(() => {});
      throw e;
    }
  },

  async buy_ton(ctx, params) {
    const pkg = TON_PACKAGES.find(p => p.amount === Number(params.amount));
    if (!pkg) throw new GameError('bad_request', 'Пакет не найден');
    const { store } = ctx;

    const pre = await store.getUser(ctx.userId);
    if (!pre) throw new GameError('no_user', 'Профиль не найден', 404);
    if (toInt(pre.balance) < pkg.priceStars) {
      throw new GameError('no_funds', `Недостаточно ⭐! Нужно ${pkg.priceStars.toLocaleString('en-US')} ⭐`);
    }

    const remaining = await store.rpc('ton_bank_adjust', { p_delta: -pkg.amount, p_cap: TON_BANK_TOTAL });
    if (remaining === null || remaining === undefined) {
      throw new GameError('bank_empty', 'В банке недостаточно PON. Попробуйте меньший пакет.');
    }

    try {
      const res = await mutate(ctx, (st) => {
        if (st.balance < pkg.priceStars) throw new GameError('no_funds', 'Недостаточно ⭐!');
        st.balance -= pkg.priceStars;
        st.ton += pkg.amount;
        return { amount: pkg.amount, priceStars: pkg.priceStars };
      });
      return { ...res, bankRemaining: remaining };
    } catch (e) {
      await store.rpc('ton_bank_adjust', { p_delta: pkg.amount, p_cap: TON_BANK_TOTAL }).catch(() => {});
      throw e;
    }
  },

  async buy_wallpaper(ctx, params) {
    const wp = WALLPAPER_BY_ID.get(params.id);
    if (!wp) throw new GameError('bad_request', 'Фон не найден');
    if (wp.isExclusive) throw new GameError('bad_request', 'Этот фон не продаётся, заберите его в ежедневных наградах!');
    return mutate(ctx, (st) => {
      if (st.purchasedWallpapers.includes(wp.id)) throw new GameError('owned', 'Этот фон уже куплен!');
      if (st.balance < wp.price) throw new GameError('no_funds', 'Недостаточно звёзд!');
      st.balance -= wp.price;
      st.purchasedWallpapers.push(wp.id);
      st.equippedWallpaper = wp.id;
      return {};
    });
  },

  async equip_wallpaper(ctx, params) {
    let id = params.id === null || params.id === undefined || params.id === 'default' ? null : params.id;
    if (typeof id === 'string' && /^#[0-9a-f]{6}$/i.test(id)) id = id.toLowerCase();
    return mutate(ctx, (st) => {
      if (id !== null && !(typeof id === 'string' && (HEX_RE.test(id) || st.purchasedWallpapers.includes(id)))) {
        throw new GameError('not_owned', 'Сначала купите этот фон');
      }
      st.equippedWallpaper = id;
      return {};
    });
  },

  async buy_music(ctx, params) {
    if (LIMITS.MUSIC_SOON) throw new GameError('not_ready', 'Музыка появится скоро', 503);
    const kit = MUSIC_BY_ID.get(params.id);
    if (!kit) throw new GameError('bad_request', 'Набор не найден');
    return mutate(ctx, (st) => {
      if (!st.musicReady) throw new GameError('not_ready', 'Музыка скоро появится', 503);
      if (st.musicKits.includes(kit.id)) throw new GameError('owned', 'Этот набор уже ваш!');
      if (st.balance < kit.price) throw new GameError('no_funds', 'Недостаточно звёзд!');
      st.balance -= kit.price;
      st.musicKits.push(kit.id);
      st.equippedMusic = kit.id;
      st.musicClip = null;
      return {};
    });
  },

  async equip_music(ctx, params) {
    if (LIMITS.MUSIC_SOON) throw new GameError('not_ready', 'Музыка появится скоро', 503);
    const id = params.id === null || params.id === undefined || params.id === '' ? null : params.id;
    return mutate(ctx, (st) => {
      if (!st.musicReady) throw new GameError('not_ready', 'Музыка скоро появится', 503);
      if (id !== null && !st.musicKits.includes(id)) throw new GameError('not_owned', 'Сначала купите этот набор');
      if (st.equippedMusic !== id) st.musicClip = null;
      st.equippedMusic = id;
      return {};
    });
  },

  // какой кусок трека слышат гости профиля (null — отрезок по умолчанию)
  async set_music_clip(ctx, params) {
    if (LIMITS.MUSIC_SOON) throw new GameError('not_ready', 'Музыка появится скоро', 503);
    return mutate(ctx, (st) => {
      if (!st.clipReady) throw new GameError('not_ready', 'Выбор отрезка скоро появится', 503);
      if (!st.equippedMusic) throw new GameError('bad_request', 'Сначала поставьте трек в профиль');
      if (params.clip === null) { st.musicClip = null; return {}; }
      const clip = validClip(st.equippedMusic, [params.start, params.end]);
      if (!clip) throw new GameError('bad_request', `Отрезок — от ${LIMITS.MUSIC_CLIP_MIN} до ${LIMITS.MUSIC_CLIP_MAX} секунд внутри трека`);
      st.musicClip = clip;
      return {};
    });
  },

  async set_name(ctx, params) {
    const name = cleanName(params.name);
    if (!name) throw new GameError('bad_request', 'Имя не может быть пустым');
    return mutate(ctx, (st) => {
      st.username = name;
      return {};
    });
  },

  async showcase_set(ctx, params) {
    const slot = intIn(params.slot, 0, 2, 'slot');
    return mutate(ctx, (st, now) => {
      const idx = requireItem(st, params.uid);
      const [item] = st.inventory.splice(idx, 1);
      if (st.showcase[slot]) st.inventory.push(st.showcase[slot]);
      st.showcase[slot] = item;
      questBump(st, now, 'showcase');
      return {};
    });
  },

  async showcase_remove(ctx, params) {
    const slot = intIn(params.slot, 0, 2, 'slot');
    return mutate(ctx, (st) => {
      const item = st.showcase[slot];
      if (item) {
        st.inventory.push(item);
        st.showcase[slot] = null;
      }
      return { item };
    });
  },

  async sort_inventory(ctx, params) {
    const order = params.order;
    if (order !== 'asc' && order !== 'desc') throw new GameError('bad_request', 'Неверная сортировка');
    return mutate(ctx, (st) => {
      st.inventory.sort((a, b) => (order === 'asc' ? a.price - b.price : b.price - a.price));
      return {};
    });
  },

  async trade_invite(ctx, params) {
    const peerId = params.peerId;
    if (typeof peerId !== 'string' || !PLAYER_ID_RE.test(peerId) || peerId === ctx.userId) {
      throw new GameError('bad_request', 'Неверный игрок');
    }
    const peer = await ctx.store.getUser(peerId);
    if (!peer) throw new GameError('not_found', 'Игрок не найден', 404);
    await ctx.store.cancelPendingTradesFrom(ctx.userId);
    const trade = await ctx.store.insertTrade({
      sender_id: ctx.userId,
      receiver_id: peerId,
      status: 'pending',
      sender_items: [],
      receiver_items: [],
      sender_ready: false,
      receiver_ready: false
    });
    return { tradeId: String(trade.id) };
  },

  async trade_accept(ctx, params) {
    const tradeId = checkTradeId(params.tradeId);
    const trade = await ctx.store.getTrade(tradeId);
    if (!trade) throw new GameError('trade_not_found', 'Обмен не найден', 404);
    if (String(trade.receiver_id) !== ctx.userId) throw new GameError('forbidden', 'Это приглашение не вам', 403);
    const updated = await ctx.store.updateTradeIfStatus(tradeId, ['pending'], { status: 'active' });
    if (!updated) throw new GameError('trade_not_active', 'Приглашение уже недействительно', 409);
    return { tradeId };
  },

  async trade_cancel(ctx, params) {
    const tradeId = checkTradeId(params.tradeId);
    const trade = await ctx.store.getTrade(tradeId);
    if (!trade) return {};
    if (String(trade.receiver_id) !== ctx.userId && String(trade.sender_id) !== ctx.userId) {
      throw new GameError('forbidden', 'Это не ваш обмен', 403);
    }
    await ctx.store.updateTradeIfStatus(tradeId, ['pending', 'active'], { status: 'cancelled' });
    return {};
  },

  async trade_set_items(ctx, params) {
    const tradeId = checkTradeId(params.tradeId);
    const uids = params.uids;
    if (!Array.isArray(uids) || uids.length > LIMITS.MAX_TRADE_ITEMS || !uids.every(u => typeof u === 'string')) {
      throw new GameError('bad_request', `Можно выставить не больше ${LIMITS.MAX_TRADE_ITEMS} предметов`);
    }
    let row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден', 404);
    let st = readState(row);
    if (needsPersist(row, st)) {
      await mutate(ctx, () => ({}));
      row = await ctx.store.getUser(ctx.userId);
      st = readState(row);
    }
    const unique = [...new Set(uids)];
    const items = unique.map(uid => {
      const it = st.inventory.find(x => x.uid === uid);
      if (!it) throw new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
      if (it.unknown) throw new GameError('bad_request', 'Этот предмет нельзя обменять');
      return it;
    });
    try {
      await ctx.store.rpc('trade_set_items', { p_trade_id: tradeId, p_user_id: ctx.userId, p_items: items });
    } catch (e) {
      throw mapRpcError(e);
    }
    return { items };
  },

  async trade_ready(ctx, params) {
    const tradeId = checkTradeId(params.tradeId);
    const ready = params.ready === true;
    let result;
    try {
      result = await ctx.store.rpc('trade_set_ready', { p_trade_id: tradeId, p_user_id: ctx.userId, p_ready: ready });
    } catch (e) {
      throw mapRpcError(e);
    }
    const out = { status: result && result.status, reason: result && result.reason };
    if (out.status === 'completed' || out.status === 'cancelled') out.state = await freshState(ctx);
    return out;
  },

  // ----- Битвы на картах: комната на двоих, карты тянут по очереди -----
  async battle_list(ctx) {
    let open, mine, state;
    try {
      await tickBattles(ctx, null);
      [open, mine, state] = await Promise.all([
        ctx.store.listOpenBattles(50),
        ctx.store.listUserBattles(ctx.userId, 20),
        freshState(ctx)
      ]);
    } catch (e) {
      throw mapBattleError(e);
    }
    return {
      open: (open || []).map(b => battleView(b, ctx)),
      mine: (mine || []).map(b => battleView(b, ctx)),
      state
    };
  },

  // Состояние одной битвы — его опрашивают оба игрока, пока идёт игра
  async battle_get(ctx, params) {
    const id = checkBattleId(params.id);
    let row;
    try {
      await tickBattles(ctx, id);
      row = await ctx.store.getBattle(id);
      if (row && String(row.creator_id) === ctx.userId) row = await botMove(ctx, row);
    } catch (e) {
      throw mapBattleError(e);
    }
    if (!row) throw new GameError('battle_not_found', 'Битва не найдена', 404);
    const mine = String(row.creator_id) === ctx.userId || String(row.opponent_id || '') === ctx.userId;
    if (!mine && row.status !== 'open') throw new GameError('forbidden', 'Это не ваша битва', 403);
    const battle = battleView(row, ctx);
    return battle.status === 'done' ? { battle, state: await freshState(ctx) } : { battle };
  },

  async battle_create(ctx, params) {
    const cards = intIn(params.cards, 1, LIMITS.BATTLE_MAX_CARDS, 'cards');
    const bet = intIn(params.bet, LIMITS.BATTLE_MIN_BET, LIMITS.BATTLE_MAX_BET, 'bet');
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    if (st.balance < bet) throw new GameError('no_funds', 'Недостаточно звёзд для такой ставки');
    let b;
    try {
      b = await ctx.store.rpc('battle_create', {
        p_user_id: ctx.userId, p_name: st.username, p_bet: bet, p_cards: cards, p_deck: shuffledDeck()
      });
    } catch (e) {
      throw mapBattleError(e);
    }
    return { battle: battleView(b, ctx), state: await freshState(ctx) };
  },

  async battle_join(ctx, params) {
    const id = checkBattleId(params.id);
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const name = readState(row).username;
    let b;
    try {
      b = await ctx.store.rpc('battle_join', {
        p_battle_id: id, p_user_id: ctx.userId, p_name: name, p_first_sec: LIMITS.BATTLE_FIRST_TURN_SEC
      });
    } catch (e) {
      throw mapBattleError(e);
    }
    const battle = battleView(b, ctx);
    await notifyJoined(ctx, battle);
    return { battle, state: await freshState(ctx) };
  },

  // Никто не заходит — создатель зовёт бота, и игра начинается сразу
  async battle_bot(ctx, params) {
    const id = checkBattleId(params.id);
    const [bot] = pickBots(1);
    try {
      const b = await ctx.store.rpc('battle_bot', {
        p_battle_id: id, p_user_id: ctx.userId, p_bot_id: bot.id, p_bot_name: bot.name, p_first_sec: LIMITS.BATTLE_FIRST_TURN_SEC
      });
      return { battle: battleView(b, ctx) };
    } catch (e) {
      throw botError(mapBattleError(e));
    }
  },

  async battle_draw(ctx, params) {
    const id = checkBattleId(params.id);
    const pos = Number(params.pos);
    if (!Number.isInteger(pos) || pos < 0 || pos >= LIMITS.BATTLE_DECK) throw new GameError('bad_request', 'Неверная карта');
    let b;
    try {
      b = await ctx.store.rpc('battle_draw', {
        p_battle_id: id, p_user_id: ctx.userId, p_pos: pos,
        p_turn_sec: LIMITS.BATTLE_TURN_SEC, p_fee_pct: LIMITS.BATTLE_FEE_PCT
      });
    } catch (e) {
      throw mapBattleError(e);
    }
    const battle = battleView(b, ctx);
    return battle.status === 'done' ? { battle, state: await freshState(ctx) } : { battle };
  },

  async battle_cancel(ctx, params) {
    const id = checkBattleId(params.id);
    try {
      await ctx.store.rpc('battle_cancel', { p_battle_id: id, p_user_id: ctx.userId });
    } catch (e) {
      throw mapBattleError(e);
    }
    return { state: await freshState(ctx) };
  },

  // ----- Задания дня -----
  async quests(ctx) {
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    requireFeatures(st);
    return { quests: await questsView(ctx, st, ctx.now()) };
  },

  async quest_claim(ctx, params) {
    const bonus = params.bonus === true;
    const id = typeof params.id === 'string' ? params.id : null;
    if (!bonus && !QUESTS.some(q => q.id === id)) throw new GameError('bad_request', 'Задание не найдено');
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    requireFeatures(readState(row));
    const now = ctx.now();
    const day = questDay(now);
    const counts = await battleCounts(ctx, day);   // счётчики битв — из таблиц битв, вне mutate
    let reward = 0;
    const res = await mutate(ctx, (st, at) => {
      requireUnlocked(st, at);
      if (questDay(at) !== day) throw new GameError('quest_day', 'Начался новый день — задания обновились', 409);
      if (st.quests.day !== day) st.quests = { day, c: {}, done: [], bonus: false };
      const list = questsFor(ctx.userId, day);
      if (bonus) {
        if (st.quests.bonus) throw new GameError('quest_claimed', 'Награда уже получена', 409);
        if (!list.every(q => st.quests.done.includes(q.id))) throw new GameError('quest_not_done', 'Сначала выполните все три задания');
        st.quests.bonus = true;
        reward = QUEST_BONUS_REWARD;
        gainXp(st, XP.QUEST_BONUS);
      } else {
        const q = list.find(x => x.id === id);
        if (!q) throw new GameError('bad_request', 'Этого задания сегодня нет');
        if (st.quests.done.includes(q.id)) throw new GameError('quest_claimed', 'Награда уже получена', 409);
        if (questProgress(q, st.quests.c, counts) < q.target) throw new GameError('quest_not_done', 'Задание ещё не выполнено');
        st.quests.done.push(q.id);
        reward = QUEST_REWARD;
        gainXp(st, XP.QUEST);
      }
      st.balance += reward;
      return { reward };
    });
    const st = readState(await ctx.store.getUser(ctx.userId));
    return { ...res, quests: await questsView(ctx, st, now, counts) };
  },

  // ----- Реакции на витрину -----
  async react(ctx, params) {
    if (LIMITS.REACTIONS_OFF) throw new GameError('disabled', 'Реакции сейчас выключены');
    const to = checkPlayerId(params.to);
    if (to === ctx.userId) throw new GameError('bad_request', 'Свою витрину оценить нельзя');
    const emoji = params.emoji === null || params.emoji === undefined || params.emoji === '' ? null : params.emoji;
    if (emoji !== null && !REACTIONS.some(r => r.id === emoji)) throw new GameError('bad_request', 'Неизвестная реакция');
    let r;
    try {
      r = await ctx.store.rpc('react_set', { p_from: ctx.userId, p_to: to, p_emoji: emoji });
    } catch (e) {
      throw mapFeatureError(e);
    }
    let levelUp;
    if (r && r.changed && emoji && !r.was) {
      const res = await mutate(ctx, (st, now) => { questBump(st, now, 'react'); return {}; });
      levelUp = res.levelUp;
    }
    return { reacts: cleanReacts(r && r.reacts), mine: emoji, levelUp };
  },

  // своя реакция на чужую витрину (сколько всего — видно и без сервера)
  async react_get(ctx, params) {
    const to = checkPlayerId(params.to);
    try {
      const row = await ctx.store.getReaction(to, ctx.userId);
      return { mine: row ? row.emoji : null };
    } catch (e) {
      throw mapFeatureError(e);
    }
  },

  // ----- Подарки -----
  async gift(ctx, params) {
    const to = checkPlayerId(params.to);
    if (to === ctx.userId) throw new GameError('bad_request', 'Себе подарить нельзя');
    if (typeof params.uid !== 'string' || !UID_RE.test(params.uid)) throw new GameError('bad_request', 'Не указан предмет');
    let row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    let st = readState(row);
    requireFeatures(st);
    if (needsPersist(row, st)) {
      await mutate(ctx, () => ({}));
      row = await ctx.store.getUser(ctx.userId);
      st = readState(row);
    }
    const it = st.inventory.find(x => x.uid === params.uid);
    if (!it) throw new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
    if (it.unknown) throw new GameError('bad_request', 'Этот предмет нельзя подарить');
    const peer = await ctx.store.getUser(to);
    if (!peer) throw new GameError('not_found', 'Игрок не найден', 404);
    let item;
    try {
      item = await ctx.store.rpc('gift_item', { p_from: ctx.userId, p_to: to, p_uid: it.uid, p_max_inv: MAX_INVENTORY });
    } catch (e) {
      throw mapFeatureError(e);
    }
    const res = await mutate(ctx, (s, now) => { questBump(s, now, 'gift'); return {}; });
    if (ctx.notify && /^\d{1,20}$/.test(to)) {
      try {
        await ctx.notify(to, `🎁 <b>${htmlEsc(st.username)} подарил(а) вам предмет!</b>\n\n${htmlEsc(item && item.name || it.name)} уже в вашем рюкзаке.`);
      } catch (e) {
        console.error('gift notify failed:', e.message);
      }
    }
    return { item, to: cleanName(peer.username) || 'Игрок', state: res.state, levelUp: res.levelUp };
  },

  // ----- Кейс-баттл -----
  async cbattle_list(ctx) {
    let open, mine;
    try {
      [open, mine] = await Promise.all([
        ctx.store.listOpenCaseBattles(50),
        ctx.store.listUserCaseBattles(ctx.userId, 20)
      ]);
    } catch (e) {
      throw mapFeatureError(e);
    }
    return { open: (open || []).map(cbView), mine: (mine || []).map(cbView) };
  },

  async cbattle_get(ctx, params) {
    const id = checkBattleId(params.id);
    let row;
    try {
      row = await ctx.store.getCaseBattle(id);
    } catch (e) {
      throw mapFeatureError(e);
    }
    if (!row) throw new GameError('battle_not_found', 'Баттл не найден', 404);
    const battle = cbView(row);
    const mine = battle.slots.some(p => p.id === ctx.userId);
    if (!mine && battle.status !== 'open') throw new GameError('forbidden', 'Это не ваш баттл', 403);
    return battle.status === 'done' && mine ? { battle, state: await freshState(ctx) } : { battle };
  },

  async cbattle_create(ctx, params) {
    const players = intIn(params.players, LIMITS.CB_MIN_PLAYERS, LIMITS.CB_MAX_PLAYERS, 'players');
    const cases = params.cases;
    if (!Array.isArray(cases) || cases.length < 1 || cases.length > LIMITS.CB_MAX_CASES) {
      throw new GameError('bad_request', `Выберите от 1 до ${LIMITS.CB_MAX_CASES} кейсов`);
    }
    let cost = 0;
    for (const k of cases) {
      const c = typeof k === 'string' && hasOwn(casesData, k) ? casesData[k] : null;
      if (!c || !(c.price > 0) || (c.currency && c.currency !== 'stars')) {
        throw new GameError('bad_request', 'Для баттла подходят только кейсы за звёзды');
      }
      cost += c.price;
    }
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    requireFeatures(st);
    if (st.balance < cost) throw new GameError('no_funds', 'Недостаточно звёзд');
    // что выпадет каждому месту, решается сейчас и до конца хранится только на сервере
    const rolls = Array.from({ length: players }, () => cases.map(k => makeItem(rollFromCase(k))));
    let b;
    try {
      b = await ctx.store.rpc('cbattle_create', {
        p_user_id: ctx.userId, p_name: st.username, p_players: players, p_cases: cases, p_cost: cost, p_rolls: rolls
      });
    } catch (e) {
      throw mapFeatureError(e);
    }
    return { battle: cbView(b), state: await freshState(ctx) };
  },

  async cbattle_join(ctx, params) {
    const id = checkBattleId(params.id);
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    requireFeatures(st);
    let b;
    try {
      b = await ctx.store.rpc('cbattle_join', { p_id: id, p_user_id: ctx.userId, p_name: st.username, p_max_inv: MAX_INVENTORY });
    } catch (e) {
      throw mapFeatureError(e);
    }
    const battle = cbView(b);
    if (battle.status === 'done') await notifyCaseBattle(ctx, battle);
    const res = await mutate(ctx, () => ({}));  // начислить награду за уровень, если опыт перевалил
    return { battle, state: res.state, levelUp: res.levelUp };
  },

  // Свободные места занимают боты — кейсы открываются сразу
  async cbattle_bots(ctx, params) {
    const id = checkBattleId(params.id);
    let b;
    try {
      b = await ctx.store.rpc('cbattle_bots', { p_id: id, p_user_id: ctx.userId, p_bots: pickBots(LIMITS.CB_MAX_PLAYERS - 1), p_max_inv: MAX_INVENTORY });
    } catch (e) {
      throw botError(mapFeatureError(e));
    }
    const battle = cbView(b);
    await notifyCaseBattle(ctx, battle);
    const res = await mutate(ctx, () => ({}));
    return { battle, state: res.state, levelUp: res.levelUp };
  },

  async cbattle_cancel(ctx, params) {
    const id = checkBattleId(params.id);
    try {
      await ctx.store.rpc('cbattle_cancel', { p_id: id, p_user_id: ctx.userId });
    } catch (e) {
      throw mapFeatureError(e);
    }
    return { state: await freshState(ctx) };
  },

  // ----- Рынок: игроки продают предметы друг другу за звёзды -----
  async market_list(ctx, params) {
    const sort = ['new', 'cheap', 'rich'].includes(params.sort) ? params.sort : 'new';
    const offset = intIn(params.offset ?? 0, 0, 100000, 'offset');
    const q = cleanName(params.q).toLowerCase();
    // в базу уходят только названия из каталога, а не текст игрока
    const names = q ? [...ITEM_BY_NAME].filter(([, ref]) => ref.item.name.toLowerCase().includes(q)).map(([n]) => n) : null;
    let list, mine;
    try {
      [list, mine] = await Promise.all([
        names && !names.length ? { total: 0, items: [] }
          : ctx.store.rpc('market_list', { p_sort: sort, p_names: names, p_limit: LIMITS.MARKET_PAGE, p_offset: offset }),
        offset ? null : ctx.store.rpc('market_mine', { p_user: ctx.userId, p_limit: LIMITS.MARKET_MAX_OPEN + 20 })
      ]);
    } catch (e) {
      throw mapMarketError(e);
    }
    const view = l => lotView(l, ctx.userId);
    return {
      items: (list && Array.isArray(list.items) ? list.items : []).map(view).filter(Boolean),
      total: toInt(list && list.total),
      ...(mine ? { mine: mine.map(view).filter(Boolean) } : {})
    };
  },

  async market_create(ctx, params) {
    if (typeof params.uid !== 'string' || !UID_RE.test(params.uid)) throw new GameError('bad_request', 'Не указан предмет');
    let row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    let st = readState(row);
    if (needsPersist(row, st)) {
      await mutate(ctx, () => ({}));
      row = await ctx.store.getUser(ctx.userId);
      st = readState(row);
    }
    const it = st.inventory.find(x => x.uid === params.uid);
    if (!it) throw new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
    if (it.unknown || !(it.price > 0)) throw new GameError('bad_request', 'Этот предмет нельзя продать');
    const base = marketBase(it), max = base * LIMITS.MARKET_MAX_MULT;
    const price = Number(params.price);
    if (!Number.isSafeInteger(price) || price < base || price > max) {
      throw new GameError('bad_price', `Цена — от ${fmtStars(base)} до ${fmtStars(max)} ⭐`);
    }
    let l;
    try {
      l = await ctx.store.rpc('market_create', {
        p_user: ctx.userId, p_name: st.username, p_uid: it.uid, p_item_name: it.name, p_price: price, p_max_open: LIMITS.MARKET_MAX_OPEN
      });
    } catch (e) {
      throw mapMarketError(e);
    }
    return { lot: lotView(l, ctx.userId), state: await freshState(ctx) };
  },

  async market_cancel(ctx, params) {
    const id = checkBattleId(params.id);
    let l;
    try {
      l = await ctx.store.rpc('market_cancel', { p_id: id, p_user: ctx.userId, p_max_inv: MAX_INVENTORY });
    } catch (e) {
      throw mapMarketError(e);
    }
    return { lot: lotView(l, ctx.userId), state: await freshState(ctx) };
  },

  async market_buy(ctx, params) {
    const id = checkBattleId(params.id);
    const price = intIn(params.price, 1, Number.MAX_SAFE_INTEGER, 'price');
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const name = readState(row).username;
    let l;
    try {
      l = await ctx.store.rpc('market_buy', {
        p_id: id, p_user: ctx.userId, p_name: name, p_price: price, p_fee_pct: LIMITS.MARKET_FEE_PCT, p_max_inv: MAX_INVENTORY
      });
    } catch (e) {
      throw mapMarketError(e);
    }
    const lot = lotView(l, ctx.userId);
    if (ctx.notify && /^\d{1,20}$/.test(String(l.seller_id))) {
      try {
        await ctx.notify(String(l.seller_id), `💰 <b>Ваш лот купили!</b>\n\n${htmlEsc(lot.item.name)} → ${htmlEsc(name)}\nВам зачислено ${fmtStars(toInt(l.price) - toInt(l.fee))} ⭐`);
      } catch (e) {
        console.error('market notify failed:', e.message);
      }
    }
    return { item: lot.item, state: await freshState(ctx) };
  },

  // ----- Кланы -----
  // Свой клан, топ недели и что уже забрано
  async clan_home(ctx) {
    const st = await settleWeek(ctx);
    const week = clanWeek(ctx.now());
    let clan, top;
    try {
      [clan, top] = await Promise.all([
        ctx.store.rpc('clan_get', { p_id: null, p_user: ctx.userId, p_week: week, p_daycap: XP.DAILY_CAP }),
        ctx.store.rpc('clan_top', { p_week: week, p_daycap: XP.DAILY_CAP, p_limit: 30 })
      ]);
    } catch (e) {
      throw mapClanError(e);
    }
    return {
      clan: clanView(clan),
      top: (Array.isArray(top) ? top : []).map(clanRow),
      claimed: st.quests.w === week ? st.quests.cl : [],
      endsAt: clanWeekEnd(week)
    };
  },

  async clan_view(ctx, params) {
    const id = checkBattleId(params.id);
    let clan;
    try {
      clan = await ctx.store.rpc('clan_get', { p_id: id, p_user: ctx.userId, p_week: clanWeek(ctx.now()), p_daycap: XP.DAILY_CAP });
    } catch (e) {
      throw mapClanError(e);
    }
    if (!clan) throw new GameError('clan_not_found', 'Этого клана больше нет', 404);
    return { clan: clanView(clan) };
  },

  async clan_create(ctx, params) {
    const name = [...cleanName(params.name)].slice(0, CLAN.NAME_MAX).join('').trim();
    if ([...name].length < CLAN.NAME_MIN) throw new GameError('bad_request', `Название — от ${CLAN.NAME_MIN} до ${CLAN.NAME_MAX} символов`);
    if (!CLAN.EMOJI.includes(params.emoji) || !CLAN.COLORS.includes(params.color)) throw new GameError('bad_request', 'Выберите значок и цвет');
    await settleWeek(ctx);
    try {
      await ctx.store.rpc('clan_create', { p_user: ctx.userId, p_name: name, p_emoji: params.emoji, p_color: params.color, p_cost: CLAN.COST });
    } catch (e) {
      throw mapClanError(e);
    }
    return { ...await actions.clan_home(ctx), state: await freshState(ctx) };
  },

  async clan_join(ctx, params) {
    const id = checkBattleId(params.id);
    await settleWeek(ctx);
    try {
      await ctx.store.rpc('clan_join', { p_id: id, p_user: ctx.userId, p_max: CLAN.MAX_MEMBERS });
    } catch (e) {
      throw mapClanError(e);
    }
    return actions.clan_home(ctx);
  },

  async clan_leave(ctx) {
    try {
      await ctx.store.rpc('clan_leave', { p_user: ctx.userId });
    } catch (e) {
      throw mapClanError(e);
    }
    return actions.clan_home(ctx);
  },

  async clan_kick(ctx, params) {
    const id = checkPlayerId(params.id);
    try {
      await ctx.store.rpc('clan_kick', { p_owner: ctx.userId, p_user: id });
    } catch (e) {
      throw mapClanError(e);
    }
    return actions.clan_home(ctx);
  },

  async clan_close(ctx, params) {
    try {
      await ctx.store.rpc('clan_close', { p_owner: ctx.userId, p_closed: params.closed === true });
    } catch (e) {
      throw mapClanError(e);
    }
    return actions.clan_home(ctx);
  },

  // Награда за общую цель недели: каждый участник забирает свою, но только если сам помог
  async clan_claim(ctx, params) {
    const i = intIn(params.tier, 0, CLAN.TIERS.length - 1, 'tier');
    const tier = CLAN.TIERS[i];
    const week = clanWeek(ctx.now());
    await settleWeek(ctx);
    let clan;
    try {
      clan = clanView(await ctx.store.rpc('clan_get', { p_id: null, p_user: ctx.userId, p_week: week, p_daycap: XP.DAILY_CAP }));
    } catch (e) {
      throw mapClanError(e);
    }
    if (!clan) throw new GameError('no_clan', 'Вы не в клане');
    if (clan.points < tier.points) throw new GameError('not_done', 'Клан ещё не дошёл до этой цели');
    const me = clan.members.find(m => m.id === ctx.userId);
    if (!me || me.points < CLAN.MIN_OWN) {
      throw new GameError('own_low', `Принесите клану хотя бы ${CLAN.MIN_OWN} очков сами — тогда награда ваша`);
    }
    const res = await mutate(ctx, (st) => {
      if (st.quests.w !== week) throw new GameError('not_done', 'Началась новая неделя');
      if (st.quests.cl.includes(i)) throw new GameError('claimed', 'Эта награда уже у вас');
      st.quests.cl = [...st.quests.cl, i];
      st.balance += tier.reward;
      return { reward: tier.reward };
    });
    return { ...await actions.clan_home(ctx), reward: res.reward, state: res.state, levelUp: res.levelUp };
  },

  async state(ctx) {
    const row = await ctx.store.getUser(ctx.userId);
    if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
    const st = readState(row);
    // опыт за битвы мог поднять уровень — выдать награду
    if (hasPending(st)) {
      const res = await mutate(ctx, () => ({}));
      return { state: res.state, levelUp: res.levelUp };
    }
    return { state: publicState(st, ctx.userId, ctx.now()) };
  }
};

// ---------------------------------------------------------------------
// Уровни, задания, реакции, подарки, кейс-баттл: помощники
// ---------------------------------------------------------------------
function requireFeatures(st) {
  if (!st.featuresReady) throw new GameError('not_ready', 'Скоро появится', 503);
}

function checkPlayerId(id) {
  const s = id === undefined || id === null ? '' : String(id);
  if (!PLAYER_ID_RE.test(s)) throw new GameError('bad_request', 'Неверный игрок');
  return s;
}

function mapFeatureError(e) {
  if (e instanceof GameError) return e;
  const msg = String(e && e.message || '');
  if (/PGRST20[25]|42P01|42883|does not exist|Could not find/.test(msg)) return new GameError('not_ready', 'Скоро появится', 503);
  if (msg.includes('no_user')) return new GameError('not_found', 'Игрок не найден', 404);
  if (msg.includes('self')) return new GameError('bad_request', 'Это вы сами');
  if (msg.includes('item_not_found')) return new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
  if (msg.includes('peer_full')) return new GameError('peer_full', 'У игрока переполнен рюкзак', 409);
  if (msg.includes('battle_not_found')) return new GameError('battle_not_found', 'Баттл не найден', 404);
  if (msg.includes('battle_taken')) return new GameError('battle_taken', 'Баттл уже начался или его закрыли', 409);
  if (msg.includes('already_in')) return new GameError('already_in', 'Вы уже в этом баттле', 409);
  if (msg.includes('busy_player')) return new GameError('busy_player', 'У вас уже есть открытый баттл — дождитесь игроков или закройте его', 409);
  if (msg.includes('no_funds')) return new GameError('no_funds', 'Недостаточно звёзд');
  if (msg.includes('not_participant')) return new GameError('forbidden', 'Это не ваш баттл', 403);
  return e;
}

function cleanReacts(r) {
  const out = {};
  for (const { id } of REACTIONS) out[id] = r && typeof r === 'object' ? toInt(r[id]) : 0;
  return out;
}

async function takeGifts(ctx) {
  try {
    const list = await ctx.store.rpc('gifts_take', { p_user: ctx.userId });
    return (Array.isArray(list) ? list : []).slice(0, 20).map(g => ({
      from: cleanName(g && g.from) || 'Игрок',
      item: g && g.item ? { name: itemName(String(g.item.name || '')), icon: String(g.item.icon || ''), rarity: String(g.item.rarity || ''), price: toInt(g.item.price), currency: g.item.currency === 'ton' ? 'ton' : 'stars' } : null
    })).filter(g => g.item);
  } catch (e) {
    return [];  // подарков ещё нет (не запущен SQL) — не мешаем игре
  }
}

const dayStartIso = day => new Date(Date.parse(day + 'T00:00:00+03:00')).toISOString();

// Сколько битв игрок сыграл сегодня (по Москве)
async function battleCounts(ctx, day) {
  const since = dayStartIso(day);
  const [battle, cbattle] = await Promise.all([
    ctx.store.countBattlesSince(ctx.userId, since).catch(() => 0),
    ctx.store.countCaseBattlesSince(ctx.userId, since).catch(() => 0)
  ]);
  return { battle: toInt(battle), cbattle: toInt(cbattle) };
}

function questProgress(q, c, counts) {
  const n = q.count === 'battle' || q.count === 'cbattle' ? counts[q.count] : c[q.count];
  return Math.min(q.target, toInt(n));
}

async function questsView(ctx, st, now, counts) {
  const day = questDay(now);
  const q = st.quests.day === day ? st.quests : { c: {}, done: [], bonus: false };
  const cnt = counts || await battleCounts(ctx, day);
  const list = questsFor(ctx.userId, day).map(x => ({
    id: x.id,
    title: x.title,
    target: x.target,
    progress: questProgress(x, q.c, cnt),
    claimed: q.done.includes(x.id)
  }));
  const next = Date.parse(day + 'T00:00:00+03:00') + 86400000;
  return {
    day,
    list,
    reward: QUEST_REWARD,
    bonusReward: QUEST_BONUS_REWARD,
    bonusClaimed: q.bonus,
    resetInMs: Math.max(0, next - now)
  };
}

// Что видит клиент: предметы участников — только когда баттл сыгран
function cbView(b) {
  const status = String(b.status);
  const slots = (Array.isArray(b.slots) ? b.slots : []).map(p => ({ id: String(p && p.id), name: cleanName(p && p.name) || 'Игрок' }));
  const done = status === 'done';
  return {
    id: String(b.id),
    creatorId: String(b.creator_id),
    players: toInt(b.players),
    cases: Array.isArray(b.cases) ? b.cases.filter(k => typeof k === 'string' && hasOwn(casesData, k)) : [],
    cost: toInt(b.cost),
    slots,
    status,
    createdAt: iso(b.created_at),
    ...(done ? {
      rolls: (Array.isArray(b.rolls) ? b.rolls : []).map(r => (Array.isArray(r) ? r : []).map(it => ({
        name: itemName(String(it && it.name || '')), icon: String(it && it.icon || ''), rarity: String(it && it.rarity || ''), price: toInt(it && it.price)
      }))),
      totals: Array.isArray(b.totals) ? b.totals.map(n => toInt(n)) : [],
      winnerId: b.winner_id ? String(b.winner_id) : null,
      finishedAt: iso(b.finished_at)
    } : {})
  };
}

async function notifyCaseBattle(ctx, b) {
  if (!ctx.notify) return;
  const bank = b.totals.reduce((a, n) => a + n, 0);
  const winner = b.slots.find(p => p.id === b.winnerId);
  for (let i = 0; i < b.slots.length; i++) {
    const p = b.slots[i];
    if (p.id === ctx.userId || !/^\d{1,20}$/.test(p.id)) continue;
    const head = !winner ? '🤝 <b>Кейс-баттл: ничья</b> — каждый забрал своё'
      : p.id === winner.id ? `🏆 <b>Вы выиграли кейс-баттл!</b> Все предметы на ${fmtStars(bank)} ⭐ — ваши`
        : `📦 <b>Кейс-баттл сыгран.</b> Победил ${htmlEsc(winner.name)} — ${fmtStars(b.totals[b.slots.indexOf(winner)])} ⭐`;
    try {
      await ctx.notify(p.id, `${head}\n\nВаши предметы: ${fmtStars(b.totals[i] || 0)} ⭐. Откройте игру, чтобы посмотреть раунды.`);
    } catch (e) {
      console.error('cbattle notify failed:', e.message);
    }
  }
}

// ---------------------------------------------------------------------
// Рынок и кланы: помощники
// ---------------------------------------------------------------------
function mapMarketError(e) {
  if (e instanceof GameError) return e;
  const msg = String(e && e.message || '');
  if (/PGRST20[25]|42P01|42883|does not exist|Could not find/.test(msg)) return new GameError('not_ready', 'Рынок скоро появится', 503);
  if (msg.includes('lot_gone')) return new GameError('lot_gone', 'Этот лот уже купили или сняли', 409);
  if (msg.includes('own_lot')) return new GameError('own_lot', 'Это ваш лот');
  if (msg.includes('lot_limit')) return new GameError('lot_limit', `Можно держать не больше ${LIMITS.MARKET_MAX_OPEN} лотов сразу`);
  if (msg.includes('price_changed')) return new GameError('price_changed', 'Цена изменилась — обновите рынок', 409);
  if (msg.includes('item_not_found')) return new GameError('item_not_found', 'Предмет не найден. Обновите инвентарь.', 404);
  if (msg.includes('inventory_full')) return new GameError('inventory_full', 'Рюкзак переполнен — продайте лишнее');
  if (msg.includes('no_funds')) return new GameError('no_funds', 'Недостаточно звёзд');
  if (msg.includes('not_owner')) return new GameError('forbidden', 'Это не ваш лот', 403);
  if (msg.includes('no_user')) return new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
  return e;
}

// Что видит игра. Название, редкость и картинка — из каталога, а не из базы
function lotView(l, me) {
  const item = l && normalizeItem(l.item, new Set(), new Set());
  if (!item) return null;
  const sold = l.status === 'sold', mine = String(l.seller_id) === me;
  return {
    id: String(l.id),
    sellerId: String(l.seller_id),
    sellerName: cleanName(l.seller_name) || 'Игрок',
    mine,
    item,
    price: toInt(l.price),
    status: String(l.status),
    createdAt: iso(l.created_at),
    ...(sold && mine ? { buyerName: cleanName(l.buyer_name) || 'Игрок', got: toInt(l.price) - toInt(l.fee), closedAt: iso(l.closed_at) } : {})
  };
}

function mapClanError(e) {
  if (e instanceof GameError) return e;
  const msg = String(e && e.message || '');
  if (/PGRST20[25]|42P01|42883|does not exist|Could not find/.test(msg)) return new GameError('not_ready', 'Кланы скоро появятся', 503);
  if (msg.includes('clan_not_found')) return new GameError('clan_not_found', 'Этого клана больше нет', 404);
  if (msg.includes('in_clan')) return new GameError('in_clan', 'Вы уже в клане — сначала выйдите из него');
  if (msg.includes('name_taken')) return new GameError('name_taken', 'Клан с таким названием уже есть', 409);
  if (msg.includes('clan_banned')) return new GameError('clan_banned', 'Глава выгнал вас из этого клана', 403);
  if (msg.includes('clan_closed')) return new GameError('clan_closed', 'Клан закрыт для новых участников', 409);
  if (msg.includes('clan_full')) return new GameError('clan_full', 'В клане нет мест', 409);
  if (msg.includes('no_funds')) return new GameError('no_funds', `Нужно ${fmtStars(CLAN.COST)} ⭐, чтобы создать клан`);
  if (msg.includes('no_clan')) return new GameError('no_clan', 'Вы не в клане');
  if (msg.includes('no_member')) return new GameError('no_member', 'Этого игрока уже нет в клане', 404);
  if (msg.includes('not_owner')) return new GameError('forbidden', 'Это может только глава клана', 403);
  if (msg.includes('no_user')) return new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
  return e;
}

// Очки недели считаются от опыта на её начало — отметка должна уже стоять
async function settleWeek(ctx) {
  const row = await ctx.store.getUser(ctx.userId);
  if (!row) throw new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
  let st = readState(row);
  requireFeatures(st);
  const now = ctx.now();
  if (st.quests.w !== clanWeek(now) || st.quests.day !== questDay(now) || st.xp > toInt(st.quests.x0) + XP.DAILY_CAP) {
    await mutate(ctx, () => ({}));
    st = readState(await ctx.store.getUser(ctx.userId));
  }
  return st;
}

function clanRow(c) {
  return {
    id: String(c.id),
    name: cleanName(c.name) || 'Клан',
    emoji: CLAN.EMOJI.includes(c.emoji) ? c.emoji : CLAN.EMOJI[0],
    color: CLAN.COLORS.includes(c.color) ? c.color : CLAN.COLORS[0],
    closed: c.closed === true,
    points: toInt(c.points),
    members: toInt(c.members)
  };
}
function clanView(c) {
  if (!c) return null;
  const members = (Array.isArray(c.members) ? c.members : []).map(m => ({
    id: String(m.user_id),
    name: cleanName(m.username) || 'Игрок',
    level: levelInfo(m.xp).level,
    points: toInt(m.points),
    owner: String(m.user_id) === String(c.owner_id)
  }));
  return { ...clanRow({ ...c, members: members.length }), members };
}

// ---------------------------------------------------------------------
// Битвы: помощники
// ---------------------------------------------------------------------
// Колода 1..10 в случайном порядке (криптостойкий Фишер — Йейтс)
function shuffledDeck() {
  const d = Array.from({ length: LIMITS.BATTLE_DECK }, (_, i) => i + 1);
  for (let i = d.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ----- Боты: садятся в комнату, когда их позвал создатель -----
const BOT_NAMES = ['Гоша', 'Кеша', 'Жора', 'Тоша', 'Боря', 'Лёва', 'Сёма', 'Веня'];
const isBot = id => String(id || '').startsWith('bot:');
function pickBots(n) {
  const left = BOT_NAMES.map((name, i) => ({ id: 'bot:' + (i + 1), name: 'Бот ' + name }));
  return Array.from({ length: n }, () => left.splice(crypto.randomInt(0, left.length), 1)[0]);
}
// Ход бота: любая свободная карта (колода перемешана, и что где лежит, он не знает).
// Ходит, когда игрок спрашивает, что в комнате; если никто не спросит — карту вытянет battle_tick.
async function botMove(ctx, row) {
  if (!row || row.status !== 'playing' || !isBot(row.turn_id)) return row;
  const waited = LIMITS.BATTLE_TURN_SEC * 1000 - (Date.parse(row.turn_deadline) - ctx.now());
  if (waited < LIMITS.BOT_THINK_MS) return row;
  const taken = new Set([...numArray(row.creator_picks), ...numArray(row.opponent_picks)]);
  const free = Array.from({ length: LIMITS.BATTLE_DECK }, (_, i) => i).filter(i => !taken.has(i));
  try {
    return await ctx.store.rpc('battle_draw', {
      p_battle_id: Number(row.id), p_user_id: String(row.turn_id), p_pos: pick(free),
      p_turn_sec: LIMITS.BATTLE_TURN_SEC, p_fee_pct: LIMITS.BATTLE_FEE_PCT
    });
  } catch (e) {
    if (/not_your_turn|battle_not_playing|card_taken/.test(String(e && e.message))) return row;   // уже походил по соседнему запросу
    throw e;
  }
}

function checkBattleId(id) {
  const s = id === undefined || id === null ? '' : String(id);
  if (!/^\d{1,15}$/.test(s)) throw new GameError('bad_request', 'Неверная битва');
  return Number(s);
}

// Просроченные ходы доигрывает сервер — так брошенная игра всё равно закончится
async function tickBattles(ctx, id) {
  await ctx.store.rpc('battle_tick', { p_battle_id: id, p_turn_sec: LIMITS.BATTLE_TURN_SEC, p_fee_pct: LIMITS.BATTLE_FEE_PCT });
}

const numArray = v => (Array.isArray(v) ? v.map(Number).filter(Number.isInteger) : []);
const iso = v => (v ? new Date(v).toISOString() : null);

// Что видит клиент: из колоды — только уже вытянутые карты, пока игра не закончена.
// Остальные не видит никто, иначе можно было бы выбирать карты наверняка.
function battleView(b, ctx) {
  const status = String(b.status);
  const creatorPicks = numArray(b.creator_picks);
  const opponentPicks = numArray(b.opponent_picks);
  const full = numArray(b.deck);
  const drawn = new Set([...creatorPicks, ...opponentPicks]);
  const deck = status === 'done' ? full
    : status === 'playing' ? full.map((v, i) => (drawn.has(i) ? v : null))
      : null;
  return {
    id: String(b.id),
    creatorId: String(b.creator_id),
    creatorName: cleanName(b.creator_name) || 'Игрок',
    opponentId: b.opponent_id ? String(b.opponent_id) : null,
    opponentName: b.opponent_id ? (cleanName(b.opponent_name) || 'Игрок') : null,
    bet: toInt(b.bet),
    cards: toInt(b.cards),
    status,
    creatorPicks,
    opponentPicks,
    deck,
    turnId: status === 'playing' && b.turn_id ? String(b.turn_id) : null,
    turnDeadline: status === 'playing' ? iso(b.turn_deadline) : null,
    createdAt: iso(b.created_at),
    startedAt: iso(b.started_at),
    ...(status === 'done' ? {
      creatorSum: toInt(b.creator_sum),
      opponentSum: toInt(b.opponent_sum),
      winnerId: b.winner_id ? String(b.winner_id) : null,
      prize: toInt(b.prize),
      fee: toInt(b.fee),
      finishedAt: iso(b.finished_at)
    } : {}),
    serverTime: ctx ? ctx.now() : undefined
  };
}

const botError = e => (e.code === 'not_ready' ? new GameError('not_ready', 'Боты скоро появятся', 503) : e);
function mapBattleError(e) {
  if (e instanceof GameError) return e;
  const msg = String(e && e.message || '');
  // таблицы/функций ещё нет — не запущен supabase/migration_battles.sql
  if (/PGRST20[25]|42P01|42883|does not exist|Could not find/.test(msg)) {
    return new GameError('not_ready', 'Битвы скоро появятся', 503);
  }
  if (msg.includes('battle_not_found')) return new GameError('battle_not_found', 'Битва не найдена', 404);
  if (msg.includes('battle_taken')) return new GameError('battle_taken', 'В эту комнату уже зашли или её закрыли', 409);
  if (msg.includes('battle_not_playing')) return new GameError('battle_not_playing', 'Игра уже закончилась', 409);
  if (msg.includes('not_your_turn')) return new GameError('not_your_turn', 'Сейчас ход соперника', 409);
  if (msg.includes('card_taken')) return new GameError('card_taken', 'Эту карту уже вытянули', 409);
  if (msg.includes('own_battle')) return new GameError('own_battle', 'Нельзя играть против себя');
  if (msg.includes('busy_player')) return new GameError('busy_player', 'Вы уже в другой битве — сначала доиграйте или отмените свою комнату', 409);
  if (msg.includes('no_funds')) return new GameError('no_funds', 'Недостаточно звёзд для такой ставки');
  if (msg.includes('not_participant')) return new GameError('forbidden', 'Это не ваша битва', 403);
  if (msg.includes('no_user')) return new GameError('no_user', 'Профиль не найден. Перезапустите игру.', 404);
  return e;
}

const htmlEsc = s => String(s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
const fmtStars = n => Number(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ');

// Сообщение от бота создателю: в его комнату зашли, его ход
async function notifyJoined(ctx, b) {
  if (!ctx.notify || !/^\d{1,20}$/.test(b.creatorId)) return;
  const text = `⚔️ <b>В вашу комнату зашёл соперник: ${htmlEsc(b.opponentName)}</b>\n\n` +
    `Ставка: ${fmtStars(b.bet)} ⭐, тянете по ${b.cards}.\nВаш ход — заходите, пока сервер не вытянул карту за вас.`;
  try {
    await ctx.notify(b.creatorId, text);
  } catch (e) {
    console.error('battle notify failed:', e.message);
  }
}

function checkTradeId(id) {
  const s = id === undefined || id === null ? '' : String(id);
  if (!TRADE_ID_RE.test(s)) throw new GameError('bad_request', 'Неверный обмен');
  return s;
}

async function handleAction(action, params, ctx) {
  if (typeof action !== 'string' || !hasOwn(actions, action)) {
    throw new GameError('unknown_action', 'Неизвестное действие');
  }
  const safeParams = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  ctx.newAch = null;
  ctx.payRef = null;
  const out = await actions[action](ctx, safeParams);
  if (ctx.payRef) await payReferrer(ctx, ctx.payRef);
  return ctx.newAch ? { ...out, newAch: ctx.newAch } : out;
}

module.exports = {
  handleAction,
  GameError,
  // для тестов
  _internal: { shuffledDeck, battleView, cbView, questsView, readQuests, readState, rollFromCase, statePatch, normalizeItem, getDailyStatus, parseReferrer, cleanName, ITEM_BY_NAME, LEGENDARY_POOL, MAX_INVENTORY }
};
