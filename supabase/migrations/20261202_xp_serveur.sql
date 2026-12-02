-- ════════════════════════════════════════════════════════════════════════════
-- XP calculée côté serveur (ajouts uniquement : le site actuel n'est pas affecté)
-- ════════════════════════════════════════════════════════════════════════════

-- Les heures de focus étaient stockées en entier : 25 min = 0 h. On passe en décimal.
alter table public.profiles alter column total_focus_hours type numeric using total_focus_hours::numeric;
alter table public.profiles add column if not exists last_session_date date;
alter table public.focus_sessions add column if not exists subject text;

-- Journal de toutes les XP gagnées. La clé unique empêche de gagner deux fois
-- la même récompense (cocher/décocher une habitude, plusieurs journaux par jour…).
create table if not exists public.xp_events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users on delete cascade,
  source     text not null,          -- focus | task | habit | journal | daily | goal_step | quest
  ref_key    text not null,          -- identifiant de ce qui a été récompensé
  amount     int  not null,
  day        date not null,
  created_at timestamptz not null default now(),
  unique (user_id, source, ref_key)
);
create index if not exists xp_events_user_day on public.xp_events (user_id, day);
alter table public.xp_events enable row level security;
drop policy if exists xp_events_select_own on public.xp_events;
create policy xp_events_select_own on public.xp_events for select using (auth.uid() = user_id);
-- aucune policy insert/update/delete : seules les fonctions ci-dessous écrivent.

-- Seuils : XP nécessaire pour passer du niveau N au niveau N+1
create or replace function public.ff_xp_for_level(p_level int) returns int
language sql immutable as $$
  select case p_level
    when 1 then 500 when 2 then 1000 when 3 then 2000 when 4 then 3500 when 5 then 5500
    when 6 then 8000 when 7 then 11000 when 8 then 15000 when 9 then 20000 when 10 then 30000
    else p_level * 5000 end
$$;

-- Date « locale » envoyée par le navigateur, acceptée seulement si elle est à ±1 jour du serveur
create or replace function public.ff_safe_day(p_today date) returns date
language sql stable as $$
  select case when p_today between (now() at time zone 'utc')::date - 1
                                and (now() at time zone 'utc')::date + 1
              then p_today else (now() at time zone 'utc')::date end
$$;

