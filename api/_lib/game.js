// Игровая логика на сервере. Клиент присылает только НАМЕРЕНИЕ
// («открыть кейс X», «продать предмет uid»), а результат, цены и шансы
// считаются здесь — по shared/catalog.js.
const crypto = require('crypto');
const catalog = require('../../shared/catalog.js');

const {
  casesData, WALLPAPERS, MUSIC_KITS, dailyRewards, TON_PACKAGES,
  RAINBOW_COLORS, TON_BANK_TOTAL, LIMITS
} = catalog;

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
const WALLPAPER_BY_ID = new Map(WALLPAPERS.map(w => [w.id, w]));
const MUSIC_BY_ID = new Map(MUSIC_KITS.map(k => [k.id, k]));
const FREE_MUSIC = MUSIC_KITS.filter(k => k.price === 0).map(k => k.id);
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
    const exact = ITEM_BY_KEY.get(`${raw.caseKey}::${raw.name}`);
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
  const musicKits = [...new Set([...FREE_MUSIC, ...stringArray(row.music_kits).filter(id => MUSIC_BY_ID.has(id))])];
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
    createdAt: row.created_at || null
  };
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
    ...(st.clipReady ? { music_clip: st.musicClip } : {})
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
    const result = (await fn(st, now)) || {};
    const patch = statePatch(st);
    const rev = toInt(row.rev);
    patch.rev = rev + 1;
    const saved = await ctx.store.updateUser(ctx.userId, rev, patch);
    if (saved) {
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
  return publicState(readState(row), ctx.userId, ctx.now());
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

    if (!row) {
      const tgName = cleanName([ctx.tgUser && ctx.tgUser.first_name, ctx.tgUser && ctx.tgUser.last_name].filter(Boolean).join(' '));
      const referrer = parseReferrer(ctx.startParam);
      const refRow = referrer && referrer !== userId ? await store.getUser(referrer) : null;
      const welcome = refRow ? LIMITS.REFERRAL_WELCOME_STARS : 0;

      const inserted = await store.insertUser({
        user_id: userId,
        username: tgName || 'Игрок',
        balance: 1000 + welcome,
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
        if (refRow) {
          welcomeBonus = welcome;
          try {
            await store.rpc('credit_referral', {
              p_referrer: referrer,
              p_referee: userId,
              p_referee_name: tgName || 'Друг',
              p_base: LIMITS.REFERRAL_BASE_REWARD,
              p_step: LIMITS.REFERRAL_STEP_REWARD
            });
          } catch (e) {
            console.error('credit_referral failed:', e.message);
          }
        }
      } else {
        row = await store.getUser(userId);
        if (!row) throw new GameError('no_user', 'Не удалось создать профиль', 500);
      }
    }

    const st = readState(row);
    if (needsPersist(row, st)) {
      // Однократная «чистка»: uid у предметов, цены из каталога, валидные обои
      const res = await mutate(ctx, () => ({}));
      return { state: res.state, welcomeBonus };
    }
    return { state: publicState(st, userId, ctx.now()), welcomeBonus };
  },

  async heartbeat(ctx) {
    await ctx.store.touchUser(ctx.userId, { last_seen: new Date(ctx.now()).toISOString() });
    return {};
  },

  async open_case(ctx, params) {
    const caseKey = params.caseKey;
    if (typeof caseKey !== 'string' || !hasOwn(casesData, caseKey)) throw new GameError('bad_request', 'Кейс не найден');
    const c = casesData[caseKey];
    const qty = intIn(params.qty ?? 1, 1, c.price === 0 ? LIMITS.FREE_CASE_MAX_QTY : LIMITS.MAX_CASES_PER_OPEN, 'qty');
    const currency = c.currency || 'stars';
    const total = c.price * qty;
    let tonSpent = 0;

    const res = await mutate(ctx, (st, now) => {
      tonSpent = 0;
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
      if (free) st.lastFreeOpen = new Date(now).toISOString();
      else st.lastCaseOpen = new Date(now).toISOString();
      return { items };
    });

    if (tonSpent > 0) {
      try {
        await ctx.store.rpc('ton_bank_adjust', { p_delta: tonSpent, p_cap: TON_BANK_TOTAL });
      } catch (e) {
        console.error('ton_bank return failed:', e.message);
      }
    }
    return res;
  },

  async sell(ctx, params) {
    const uids = params.uids;
    if (!Array.isArray(uids) || uids.length === 0 || uids.length > MAX_INVENTORY || !uids.every(u => typeof u === 'string')) {
      throw new GameError('bad_request', 'Не указаны предметы');
    }
    const wanted = new Set(uids);
    return mutate(ctx, (st) => {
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
      return { sold, stars, ton };
    });
  },

  async sell_all(ctx) {
    return mutate(ctx, (st) => {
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
      return { sold, stars, ton };
    });
  },

  async upgrade(ctx, params) {
    const target = typeof params.targetName === 'string' ? ITEM_BY_NAME.get(params.targetName) : null;
    if (!target) throw new GameError('bad_request', 'Желаемый предмет не найден');
    return mutate(ctx, (st) => {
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
      }
      return { success, chance: shown, item };
    });
  },

  async fuse(ctx, params) {
    const name = params.name;
    if (typeof name !== 'string') throw new GameError('bad_request', 'Не указан предмет');
    return mutate(ctx, (st) => {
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
      return { nft };
    });
  },

  async claim_daily(ctx) {
    return mutate(ctx, (st, now) => {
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
        const gifts = [...ITEM_BY_KEY.values()].filter(r => r.item.rarity === 'rare' || r.item.rarity === 'epic');
        item = makeItem(pick(gifts));
        st.inventory.unshift(item);
      }
      st.lastDailyClaim = new Date(now).toISOString();
      st.dailyStreak = status.streakReset ? 1 : idx + 1;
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
    return mutate(ctx, (st) => {
      const idx = requireItem(st, params.uid);
      const [item] = st.inventory.splice(idx, 1);
      if (st.showcase[slot]) st.inventory.push(st.showcase[slot]);
      st.showcase[slot] = item;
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

  async state(ctx) {
    return { state: await freshState(ctx) };
  }
};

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
  return actions[action](ctx, safeParams);
}

module.exports = {
  handleAction,
  GameError,
  // для тестов
  _internal: { shuffledDeck, battleView, readState, rollFromCase, statePatch, normalizeItem, getDailyStatus, parseReferrer, cleanName, ITEM_BY_NAME, LEGENDARY_POOL, MAX_INVENTORY }
};
