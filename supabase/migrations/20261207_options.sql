-- ════════════════════════════════════════════════════════════════════════════
-- Options de révision : rappel quotidien, minuteur, jours de repos,
-- fin de journée décalée et confidentialité du classement.
-- Tout est additif : le site actuel continue de fonctionner sans changement.
-- ════════════════════════════════════════════════════════════════════════════

-- ─── Préférences de l'élève (une seule colonne JSON) ───────────────────────────
--   timer       : { session, custom, pause, autoBreak, sound, volume }
--   restDays    : jours de repos, 1 = lundi … 7 = dimanche (2 au maximum)
--   dayEnd      : la journée se termine à 0, 1, 2, 3 ou 4 h du matin
--   leaderboard : "public" | "sans_photo" | "masque"
--   reminder    : { on, hour }
--   tz          : fuseau horaire du navigateur (ex. Europe/Paris)
alter table public.profiles add column if not exists prefs jsonb not null default '{}'::jsonb;
grant update (prefs) on public.profiles to authenticated;

-- Lecture sûre d'un entier écrit par le navigateur (jamais d'erreur)
create or replace function public.ff_int(p text, p_default int, p_min int, p_max int)
returns int language sql immutable as $$
  select case when p ~ '^-?[0-9]{1,4}$' then least(p_max, greatest(p_min, p::int)) else p_default end
$$;

-- Jours de repos choisis (au plus 2)
create or replace function public.ff_rest_days(p_prefs jsonb) returns int[]
language sql immutable as $$
  select coalesce(array_agg(v::int), '{}') from (
    select v from jsonb_array_elements_text(
      case when jsonb_typeof(p_prefs->'restDays') = 'array' then p_prefs->'restDays' else '[]'::jsonb end) v
    where v ~ '^[1-7]$' limit 2) s
$$;

-- La série continue de p_last à p_day si tous les jours entre les deux sont des jours de repos
create or replace function public.ff_streak_alive(p_last date, p_day date, p_rest int[])
returns boolean language sql immutable as $$
  select p_last is not null and p_last < p_day and p_day - p_last <= 7 and not exists (
    select 1 from generate_series(p_last + 1, p_day - 1, interval '1 day') g
    where not (extract(isodow from g)::int = any(p_rest)))
$$;

-- Série affichée : 0 si elle est déjà cassée
create or replace function public.ff_effective_streak(p_streak int, p_last date, p_today date, p_prefs jsonb)
returns int language sql immutable as $$
  select case when p_last = p_today or ff_streak_alive(p_last, p_today, ff_rest_days(p_prefs))
              then coalesce(p_streak, 0) else 0 end
$$;

