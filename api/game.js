// Единая точка входа для всех игровых действий: POST /api/game
// Заголовок X-Telegram-Init-Data — подписанные Telegram данные игрока.
// Тело: { "action": "open_case", "params": { ... } }
const { validateInitData, sendMessage, prepareShare } = require('./_lib/telegram');
const { createSupabaseStore } = require('./_lib/store');
const { handleAction, GameError } = require('./_lib/game');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jbywybwncekaoawzqury.supabase.co';
let store = null;

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 64 * 1024) return null;
    try { body = JSON.parse(body); } catch (_) { return null; }
  }
  if (Buffer.isBuffer(body)) {
    if (body.length > 64 * 1024) return null;
    try { body = JSON.parse(body.toString('utf8')); } catch (_) { return null; }
  }
  return body && typeof body === 'object' ? body : null;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!botToken || !serviceKey) {
    console.error('TELEGRAM_BOT_TOKEN / SUPABASE_SERVICE_ROLE_KEY не заданы в Vercel');
    return send(res, 500, { ok: false, error: 'server_not_configured', message: 'Сервер не настроен' });
  }

  const auth = validateInitData(req.headers['x-telegram-init-data'], botToken);
  if (!auth) {
    return send(res, 401, {
      ok: false,
      error: 'unauthorized',
      message: 'Сессия Telegram недействительна. Откройте игру заново через бота.'
    });
  }

  const body = parseBody(req);
  if (!body) return send(res, 400, { ok: false, error: 'bad_request', message: 'Неверный запрос' });

  if (!store) store = createSupabaseStore({ url: SUPABASE_URL, serviceKey });

  try {
    const result = await handleAction(body.action, body.params, {
      store,
      userId: auth.user.id,
      tgUser: auth.user,
      startParam: auth.startParam,
      now: () => Date.now(),
      notify: (chatId, text) => sendMessage(botToken, chatId, text),
      prepareShare: (userId, result) => prepareShare(botToken, userId, result)
    });
    return send(res, 200, { ok: true, ...result });
  } catch (e) {
    if (e instanceof GameError) {
      return send(res, e.status, { ok: false, error: e.code, message: e.message, ...(e.extra || {}) });
    }
    console.error(`[game] action=${body.action} user=${auth.user.id}:`, e);
    return send(res, 500, { ok: false, error: 'server_error', message: 'Ошибка сервера, попробуйте ещё раз' });
  }
};
