-- ════════════════════════════════════════════════════════════════════════════
-- Jardin zen : chaque minute de focus fait pousser le jardin de l'élève.
-- Une session où l'élève a quitté l'onglet compte moitié (« des pétales sont tombés »).
-- Additif : l'ancien site continue d'appeler complete_focus_session sans p_distracted.
-- ════════════════════════════════════════════════════════════════════════════
alter table public.focus_sessions add column if not exists distracted boolean not null default false;

drop function if exists public.complete_focus_session(text, int, date, text);
create or replace function public.complete_focus_session(
  p_type text, p_duration int, p_today date, p_subject text default null, p_distracted boolean default false)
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

  insert into focus_sessions (user_id, session_type, duration, xp_earned, subject, distracted)
  values (v_user, coalesce(p_type,'pomodoro'), p_duration, v_xp, nullif(trim(p_subject),''), coalesce(p_distracted, false))
  returning id into v_session;

  update profiles set
    sessions_completed = coalesce(sessions_completed,0) + 1,
    total_focus_hours  = coalesce(total_focus_hours,0) + p_duration / 60.0,
    streak = v_streak, longest_streak = v_longest, last_session_date = v_day
  where id = v_user;

  v_res := ff_grant(v_user, 'focus', v_session::text, v_xp, v_day);
  return v_res || jsonb_build_object('session_id', v_session, 'streak', v_streak, 'multiplier', v_mult);
end $$;
revoke all on function public.complete_focus_session(text, int, date, text, boolean) from public, anon;
grant execute on function public.complete_focus_session(text, int, date, text, boolean) to authenticated;

-- Jardin d'un élève (le sien, ou celui d'un autre s'il n'est pas masqué du classement)
create or replace function public.garden(p_user uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_id uuid := coalesce(p_user, auth.uid());
  v_name text; v_prefs jsonb; v_tz text; v_res jsonb;
begin
  if v_me is null then raise exception 'non connecté'; end if;
  select coalesce(nullif(display_name,''), nullif(name,''), nullif(full_name,''), 'Anonyme'), coalesce(prefs,'{}')
    into v_name, v_prefs from profiles where id = v_id;
  if not found then return null; end if;
  if v_id <> v_me and coalesce(v_prefs->>'leaderboard','') = 'masque' then return null; end if;
  v_tz := coalesce((select z.name from pg_timezone_names z where z.name = v_prefs->>'tz' limit 1), 'Europe/Paris');

  select jsonb_build_object(
    'name', v_name,
    'is_me', v_id = v_me,
    'points', coalesce(round(sum(case when distracted then duration * 0.5 else duration end)), 0)::int,
    'minutes', coalesce(sum(duration), 0)::int,
    'sessions', count(*),
    'distracted', count(*) filter (where distracted),
    'active7', count(distinct (completed_at at time zone v_tz)::date) filter (where completed_at > now() - interval '7 days'),
    'since', min(completed_at))
  into v_res
  from focus_sessions where user_id = v_id;
  return v_res;
end $$;
revoke all on function public.garden(uuid) from public, anon;
grant execute on function public.garden(uuid) to authenticated;
