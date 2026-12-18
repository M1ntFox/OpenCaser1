-- =====================================================================
-- OpenCaser: музыка в профиле
-- Выполнить ОДИН раз в Supabase → SQL Editor. Можно запускать повторно.
-- До запуска игра работает как раньше, только купить/поставить музыку нельзя.
-- =====================================================================
begin;

alter table public.users add column if not exists music_kits jsonb default '[]'::jsonb;
alter table public.users add column if not exists equipped_music text;
-- выбранный кусок трека: [начало, конец] в секундах
alter table public.users add column if not exists music_clip jsonb;

-- какую музыку поставил игрок и какой кусок — видно всем (как фон витрины); список покупок — нет
grant select (equipped_music, music_clip) on public.users to anon, authenticated;

commit;
