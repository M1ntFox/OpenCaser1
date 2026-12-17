// Напоминание о ежедневной награде. Запускается кроном Vercel (см. vercel.json).
// Вызвать его может только тот, кто знает CRON_SECRET: Vercel сам добавляет
// заголовок "Authorization: Bearer <CRON_SECRET>" к запросам крона.
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jbywybwncekaoawzqury.supabase.co';
const APP_URL = 'https://open-caser1.vercel.app';
const PAGE_SIZE = 500;

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async function handler(req, res) {
  const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const CRON_SECRET = process.env.CRON_SECRET;

  if (!BOT_TOKEN || !SERVICE_KEY || !CRON_SECRET) {
    return res.status(500).json({ error: 'Не заданы TELEGRAM_BOT_TOKEN / SUPABASE_SERVICE_ROLE_KEY / CRON_SECRET' });
  }
  if (!safeEqual(req.headers.authorization || '', `Bearer ${CRON_SECRET}`)) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  const headers = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };

  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    let notified = 0;
    let offset = 0;

    for (;;) {
      const url = `${SUPABASE_URL}/rest/v1/users?select=user_id,username,last_daily_claim,last_notified_daily` +
        `&last_daily_claim=not.is.null&last_daily_claim=lte.${encodeURIComponent(cutoff)}` +
        `&order=user_id.asc&limit=${PAGE_SIZE}&offset=${offset}`;
      const r = await fetch(url, { headers });
      if (!r.ok) {
        console.error('Supabase error:', r.status, await r.text());
        return res.status(500).json({ error: 'supabase_error' });
      }
      const users = await r.json();

      for (const user of users) {
        if (!/^\d+$/.test(String(user.user_id))) continue;
        const lastClaim = Date.parse(user.last_daily_claim);
        const lastNotified = user.last_notified_daily ? Date.parse(user.last_notified_daily) : 0;
        if (!(lastNotified < lastClaim)) continue;

        const name = escapeHtml((user.username || 'Игрок').slice(0, 64));
        const text = `🎁 <b>Ежедневная награда готова!</b>\n\nПривет, ${name}! Прошло 24 часа с вашего последнего бонуса. ` +
          `Заходите скорее, чтобы забрать свои ⭐ звёзды и не сбросить стрик!`;

        const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: user.user_id,
            text,
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: [[{ text: '🚀 Забрать бонус', web_app: { url: APP_URL } }]] }
          })
        });

        // Отмечаем и при «бот заблокирован» (403/400), чтобы не пытаться каждый день
        if (tgRes.ok || tgRes.status === 403 || tgRes.status === 400) {
          if (tgRes.ok) notified++;
          await fetch(`${SUPABASE_URL}/rest/v1/users?user_id=eq.${encodeURIComponent(user.user_id)}`, {
            method: 'PATCH',
            headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({ last_notified_daily: new Date().toISOString() })
          });
        }
        await sleep(40); // лимит Telegram ~30 сообщений в секунду
      }

      if (users.length < PAGE_SIZE) break;
      offset += PAGE_SIZE;
    }

    return res.status(200).json({ success: true, notifiedUsers: notified });
  } catch (err) {
    console.error('daily-notifier error:', err);
    return res.status(500).json({ error: 'internal_error' });
  }
};