-- ─── Session de focus : la série tient compte des jours de repos ──────────────
create or replace function public.complete_focus_session(
  p_type text, p_duration int, p_today date, p_subject text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_day date := ff_safe_day(p_today);
  v_last_at timestamptz; v_today_minutes int;
  v_streak int; v_longest int; v_last_day date; v_prefs jsonb;
  v_mult numeric; v_xp int; v_session uuid; v_res jsonb;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  if p_duration is null or p_duration < 1 or p_duration > 180 then
    raise exception 'durée invalide';
  end if;

  select max(completed_at) into v_last_at from focus_sessions where user_id = v_user;
  if v_last_at is not null and now() - v_last_at < make_interval(mins => greatest(1, floor(p_duration * 0.9)::int)) then
    raise exception 'session trop rapprochée de la précédente';
  end if;
  select coalesce(sum(duration),0) into v_today_minutes from focus_sessions
   where user_id = v_user and completed_at > now() - interval '24 hours';
  if v_today_minutes + p_duration > 16 * 60 then
    raise exception 'plafond quotidien atteint';
  end if;

  select coalesce(streak,0), coalesce(longest_streak,0), last_session_date, coalesce(prefs, '{}')
    into v_streak, v_longest, v_last_day, v_prefs from profiles where id = v_user;
  if v_last_day = v_day then null;
  elsif ff_streak_alive(v_last_day, v_day, ff_rest_days(v_prefs)) then v_streak := v_streak + 1;
  else v_streak := 1;
  end if;
  v_longest := greatest(v_longest, v_streak);

  v_mult := least(1.5, 1 + 0.1 * floor(v_streak / 7.0));
  v_xp := round(p_duration * v_mult);

  insert into focus_sessions (user_id, session_type, duration, xp_earned, subject)
  values (v_user, coalesce(p_type,'pomodoro'), p_duration, v_xp, nullif(trim(p_subject),''))
  returning id into v_session;

  update profiles set
    sessions_completed = coalesce(sessions_completed,0) + 1,
    total_focus_hours  = coalesce(total_focus_hours,0) + p_duration / 60.0,
    streak = v_streak, longest_streak = v_longest, last_session_date = v_day
  where id = v_user;

  v_res := ff_grant(v_user, 'focus', v_session::text, v_xp, v_day);
  return v_res || jsonb_build_object('session_id', v_session, 'streak', v_streak, 'multiplier', v_mult);
end $$;

-- ─── Classement : seulement les infos utiles, et le choix de chacun respecté ──
create or replace function public.leaderboard(p_today date)
returns table (id uuid, name text, avatar_url text, level int, total_xp int, streak int,
               hours numeric, sessions int, is_me boolean, hidden boolean)
language sql stable security definer set search_path = public as $$
  select p.id,
         coalesce(nullif(p.display_name,''), nullif(p.name,''), nullif(p.full_name,''), 'Anonyme'),
         case when p.prefs->>'leaderboard' in ('sans_photo','masque') and p.id <> auth.uid() then null else p.avatar_url end,
         coalesce(p.level,1), coalesce(p.total_xp,0),
         ff_effective_streak(p.streak, p.last_session_date, ff_safe_day(p_today), p.prefs),
         round(coalesce(p.total_focus_hours,0), 1), coalesce(p.sessions_completed,0),
         p.id = auth.uid(), coalesce(p.prefs->>'leaderboard','') = 'masque'
  from profiles p
  where auth.uid() is not null
    and (coalesce(p.prefs->>'leaderboard','') <> 'masque' or p.id = auth.uid())
  order by coalesce(p.total_xp,0) desc
  limit 100
$$;
revoke all on function public.leaderboard(date) from public, anon;
grant execute on function public.leaderboard(date) to authenticated;

-- ─── Rappel quotidien : abonnements aux notifications ─────────────────────────
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists push_select_own on public.push_subscriptions;
create policy push_select_own on public.push_subscriptions for select using (auth.uid() = user_id);
revoke insert, update, delete on public.push_subscriptions from anon, authenticated;

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'abonnement invalide';
  end if;
  -- Un navigateur = un compte : si quelqu'un d'autre s'était abonné sur ce navigateur, on le remplace
  delete from push_subscriptions where endpoint = p_endpoint;
  insert into push_subscriptions(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth);
  -- 5 appareils au maximum par élève
  delete from push_subscriptions where endpoint in (
    select endpoint from push_subscriptions where user_id = auth.uid() order by created_at desc offset 5);
end $$;

create or replace function public.remove_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;
revoke all on function public.save_push_subscription(text,text,text) from public, anon;
revoke all on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text,text,text) to authenticated;
grant execute on function public.remove_push_subscription(text) to authenticated;

-- Un seul rappel par jour et par élève
create table if not exists public.reminders_sent (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     date not null,
  primary key (user_id, day)
);
alter table public.reminders_sent enable row level security;

-- Élèves à prévenir maintenant (appelé chaque heure par la fonction « rappels »)
create or replace function public.ff_due_reminders()
returns table (user_id uuid, streak int, endpoint text, p256dh text, auth text)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with u as (
    select p.id, p.prefs, p.streak as s, p.last_session_date as last,
           coalesce((select z.name from pg_timezone_names z where z.name = p.prefs->>'tz' limit 1), 'Europe/Paris') as tz
    from profiles p
    where p.prefs->'reminder'->>'on' = 'true'
      and exists (select 1 from push_subscriptions ps where ps.user_id = p.id)
  ), d as (
    select u.*, (now() at time zone u.tz) as lt,
           ((now() at time zone u.tz) - make_interval(hours => ff_int(u.prefs->>'dayEnd', 0, 0, 4)))::date as today
    from u
  ), due as (
    select d.* from d
    where extract(hour from d.lt)::int = ff_int(d.prefs->'reminder'->>'hour', 18, 0, 23)
      and (d.last is null or d.last < d.today)
      and not (extract(isodow from d.today)::int = any(ff_rest_days(d.prefs)))
  ), ins as (
    insert into reminders_sent(user_id, day) select due.id, due.today from due
    on conflict do nothing returning reminders_sent.user_id
  )
  select ins.user_id, ff_effective_streak(due.s, due.last, due.today, due.prefs), ps.endpoint, ps.p256dh, ps.auth
  from ins join due on due.id = ins.user_id join push_subscriptions ps on ps.user_id = ins.user_id;
end $$;
revoke all on function public.ff_due_reminders() from public, anon, authenticated;
grant execute on function public.ff_due_reminders() to service_role;

-- Abonnement expiré (le navigateur l'a supprimé) : appelé par la fonction « rappels »
create or replace function public.ff_drop_push(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint
$$;
revoke all on function public.ff_drop_push(text) from public, anon, authenticated;
grant execute on function public.ff_drop_push(text) to service_role;