-- Ajoute de l'XP au profil et recalcule le niveau. Usage interne uniquement.
create or replace function public.ff_grant(p_user uuid, p_source text, p_ref text, p_amount int, p_day date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_xp int; v_level int; v_prev int; v_inserted int;
begin
  insert into xp_events (user_id, source, ref_key, amount, day)
  values (p_user, p_source, p_ref, p_amount, p_day)
  on conflict (user_id, source, ref_key) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return jsonb_build_object('awarded', 0, 'reason', 'deja_recompense');
  end if;

  select coalesce(xp,0), coalesce(level,1) into v_xp, v_level from profiles where id = p_user for update;
  v_prev := v_level;
  v_xp := v_xp + p_amount;
  while v_xp >= ff_xp_for_level(v_level) loop
    v_xp := v_xp - ff_xp_for_level(v_level);
    v_level := v_level + 1;
  end loop;

  update profiles set xp = v_xp, level = v_level, xp_to_next_level = ff_xp_for_level(v_level),
    total_xp = coalesce(total_xp,0) + p_amount, updated_at = now()
  where id = p_user;

  return jsonb_build_object('awarded', p_amount, 'level', v_level, 'xp', v_xp,
    'xp_to_next_level', ff_xp_for_level(v_level), 'leveled_up', v_level > v_prev, 'previous_level', v_prev);
end $$;
revoke all on function public.ff_grant(uuid,text,text,int,date) from public, anon, authenticated;

-- ─── Session de focus terminée ──────────────────────────────────────────────
create or replace function public.complete_focus_session(
  p_type text, p_duration int, p_today date, p_subject text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_day date := ff_safe_day(p_today);
  v_last_at timestamptz; v_today_minutes int;
  v_streak int; v_longest int; v_last_day date;
  v_mult numeric; v_xp int; v_session uuid; v_res jsonb;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  if p_duration is null or p_duration < 1 or p_duration > 180 then
    raise exception 'durée invalide';
  end if;

  -- Anti-triche : impossible d'enregistrer des sessions qui se chevauchent
  select max(completed_at) into v_last_at from focus_sessions where user_id = v_user;
  if v_last_at is not null and now() - v_last_at < make_interval(mins => greatest(1, floor(p_duration * 0.9)::int)) then
    raise exception 'session trop rapprochée de la précédente';
  end if;
  -- Plafond : 16 h de focus par jour
  select coalesce(sum(duration),0) into v_today_minutes from focus_sessions
   where user_id = v_user and completed_at > now() - interval '24 hours';
  if v_today_minutes + p_duration > 16 * 60 then
    raise exception 'plafond quotidien atteint';
  end if;

  -- Série de jours
  select coalesce(streak,0), coalesce(longest_streak,0), last_session_date
    into v_streak, v_longest, v_last_day from profiles where id = v_user;
  if v_last_day = v_day then null;
  elsif v_last_day = v_day - 1 then v_streak := v_streak + 1;
  else v_streak := 1;
  end if;
  v_longest := greatest(v_longest, v_streak);

  -- +10 % par semaine de série, plafonné à ×1,5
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

-- ─── Récompenses ponctuelles (tâches, habitudes, journal, tâches du jour, étapes) ─
create or replace function public.award_xp(p_source text, p_ref uuid, p_today date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_day date := ff_safe_day(p_today);
  v_amount int; v_key text; v_ok boolean := false; v_prio text;
begin
  if v_user is null then raise exception 'non connecté'; end if;

  if p_source = 'task' then
    select priority into v_prio from todos where id = p_ref and user_id = v_user and completed;
    v_ok := found;
    v_amount := case v_prio when 'high' then 50 when 'low' then 10 else 25 end;
    v_key := p_ref::text;                               -- une fois par tâche
  elsif p_source = 'habit' then
    select true into v_ok from habit_entries
     where habit_id = p_ref and user_id = v_user and date = v_day and coalesce(completed,true);
    v_amount := 15; v_key := p_ref::text || ':' || v_day; -- une fois par habitude et par jour
  elsif p_source = 'daily' then
    select true into v_ok from daily_task_completions
     where task_id = p_ref and user_id = v_user and completed_date = v_day;
    v_amount := 10; v_key := p_ref::text || ':' || v_day;
  elsif p_source = 'journal' then
    select true into v_ok from journal_entries
     where id = p_ref and user_id = v_user and created_at > now() - interval '36 hours';
    v_amount := 10; v_key := v_day::text;                -- une fois par jour
  elsif p_source = 'goal_step' then
    select true into v_ok from goal_steps where id = p_ref and user_id = v_user and completed;
    v_amount := 20; v_key := p_ref::text;
  else
    raise exception 'source inconnue';
  end if;

  if not coalesce(v_ok,false) then
    return jsonb_build_object('awarded', 0, 'reason', 'non_valide');
  end if;
  return ff_grant(v_user, p_source, v_key, v_amount, v_day);
end $$;

-- ─── Quêtes du jour ─────────────────────────────────────────────────────────
create or replace function public.ff_quest_progress(p_user uuid, p_day date)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'focus_2x25', (select count(*) from xp_events e join focus_sessions f on f.id::text = e.ref_key
                    where e.user_id = p_user and e.source = 'focus' and e.day = p_day and f.duration >= 25),
    'focus_90',   (select coalesce(sum(f.duration),0) from xp_events e join focus_sessions f on f.id::text = e.ref_key
                    where e.user_id = p_user and e.source = 'focus' and e.day = p_day),
    'tasks_3',    (select count(*) from xp_events where user_id = p_user and source in ('task','daily') and day = p_day),
    'habit_1',    (select count(*) from xp_events where user_id = p_user and source = 'habit' and day = p_day),
    'journal_1',  (select count(*) from xp_events where user_id = p_user and source = 'journal' and day = p_day)
  )
$$;
revoke all on function public.ff_quest_progress(uuid,date) from public, anon, authenticated;

create or replace function public.get_daily_quests(p_today date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_day date := ff_safe_day(p_today); v_p jsonb; v_claimed text[];
begin
  if v_user is null then raise exception 'non connecté'; end if;
  v_p := ff_quest_progress(v_user, v_day);
  select coalesce(array_agg(ref_key), '{}') into v_claimed from xp_events
   where user_id = v_user and source = 'quest' and day = v_day;
  return jsonb_build_object('day', v_day, 'progress', v_p, 'claimed', to_jsonb(v_claimed));
end $$;

create or replace function public.claim_quest(p_quest text, p_today date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_day date := ff_safe_day(p_today); v_p jsonb; v_ok boolean; v_amount int;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  v_p := ff_quest_progress(v_user, v_day);
  case p_quest
    when 'focus_2x25' then v_ok := (v_p->>'focus_2x25')::int >= 2; v_amount := 40;
    when 'focus_90'   then v_ok := (v_p->>'focus_90')::int   >= 90; v_amount := 50;
    when 'tasks_3'    then v_ok := (v_p->>'tasks_3')::int    >= 3;  v_amount := 30;
    when 'habit_1'    then v_ok := (v_p->>'habit_1')::int    >= 1;  v_amount := 15;
    when 'journal_1'  then v_ok := (v_p->>'journal_1')::int  >= 1;  v_amount := 15;
    else raise exception 'quête inconnue';
  end case;
  if not v_ok then return jsonb_build_object('awarded', 0, 'reason', 'pas_terminee'); end if;
  return ff_grant(v_user, 'quest', p_quest || ':' || v_day, v_amount, v_day);
end $$;

grant execute on function public.complete_focus_session(text,int,date,text) to authenticated;
grant execute on function public.award_xp(text,uuid,date) to authenticated;
grant execute on function public.get_daily_quests(date) to authenticated;
grant execute on function public.claim_quest(text,date) to authenticated;
revoke execute on function public.complete_focus_session(text,int,date,text) from anon, public;
revoke execute on function public.award_xp(text,uuid,date) from anon, public;
revoke execute on function public.get_daily_quests(date) from anon, public;
revoke execute on function public.claim_quest(text,date) from anon, public;

-- total_xp reconstitué pour les profils existants
update public.profiles set total_xp = coalesce(xp,0) +
  (select coalesce(sum(public.ff_xp_for_level(l)),0) from generate_series(1, coalesce(level,1) - 1) l);
