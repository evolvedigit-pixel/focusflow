-- ════════════════════════════════════════════════════════════════════════════
-- Fiches de révision avec répétition espacée
--   decks  : paquets de fiches (liés à une matière)
--   cards  : fiches recto / verso + planning de révision
--   review_card() : enregistre une réponse, calcule la prochaine date
--                   et accorde l'XP (2 XP par fiche, 100 fiches max par jour)
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.decks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  subject    text check (subject is null or char_length(subject) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists decks_user on public.decks (user_id);
alter table public.decks enable row level security;
drop policy if exists decks_own on public.decks;
create policy decks_own on public.decks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.cards (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  deck_id       uuid not null references public.decks on delete cascade,
  front         text not null check (char_length(front) between 1 and 500),
  back          text not null check (char_length(back) between 1 and 1000),
  due           date not null default current_date,
  interval_days int not null default 0,
  ease          numeric(4,2) not null default 2.5,
  reps          int not null default 0,
  lapses        int not null default 0,
  last_reviewed date,
  created_at    timestamptz not null default now()
);
create index if not exists cards_user_due on public.cards (user_id, due);
create index if not exists cards_deck on public.cards (deck_id);
alter table public.cards enable row level security;
drop policy if exists cards_own on public.cards;
create policy cards_own on public.cards for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from decks d where d.id = deck_id and d.user_id = auth.uid()));

-- Le navigateur crée et modifie le texte ; le planning n'est changé que par review_card()
revoke insert, update on public.cards from anon, authenticated;
grant insert (deck_id, front, back) on public.cards to authenticated;
grant update (front, back, deck_id) on public.cards to authenticated;

-- p_grade : 0 = à revoir · 1 = difficile · 2 = bien · 3 = facile
create or replace function public.review_card(p_card uuid, p_grade int, p_today date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_day date := ff_safe_day(p_today);
  c cards%rowtype;
  v_int int; v_ease numeric; v_count int; v_xp jsonb := jsonb_build_object('awarded', 0);
begin
  if v_user is null then raise exception 'non connecté'; end if;
  if p_grade not between 0 and 3 then raise exception 'note invalide'; end if;
  select * into c from cards where id = p_card and user_id = v_user for update;
  if not found then raise exception 'fiche introuvable'; end if;

  v_ease := c.ease;
  if p_grade = 0 then
    v_int := 0; v_ease := greatest(1.3, v_ease - 0.2);
    update cards set reps = 0, lapses = lapses + 1 where id = c.id;
  else
    if p_grade = 1 then
      v_int := greatest(1, round(greatest(c.interval_days,1) * 1.2)); v_ease := greatest(1.3, v_ease - 0.15);
    elsif p_grade = 2 then
      v_int := case when c.reps = 0 then 1 when c.reps = 1 then 3 else round(c.interval_days * v_ease) end;
    else
      v_int := case when c.reps = 0 then 4 else round(greatest(c.interval_days,1) * v_ease * 1.3) end;
      v_ease := least(3.5, v_ease + 0.15);
    end if;
    v_int := least(v_int, 365);
    update cards set reps = reps + 1 where id = c.id;
  end if;

  update cards set interval_days = v_int, ease = v_ease, due = v_day + v_int, last_reviewed = v_day
   where id = c.id;

  -- XP : une fois par fiche et par jour, plafonnée à 100 fiches par jour
  select count(*) into v_count from xp_events where user_id = v_user and source = 'review' and day = v_day;
  if v_count < 100 then
    v_xp := ff_grant(v_user, 'review', c.id::text || ':' || v_day, 2, v_day);
  end if;

  return v_xp || jsonb_build_object('due', v_day + v_int, 'interval', v_int);
end $$;
revoke all on function public.review_card(uuid,int,date) from public, anon;
grant execute on function public.review_card(uuid,int,date) to authenticated;
