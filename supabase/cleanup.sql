-- =====================================================================
-- OpenCaser: разбор «нафармленного» после закрытия дыр
-- Запускать в Supabase → SQL Editor ПОСЛЕ migration_security.sql.
--
-- Шаг 1 только смотрит. Шаги 2–4 закомментированы: выберите ОДИН вариант,
-- раскомментируйте его и выполните. Перед этим сделайте бэкап (шаг 0).
-- =====================================================================


-- ---------- Шаг 0. Бэкап (рекомендуется) ----------
-- create table if not exists users_backup_before_cleanup as select * from public.users;


-- ---------- Шаг 1. Посмотреть, кто сколько «заработал» ----------
select
  user_id,
  username,
  balance,
  ton_balance,
  autumn_leaves,
  jsonb_array_length(coalesce(inventory, '[]'::jsonb)) as items,
  (select coalesce(sum((it->>'price')::numeric), 0)
     from jsonb_array_elements(coalesce(inventory, '[]'::jsonb)) it
    where jsonb_typeof(it->'price') = 'number') as inventory_value_as_stored,
  last_seen
from public.users
order by balance desc nulls last
limit 50;

-- Сколько всего игроков и у скольких баланс выше порога (порог поменяйте)
select
  count(*) as players,
  count(*) filter (where balance > 1000000) as balance_over_1m,
  count(*) filter (where ton_balance > 10000) as ton_over_10k
from public.users;


-- ---------- Шаг 2 (вариант А). Полный сброс экономии для всех ----------
-- Честно ко всем: каждый начинает заново с 1000 ⭐.
-- Имена, рефералы и стрик ежедневок сохраняются.
--
-- begin;
-- update public.trades set status = 'cancelled' where status in ('pending', 'active');
-- update public.users set
--   balance = 1000,
--   ton_balance = 0,
--   autumn_leaves = 0,
--   inventory = '[]'::jsonb,
--   showcase = '[null,null,null]'::jsonb,
--   purchased_wallpapers = default,
--   equipped_wallpaper = null,
--   rev = rev + 1;
-- update public.ton_bank set remaining = 100000 where id = 1;
-- commit;


-- ---------- Шаг 2 (вариант Б). Сбросить только подозрительных ----------
-- Подставьте пороги после просмотра шага 1. Обычный игрок за всё время
-- редко набирает больше нескольких сотен тысяч ⭐.
--
-- begin;
-- update public.trades set status = 'cancelled'
--  where status in ('pending', 'active')
--    and (sender_id::text in (select user_id::text from public.users where balance > 1000000 or ton_balance > 10000)
--      or receiver_id::text in (select user_id::text from public.users where balance > 1000000 or ton_balance > 10000));
-- update public.users set
--   balance = 1000,
--   ton_balance = 0,
--   autumn_leaves = 0,
--   inventory = '[]'::jsonb,
--   showcase = '[null,null,null]'::jsonb,
--   purchased_wallpapers = default,
--   equipped_wallpaper = null,
--   rev = rev + 1
-- where balance > 1000000 or ton_balance > 10000;
-- commit;


-- ---------- Шаг 2 (вариант В). Сбросить конкретных игроков по id ----------
-- begin;
-- update public.users set
--   balance = 1000, ton_balance = 0, autumn_leaves = 0,
--   inventory = '[]'::jsonb, showcase = '[null,null,null]'::jsonb,
--   purchased_wallpapers = default, equipped_wallpaper = null,
--   rev = rev + 1
-- where user_id::text in ('111111111', '222222222');
-- commit;


-- ---------- Шаг 3. Удалить «мусорных» гостей ----------
-- Старый клиент создавал игроков вида guest_user_123 вне Telegram.
-- Новый сервер их не пустит, в рейтинге они больше не нужны.
--
-- delete from public.users where user_id::text like 'guest_user_%';


-- ---------- Шаг 4. Проверка после очистки ----------
-- select user_id, username, balance, ton_balance from public.users order by balance desc limit 20;
