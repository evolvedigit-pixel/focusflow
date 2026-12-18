-- ════════════════════════════════════════════════════════════════════════════
-- « Mon programme » : chapitres à retenir + date d'examen + temps par jour.
-- La mémoire de chaque chapitre est calculée côté appli (lib/memoire.ts) à partir
-- de stability et last_reviewed. Aucune IA.
-- ════════════════════════════════════════════════════════════════════════════

alter table public.profiles add column if not exists exam_date date;
alter table public.profiles add column if not exists daily_minutes int not null default 50;
alter table public.profiles drop constraint if exists profiles_daily_minutes_range;
alter table public.profiles add constraint profiles_daily_minutes_range check (daily_minutes between 25 and 300);
grant update (exam_date, daily_minutes) on public.profiles to authenticated;

create table if not exists public.chapters (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  subject       text not null check (char_length(subject) between 1 and 40),
  name          text not null check (char_length(name) between 1 and 80),
  stability     numeric(6,2) not null default 1 check (stability between 0.5 and 240),
  last_reviewed timestamptz,
  reviews       int not null default 0 check (reviews >= 0),
  created_at    timestamptz not null default now()
);
create index if not exists chapters_user on public.chapters (user_id);
alter table public.chapters enable row level security;
drop policy if exists chapters_own on public.chapters;
create policy chapters_own on public.chapters for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 300 chapitres maximum par élève
create or replace function public.chapters_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.chapters where user_id = new.user_id) >= 300 then
    raise exception 'Limite de 300 chapitres atteinte';
  end if;
  return new;
end $$;
drop trigger if exists chapters_limit on public.chapters;
create trigger chapters_limit before insert on public.chapters for each row execute function public.chapters_limit();

-- Les visiteurs non connectés n'ont rien à faire sur cette table
revoke all on public.chapters from anon;
