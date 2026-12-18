// Telegram-бот на Vercel (вебхук). Telegram сам присылает сюда каждое сообщение боту,
// Vercel на долю секунды запускает этот код, и ответ уходит прямо в ответе на запрос.
// Держать что-то включённым не нужно.
//
// Подключение (один раз и после смены токена):
//   открыть https://open-caser1.vercel.app/api/bot?setup=1
// Это ставит вебхук на этот адрес, команду /start и кнопку «Играть» у поля ввода.
const crypto = require('crypto');

const APP_URL = 'https://open-caser1.vercel.app';
const BOT = 'BattleCaser_bot';
const CHANNEL = 'https://t.me/BattleCaser';

// Секрет вебхука выводим из токена: Telegram присылает его в заголовке,
// так чужой не сможет слать сюда поддельные сообщения. Сменили токен — сменился и секрет.
const webhookSecret = token => crypto.createHmac('sha256', token).update('opencaser-webhook').digest('hex').slice(0, 48);

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

const escapeHtml = s => String(s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));

async function tg(token, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const d = await r.json().catch(() => ({}));
  return { ok: !!d.ok, description: d.description };
}

// Кнопка «Играть». Приглашение друга (/start ref_123) передаём в игру через startapp —
// так же, как работает ссылка-приглашение из самой игры.
function playButton(payload) {
  if (/^ref_?\d{1,20}$/i.test(payload || '')) {
    return { text: '🎮 Играть', url: `https://t.me/${BOT}?startapp=${payload}` };
  }
  return { text: '🎮 Играть', web_app: { url: APP_URL } };
}

function replyFor(message) {
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  const name = escapeHtml(String((message.from && message.from.first_name) || 'игрок').slice(0, 64));
  const [cmd, payload] = text.split(/\s+/, 2);
  const command = (cmd || '').toLowerCase().replace(/@\w+$/, '');

  if (command === '/start') {
    return {
      text: `👋 Привет, <b>${name}</b>!\n\n` +
        `🎁 <b>Case Battle</b> — открывай кейсы, собирай редкие подарки и NFT, ` +
        `крафти, меняйся с друзьями и побеждай в битвах.\n\n` +
        `Жми кнопку ниже и забирай ежедневный бонус 👇`,
      keyboard: [[playButton(payload)], [{ text: '📢 Наш канал', url: CHANNEL }]]
    };
  }
  return {
    text: '🎮 Вся игра — по кнопке ниже.',
    keyboard: [[playButton('')]]
  };
}

module.exports = async function handler(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(500).json({ error: 'Не задан TELEGRAM_BOT_TOKEN' });

  // Подключение вебхука. Повторный вызов безвреден: ставит тот же адрес и тот же секрет.
  if (req.method === 'GET') {
    if (req.query && req.query.setup === '1') {
      const steps = {
        webhook: await tg(token, 'setWebhook', {
          url: `${APP_URL}/api/bot`,
          secret_token: webhookSecret(token),
          allowed_updates: ['message'],
          drop_pending_updates: true
        }),
        commands: await tg(token, 'setMyCommands', { commands: [{ command: 'start', description: 'Открыть игру' }] }),
        menu: await tg(token, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Играть', web_app: { url: APP_URL } } })
      };
      const ok = Object.values(steps).every(s => s.ok);
      return res.status(ok ? 200 : 502).json({ ok, steps });
    }
    return res.status(200).json({ ok: true, hint: 'Чтобы подключить бота, откройте /api/bot?setup=1' });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!safeEqual(req.headers['x-telegram-bot-api-secret-token'] || '', webhookSecret(token))) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  let update = req.body;
  if (typeof update === 'string') {
    try { update = JSON.parse(update); } catch (_) { update = null; }
  }
  const message = update && update.message;
  // отвечаем только в личке; на всё остальное — пустой ответ, чтобы Telegram не слал повторно
  if (!message || !message.chat || message.chat.type !== 'private') return res.status(200).json({});

  const { text, keyboard } = replyFor(message);
  // ответ прямо в ответе на вебхук — без лишнего запроса к Telegram
  return res.status(200).json({
    method: 'sendMessage',
    chat_id: message.chat.id,
    text,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: keyboard }
  });
};

module.exports.webhookSecret = webhookSecret;
module.exports.replyFor = replyFor;
