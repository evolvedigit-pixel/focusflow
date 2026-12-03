-- ════════════════════════════════════════════════════════════════════════════
-- Salle d'étude : un timer partagé entre amis, rejoint par un lien
--   study_rooms  : la salle et l'état de son timer (diffusé en temps réel)
--   room_members : qui a rejoint la salle
-- Toutes les écritures passent par des fonctions qui vérifient l'appartenance.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.study_rooms (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  name          text not null check (char_length(name) between 1 and 50),
  host_id       uuid not null references auth.users on delete cascade,
  focus_min     int  not null default 25 check (focus_min between 5 and 120),
  status        text not null default 'idle' check (status in ('idle','running','paused')),
  phase         text not null default 'focus' check (phase in ('focus','break')),
  ends_at       timestamptz,
  remaining_sec int,
  cycle         int  not null default 0,
  updated_at    timestamptz not null default now(),
  created_at    timestamptz not null default now()
);
create index if not exists study_rooms_host on public.study_rooms (host_id);

create table if not exists public.room_members (
  room_id   uuid not null references public.study_rooms on delete cascade,
  user_id   uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists room_members_user on public.room_members (user_id);

create or replace function public.is_room_member(p_room uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from room_members where room_id = p_room and user_id = auth.uid())
$$;
revoke all on function public.is_room_member(uuid) from public, anon;
grant execute on function public.is_room_member(uuid) to authenticated;

alter table public.study_rooms enable row level security;
alter table public.room_members enable row level security;
drop policy if exists rooms_members_read on public.study_rooms;
create policy rooms_members_read on public.study_rooms for select using (is_room_member(id));
drop policy if exists members_read on public.room_members;
create policy members_read on public.room_members for select using (is_room_member(room_id));
revoke insert, update, delete on public.study_rooms, public.room_members from anon, authenticated;

-- Diffusion en temps réel des changements du timer
do $$ begin
  alter publication supabase_realtime add table public.study_rooms;
exception when duplicate_object then null; end $$;

-- ─── Créer une salle ─────────────────────────────────────────────────────────
create or replace function public.create_room(p_name text, p_minutes int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_code text; v_id uuid; v_n int;
  v_chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if v_user is null then raise exception 'non connecté'; end if;
  select count(*) into v_n from study_rooms where host_id = v_user;
  if v_n >= 10 then
    -- on libère la plus ancienne salle pour en créer une nouvelle
    delete from study_rooms where id = (select id from study_rooms where host_id = v_user order by updated_at limit 1);
  end if;
  loop
    v_code := (select string_agg(substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1), '') from generate_series(1,6));
    exit when not exists (select 1 from study_rooms where code = v_code);
  end loop;
  insert into study_rooms (code, name, host_id, focus_min)
  values (v_code, left(coalesce(nullif(trim(p_name),''), 'Salle d''étude'), 50), v_user, least(120, greatest(5, coalesce(p_minutes,25))))
  returning id into v_id;
  insert into room_members (room_id, user_id) values (v_id, v_user);
  return jsonb_build_object('id', v_id, 'code', v_code);
end $$;

-- ─── Rejoindre avec le code du lien ──────────────────────────────────────────
create or replace function public.join_room(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); r study_rooms%rowtype; v_n int;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  select * into r from study_rooms where code = upper(trim(p_code));
  if not found then return jsonb_build_object('error', 'introuvable'); end if;
  if not exists (select 1 from room_members where room_id = r.id and user_id = v_user) then
    select count(*) into v_n from room_members where room_id = r.id;
    if v_n >= 30 then return jsonb_build_object('error', 'complete'); end if;
    insert into room_members (room_id, user_id) values (r.id, v_user);
  end if;
  return jsonb_build_object('id', r.id, 'code', r.code);
end $$;

create or replace function public.leave_room(p_room uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from room_members where room_id = p_room and user_id = auth.uid();
  -- une salle vide disparaît
  delete from study_rooms where id = p_room and not exists (select 1 from room_members where room_id = p_room);
end $$;

-- ─── Aperçu public du lien (nom de la salle et de l'hôte, rien d'autre) ──────
create or replace function public.room_preview(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', r.name,
    'host', coalesce(p.display_name, p.name, split_part(p.full_name,' ',1), 'Un ami'),
    'members', (select count(*) from room_members m where m.room_id = r.id))
  from study_rooms r left join profiles p on p.id = r.host_id
  where r.code = upper(trim(p_code))
$$;

-- ─── Membres de la salle (prénom, avatar, niveau) ────────────────────────────
create or replace function public.room_people(p_room uuid)
returns table (user_id uuid, name text, avatar_url text, level int, streak int, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, coalesce(p.display_name, p.name, split_part(p.full_name,' ',1), 'Élève'), p.avatar_url,
         coalesce(p.level,1), coalesce(p.streak,0), m.joined_at
  from room_members m left join profiles p on p.id = m.user_id
  where m.room_id = p_room and is_room_member(p_room)
  order by m.joined_at
$$;

-- ─── Commandes du timer partagé ──────────────────────────────────────────────
-- start · pause · reset · duration (p_minutes) · advance (fin de phase, idempotent)
create or replace function public.room_control(p_room uuid, p_action text, p_minutes int default null, p_expected timestamptz default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r study_rooms%rowtype; v_break int;
begin
  if not is_room_member(p_room) then raise exception 'pas membre'; end if;
  select * into r from study_rooms where id = p_room for update;

  if p_action = 'start' then
    if r.status = 'paused' then
      update study_rooms set status = 'running', ends_at = now() + make_interval(secs => coalesce(r.remaining_sec, r.focus_min*60)), remaining_sec = null where id = p_room;
    elsif r.status = 'idle' then
      update study_rooms set status = 'running', phase = 'focus', ends_at = now() + make_interval(mins => r.focus_min), remaining_sec = null where id = p_room;
    end if;
  elsif p_action = 'pause' and r.status = 'running' then
    update study_rooms set status = 'paused', remaining_sec = greatest(1, ceil(extract(epoch from (r.ends_at - now())))::int), ends_at = null where id = p_room;
  elsif p_action = 'reset' then
    update study_rooms set status = 'idle', phase = 'focus', ends_at = null, remaining_sec = null where id = p_room;
  elsif p_action = 'duration' and r.status = 'idle' and p_minutes between 5 and 120 then
    update study_rooms set focus_min = p_minutes where id = p_room;
  elsif p_action = 'advance' and r.status = 'running' and r.ends_at <= now() + interval '2 seconds'
        and (p_expected is null or abs(extract(epoch from (r.ends_at - p_expected))) < 1) then
    if r.phase = 'focus' then
      v_break := case when (r.cycle + 1) % 4 = 0 then 15 else 5 end;
      update study_rooms set phase = 'break', cycle = r.cycle + 1,
        ends_at = greatest(r.ends_at, now() - interval '1 minute') + make_interval(mins => v_break) where id = p_room;
    else
      update study_rooms set status = 'idle', phase = 'focus', ends_at = null where id = p_room;
    end if;
  end if;

  update study_rooms set updated_at = now() where id = p_room;
  select * into r from study_rooms where id = p_room;
  return to_jsonb(r);
end $$;

revoke all on function public.create_room(text,int), public.join_room(text), public.leave_room(uuid),
  public.room_people(uuid), public.room_control(uuid,text,int,timestamptz) from public, anon;
grant execute on function public.create_room(text,int), public.join_room(text), public.leave_room(uuid),
  public.room_people(uuid), public.room_control(uuid,text,int,timestamptz) to authenticated;
revoke all on function public.room_preview(text) from public;
grant execute on function public.room_preview(text) to anon, authenticated;
