-- Matières, objectif hebdomadaire et examens, enregistrés en base
-- (auparavant gardés seulement dans le navigateur, donc perdus d'un appareil à l'autre)

alter table public.profiles add column if not exists subjects text[] not null default '{}';
alter table public.profiles add column if not exists weekly_goal_hours int not null default 10;
alter table public.profiles drop constraint if exists profiles_weekly_goal_range;
alter table public.profiles add constraint profiles_weekly_goal_range check (weekly_goal_hours between 1 and 80);
alter table public.profiles drop constraint if exists profiles_subjects_max;
alter table public.profiles add constraint profiles_subjects_max check (cardinality(subjects) <= 20);

-- L'utilisateur peut modifier ces nouvelles colonnes (le reste de l'XP reste verrouillé)
grant update (subjects, weekly_goal_hours) on public.profiles to authenticated;

create table if not exists public.exams (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  date       date not null,
  subject    text check (subject is null or char_length(subject) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists exams_user_date on public.exams (user_id, date);
alter table public.exams enable row level security;
drop policy if exists exams_own on public.exams;
create policy exams_own on public.exams for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
