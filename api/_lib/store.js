// Доступ к Supabase через REST (PostgREST) с service_role ключом.
// Ключ живёт только на сервере (переменная окружения Vercel), в браузер он не попадает.

// Все колонки: так сервер не падает, если новую колонку ещё не добавили в базу
// (например, музыку до запуска supabase/migration_music.sql) — просто выключает фичу.
const USER_COLUMNS = '*';

class StoreError extends Error {}

function createSupabaseStore({ url, serviceKey, fetchImpl = fetch }) {
  if (!url || !serviceKey) throw new StoreError('Supabase не настроен');
  const base = url.replace(/\/+$/, '') + '/rest/v1';
  const enc = encodeURIComponent;

  async function request(path, { method = 'GET', body, prefer } = {}) {
    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json'
    };
    if (prefer) headers.Prefer = prefer;
    const res = await fetchImpl(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      throw new StoreError(`Supabase ${method} ${path.split('?')[0]} → ${res.status}: ${text.slice(0, 300)}`);
    }
    return text ? JSON.parse(text) : null;
  }

  return {
    async getUser(userId) {
      const rows = await request(`/users?user_id=eq.${enc(userId)}&select=${USER_COLUMNS}`);
      return rows && rows[0] ? rows[0] : null;
    },

    // Вставка нового игрока. Возвращает строку, либо null если игрок уже существует.
    async insertUser(row) {
      const rows = await request(`/users?on_conflict=user_id&select=${USER_COLUMNS}`, {
        method: 'POST',
        body: [row],
        prefer: 'resolution=ignore-duplicates,return=representation'
      });
      return rows && rows[0] ? rows[0] : null;
    },

    // Оптимистичная блокировка: запись пройдёт, только если rev не изменился.
    async updateUser(userId, expectedRev, patch) {
      const rows = await request(
        `/users?user_id=eq.${enc(userId)}&rev=eq.${enc(expectedRev)}&select=${USER_COLUMNS}`,
        { method: 'PATCH', body: patch, prefer: 'return=representation' }
      );
      return rows && rows[0] ? rows[0] : null;
    },

    async touchUser(userId, patch) {
      await request(`/users?user_id=eq.${enc(userId)}`, {
        method: 'PATCH', body: patch, prefer: 'return=minimal'
      });
    },

    async rpc(name, args) {
      return request(`/rpc/${name}`, { method: 'POST', body: args });
    },

    async getTrade(tradeId) {
      const rows = await request(`/trades?id=eq.${enc(tradeId)}&select=*`);
      return rows && rows[0] ? rows[0] : null;
    },

    async insertTrade(row) {
      const rows = await request('/trades?select=*', {
        method: 'POST', body: [row], prefer: 'return=representation'
      });
      return rows[0];
    },

    // Обновить трейд, только если его статус входит в allowedStatuses. Возвращает строку или null.
    async updateTradeIfStatus(tradeId, allowedStatuses, patch) {
      const list = allowedStatuses.map(s => enc(s)).join(',');
      const rows = await request(
        `/trades?id=eq.${enc(tradeId)}&status=in.(${list})&select=*`,
        { method: 'PATCH', body: patch, prefer: 'return=representation' }
      );
      return rows && rows[0] ? rows[0] : null;
    },

    async cancelPendingTradesFrom(userId) {
      await request(`/trades?sender_id=eq.${enc(userId)}&status=eq.pending`, {
        method: 'PATCH', body: { status: 'cancelled' }, prefer: 'return=minimal'
      });
    },

    // Битвы: колоду открытых битв сервер наружу не отдаёт (см. game.js)
    async listOpenBattles(limit) {
      return request(`/battles?status=eq.open&order=created_at.desc&limit=${Number(limit)}&select=*`);
    },

    // свои идущие и сыгранные битвы (идущие — первыми: у них нет finished_at)
    async listUserBattles(userId, limit) {
      const u = enc(userId);
      return request(`/battles?status=in.(playing,done)&or=(creator_id.eq.${u},opponent_id.eq.${u})&order=finished_at.desc.nullsfirst&limit=${Number(limit)}&select=*`);
    },

    async getBattle(id) {
      const rows = await request(`/battles?id=eq.${enc(id)}&select=*`);
      return rows && rows[0] ? rows[0] : null;
    },

    // сыгранные сегодня битвы — для заданий дня
    async countBattlesSince(userId, sinceIso) {
      const u = enc(userId);
      const rows = await request(`/battles?status=eq.done&finished_at=gte.${enc(sinceIso)}&or=(creator_id.eq.${u},opponent_id.eq.${u})&select=id&limit=50`);
      return rows ? rows.length : 0;
    },

    async countCaseBattlesSince(userId, sinceIso) {
      const rows = await request(`/case_battles?status=eq.done&finished_at=gte.${enc(sinceIso)}&slots=cs.${enc(JSON.stringify([{ id: userId }]))}&select=id&limit=50`);
      return rows ? rows.length : 0;
    },

    // Кейс-баттл: rolls (что кому выпадет) из открытых баттлов не берём вовсе
    async listOpenCaseBattles(limit) {
      return request(`/case_battles?status=eq.open&order=created_at.desc&limit=${Number(limit)}&select=id,creator_id,players,cases,cost,slots,status,created_at`);
    },

    async listUserCaseBattles(userId, limit) {
      return request(`/case_battles?status=in.(open,done)&slots=cs.${enc(JSON.stringify([{ id: userId }]))}&order=created_at.desc&limit=${Number(limit)}&select=*`);
    },

    async getCaseBattle(id) {
      const rows = await request(`/case_battles?id=eq.${enc(id)}&select=*`);
      return rows && rows[0] ? rows[0] : null;
    },

    async getReaction(targetId, fromId) {
      const rows = await request(`/reactions?target_id=eq.${enc(targetId)}&from_id=eq.${enc(fromId)}&select=emoji`);
      return rows && rows[0] ? rows[0] : null;
    },

    async getPromo(code) {
      const rows = await request(`/promo_codes?code=eq.${enc(code)}&select=*`);
      return rows && rows[0] ? rows[0] : null;
    },

    // true — если запись создана (этот игрок ещё не использовал код)
    async insertRedemption(code, userId) {
      const rows = await request('/promo_redemptions?on_conflict=code,user_id', {
        method: 'POST',
        body: [{ code, user_id: userId }],
        prefer: 'resolution=ignore-duplicates,return=representation'
      });
      return Array.isArray(rows) && rows.length > 0;
    },

    async deleteRedemption(code, userId) {
      await request(`/promo_redemptions?code=eq.${enc(code)}&user_id=eq.${enc(userId)}`, {
        method: 'DELETE', prefer: 'return=minimal'
      });
    }
  };
}

module.exports = { createSupabaseStore, StoreError, USER_COLUMNS };
