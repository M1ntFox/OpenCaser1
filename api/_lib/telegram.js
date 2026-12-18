// Проверка подписи Telegram Mini App initData.
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
const crypto = require('crypto');

const DEFAULT_MAX_AGE_SEC = 24 * 60 * 60;

/**
 * Возвращает { user, startParam, authDate } если подпись верна, иначе null.
 */
function validateInitData(initData, botToken, { maxAgeSec = DEFAULT_MAX_AGE_SEC, now = Date.now() } = {}) {
  if (!initData || typeof initData !== 'string' || initData.length > 8192 || !botToken) return null;

  let params;
  try {
    params = new URLSearchParams(initData);
  } catch (_) {
    return null;
  }

  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest();
  const given = Buffer.from(hash, 'hex');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;

  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate) || authDate <= 0) return null;
  const ageSec = now / 1000 - authDate;
  if (ageSec > maxAgeSec || ageSec < -300) return null;

  let user;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch (_) {
    return null;
  }
  if (!user || (typeof user.id !== 'number' && typeof user.id !== 'string')) return null;
  const id = String(user.id);
  if (!/^\d{1,20}$/.test(id)) return null;

  return {
    user: { ...user, id },
    startParam: params.get('start_param') || '',
    authDate
  };
}

const APP_URL = 'https://open-caser1.vercel.app';

// Сообщение игроку от бота (с кнопкой «Открыть игру»). Не ждёт дольше timeoutMs.
async function sendMessage(botToken, chatId, text, { timeoutMs = 2000, button = '🎮 Открыть игру' } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: button, web_app: { url: APP_URL } }]] }
      })
    });
    return res.ok;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { validateInitData, sendMessage };
