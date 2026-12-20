-- =====================================================================
-- OpenCaser: игра с ботом в битвах на картах и кейс-баттлах
-- Выполнить в Supabase → SQL Editor (целиком), после всех прошлых файлов.
-- Можно запускать повторно. До запуска кнопка «Позвать бота» отвечает
-- «скоро», остальная игра работает как раньше.
-- Если позже заново запустите migration_battles.sql или migration_stats.sql —
-- после них запустите и этот файл.
--
-- Бот — не игрок: строки в users у него нет, его номер начинается с «bot:».
-- Поэтому выигрыш бота просто сгорает, а в топы он попасть не может.
-- Карты и предметы бота такие же случайные, как у людей: колода и выпадения
-- решены на сервере ещё при создании комнаты.
-- =====================================================================
begin;

-- 1. Карты: бот садится в мою открытую комнату, первый ход — мой
create or replace function public.battle_bot(
  p_battle_id bigint, p_user_id text, p_bot_id text, p_bot_name text, p_first_sec integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  b battles%rowtype;
begin
  if p_bot_id is null or p_bot_id not like 'bot:%' then
    raise exception 'bad_request';
  end if;
  select * into b from battles where id = p_battle_id for update;
  if not found then
    raise exception 'battle_not_found';
  end if;
  if b.creator_id <> p_user_id then
    raise exception 'not_participant';
  end if;
  if b.status <> 'open' then
    raise exception 'battle_taken';
  end if;
  update battles
     set opponent_id = p_bot_id,
         opponent_name = left(p_bot_name, 64),
         opponent_picks = '[]'::jsonb,
         status = 'playing',
         turn_id = b.creator_id,
         turn_deadline = now() + make_interval(secs => p_first_sec),
         started_at = now()
   where id = b.id
  returning * into b;
  return to_jsonb(b);
end $$;

-- Ход и выплата — как раньше, меняется только опыт за игру с ботом
create or replace function public.battle_apply_move(
  p_battle_id bigint, p_pos integer, p_fee_pct integer, p_next_deadline timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  b battles%rowtype;
  c_sum integer;
  o_sum integer;
  pot bigint;
  v_fee bigint;
  v_prize bigint;
  v_winner text;
begin
  select * into b from battles where id = p_battle_id;
  if b.turn_id = b.creator_id then
    b.creator_picks := b.creator_picks || jsonb_build_array(p_pos);
  else
    b.opponent_picks := coalesce(b.opponent_picks, '[]'::jsonb) || jsonb_build_array(p_pos);
  end if;

  if jsonb_array_length(b.creator_picks) < b.cards or jsonb_array_length(b.opponent_picks) < b.cards then
    update battles
       set creator_picks = b.creator_picks,
           opponent_picks = b.opponent_picks,
           turn_id = case when b.turn_id = b.creator_id then b.opponent_id else b.creator_id end,
           turn_deadline = p_next_deadline
     where id = b.id;
    return;
  end if;

  -- последняя карта: считаем и платим
  select coalesce(sum((b.deck ->> ((e::text)::int))::int), 0) into c_sum from jsonb_array_elements(b.creator_picks) e;
  select coalesce(sum((b.deck ->> ((e::text)::int))::int), 0) into o_sum from jsonb_array_elements(b.opponent_picks) e;

  perform 1 from users
   where user_id::text in (b.creator_id, b.opponent_id)
   order by user_id::text
   for update;

  pot := b.bet * 2;
  if c_sum = o_sum then
    -- ничья: каждому возвращается его ставка, без комиссии
    v_fee := 0;
    v_prize := 0;
    v_winner := null;
    update users set balance = coalesce(balance, 0) + b.bet, rev = rev + 1
     where user_id::text in (b.creator_id, b.opponent_id);
  else
    v_fee := (pot * greatest(0, least(p_fee_pct, 50))) / 100;
    v_prize := pot - v_fee;
    v_winner := case when c_sum > o_sum then b.creator_id else b.opponent_id end;
    update users set balance = coalesce(balance, 0) + v_prize, rev = rev + 1
     where user_id::text = v_winner;
  end if;

  -- опыт обоим; за игру с ботом — без бонуса +10, иначе опыт можно набивать в одиночку копеечными ставками
  begin
    update users set xp = coalesce(xp, 0) + case when b.opponent_id like 'bot:%' then 0 else 10 end + greatest(1, round(log(10, b.bet::numeric) * 4))::int, rev = rev + 1
     where user_id::text in (b.creator_id, b.opponent_id);
  exception when undefined_column then
    null;
  end;

  update battles
     set creator_picks = b.creator_picks,
         opponent_picks = b.opponent_picks,
         creator_sum = c_sum,
         opponent_sum = o_sum,
         winner_id = v_winner,
         prize = v_prize,
         fee = v_fee,
         status = 'done',
         turn_id = null,
         turn_deadline = null,
         finished_at = now()
   where id = b.id;
end $$;

-- 2. Кейс-баттл: боты занимают все свободные места, и баттл сразу играется
create or replace function public.cbattle_bots(p_id bigint, p_user_id text, p_bots jsonb, p_max_inv integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  b case_battles%rowtype;
  v_need integer;
  v_ids text[];
  v_totals jsonb;
  v_max bigint;
  v_top integer;
  v_winner text;
  v_all jsonb;
  i integer;
begin
  select * into b from case_battles where id = p_id for update;
  if not found then
    raise exception 'battle_not_found';
  end if;
  if b.creator_id <> p_user_id then
    raise exception 'not_participant';
  end if;
  if b.status <> 'open' then
    raise exception 'battle_taken';
  end if;
  v_need := b.players - jsonb_array_length(b.slots);
  if jsonb_array_length(p_bots) < v_need
     or exists (select 1 from jsonb_array_elements(p_bots) e where coalesce(e ->> 'id', '') not like 'bot:%') then
    raise exception 'bad_request';
  end if;

  -- живые участники (они уже заплатили) блокируются в одном порядке
  select array_agg(e ->> 'id') into v_ids from jsonb_array_elements(b.slots) e;
  perform 1 from users where user_id::text = any(v_ids) order by user_id::text for update;

  select b.slots || jsonb_agg(jsonb_build_object('id', e ->> 'id', 'name', left(e ->> 'name', 64)) order by o) into b.slots
    from jsonb_array_elements(p_bots) with ordinality x(e, o) where o <= v_need;

  select jsonb_agg(t order by o) into v_totals from (
    select o, (select coalesce(sum((it ->> 'price')::bigint), 0) from jsonb_array_elements(r) it) as t
      from jsonb_array_elements(b.rolls) with ordinality x(r, o)
  ) s;
  select max(value::text::bigint) into v_max from jsonb_array_elements(v_totals);
  select count(*) into v_top from jsonb_array_elements(v_totals) where value::text::bigint = v_max;

  if v_top = 1 then
    select (b.slots -> (o::int - 1)) ->> 'id' into v_winner
      from jsonb_array_elements(v_totals) with ordinality x(value, o)
     where value::text::bigint = v_max limit 1;
    if v_winner = any(v_ids) then
      select coalesce(jsonb_agg(it order by o, p), '[]'::jsonb) into v_all
        from jsonb_array_elements(b.rolls) with ordinality x(r, o),
             jsonb_array_elements(r) with ordinality y(it, p);
      perform cb_give(v_winner, v_all, p_max_inv);
    end if;
  else
    -- ничья на первом месте: каждый живой игрок забирает своё
    v_winner := null;
    for i in 0 .. array_length(v_ids, 1) - 1 loop
      perform cb_give(v_ids[i + 1], b.rolls -> i, p_max_inv);
    end loop;
  end if;

  update users set xp = coalesce(xp, 0) + greatest(1, round(log(10, b.cost::numeric) * 4))::int, rev = rev + 1
   where user_id::text = any(v_ids);

  update case_battles
     set slots = b.slots, totals = v_totals, winner_id = v_winner, status = 'done', finished_at = now()
   where id = b.id
  returning * into b;
  return to_jsonb(b);
end $$;

-- 3. Победы над ботами не идут в счёт игр и побед — иначе топ легко накрутить
create or replace function public.count_battle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.opponent_id like 'bot:%' then
    return null;
  end if;
  update users
     set games = games + 1,
         wins = wins + case when user_id::text = new.winner_id then 1 else 0 end
   where user_id::text in (new.creator_id, new.opponent_id);
  return null;
end $$;

create or replace function public.count_case_battle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from jsonb_array_elements(new.slots) s where s ->> 'id' like 'bot:%') then
    return null;
  end if;
  update users
     set games = games + 1,
         wins = wins + case when user_id::text = new.winner_id then 1 else 0 end
   where user_id::text in (select s ->> 'id' from jsonb_array_elements(new.slots) s);
  return null;
end $$;

-- 4. Доступ: только через сервер игры
revoke all on function public.battle_bot(bigint, text, text, text, integer) from public, anon, authenticated;
revoke all on function public.cbattle_bots(bigint, text, jsonb, integer) from public, anon, authenticated;
revoke all on function public.battle_apply_move(bigint, integer, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.count_battle() from public, anon, authenticated;
revoke all on function public.count_case_battle() from public, anon, authenticated;
grant execute on function public.battle_bot(bigint, text, text, text, integer) to service_role;
grant execute on function public.cbattle_bots(bigint, text, jsonb, integer) to service_role;

commit;

-- чтобы сервер сразу увидел новые функции
notify pgrst, 'reload schema';
