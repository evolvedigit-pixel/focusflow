-- ════════════════════════════════════════════════════════════════════════════
-- Mon jardin (version boutique) : chaque session de focus rapporte des pièces,
-- l'élève achète des éléments japonais et les place où il veut sur une carte 10 × 10.
-- Les pièces gagnées sont recalculées depuis les sessions (rien à tricher côté navigateur) ;
-- les pièces dépensées sont comptées dans town_wallet.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.town_catalog (
  id text primary key,
  cat text not null check (cat in ('sol','nature','zen','ville')),
  price int not null check (price >= 0),
  w int not null default 1, d int not null default 1,
  sort int not null default 0
);
alter table public.town_catalog enable row level security;
drop policy if exists town_catalog_read on public.town_catalog;
create policy town_catalog_read on public.town_catalog for select using (true);

insert into public.town_catalog (id, cat, price, w, d, sort) values
  ('herbe', 'sol', 2, 1, 1, 0),
  ('fleurs', 'sol', 5, 1, 1, 1),
  ('mousse', 'sol', 4, 1, 1, 2),
  ('sable', 'sol', 6, 1, 1, 3),
  ('chemin', 'sol', 6, 1, 1, 4),
  ('paves', 'sol', 8, 1, 1, 5),
  ('eau', 'sol', 10, 1, 1, 6),
  ('koi', 'sol', 25, 1, 1, 7),
  ('rocher', 'nature', 15, 1, 1, 8),
  ('azalee', 'nature', 20, 1, 1, 9),
  ('bambou', 'nature', 30, 1, 1, 10),
  ('bonsai', 'nature', 40, 1, 1, 11),
  ('pin', 'nature', 50, 1, 1, 12),
  ('erable', 'nature', 70, 1, 1, 13),
  ('cerisier', 'nature', 90, 1, 1, 14),
  ('grand-cerisier', 'nature', 260, 2, 2, 15),
  ('banc', 'zen', 25, 1, 1, 16),
  ('tsukubai', 'zen', 35, 1, 1, 17),
  ('lanterne', 'zen', 45, 1, 1, 18),
  ('jizo', 'zen', 55, 1, 1, 19),
  ('lampions', 'zen', 65, 1, 1, 20),
  ('pont', 'zen', 120, 1, 1, 21),
  ('torii', 'zen', 220, 1, 1, 22),
  ('pavillon', 'zen', 480, 2, 2, 23),
  ('puits', 'ville', 70, 1, 1, 24),
  ('maison', 'ville', 180, 1, 1, 25),
  ('echoppe', 'ville', 240, 1, 1, 26),
  ('onsen', 'ville', 600, 2, 2, 27),
  ('temple', 'ville', 900, 2, 2, 28),
  ('pagode', 'ville', 1400, 2, 2, 29),
  ('chateau', 'ville', 2500, 2, 2, 30)
on conflict (id) do update set cat = excluded.cat, price = excluded.price, w = excluded.w, d = excluded.d, sort = excluded.sort;

create table if not exists public.town_objects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item text not null references public.town_catalog(id),
  x int, y int,                       -- null = rangé dans l'inventaire
  flip boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists town_objects_user on public.town_objects(user_id);

create table if not exists public.town_ground (
  user_id uuid not null references auth.users(id) on delete cascade,
  x int not null, y int not null,
  kind text not null references public.town_catalog(id),
  primary key (user_id, x, y)
);

create table if not exists public.town_wallet (
  user_id uuid primary key references auth.users(id) on delete cascade,
  spent int not null default 0
);

-- Tout passe par les fonctions ci-dessous : pas d'accès direct aux tables
alter table public.town_objects enable row level security;
alter table public.town_ground enable row level security;
alter table public.town_wallet enable row level security;
revoke all on public.town_objects, public.town_ground, public.town_wallet from anon, authenticated;

-- Pièces d'une session : bonus pour les longues sessions, moitié si l'élève a quitté Kanzen
create or replace function public.ff_coins(p_minutes int, p_distracted boolean)
returns int language sql immutable as $$
  select round(p_minutes
    * case when p_minutes >= 90 then 2 when p_minutes >= 50 then 1.5 when p_minutes >= 25 then 1.2 else 1 end
    * case when coalesce(p_distracted, false) then 0.5 else 1 end)::int
$$;

create or replace function public.ff_town_earned(p_user uuid)
returns int language sql stable security definer set search_path = public as $$
  select 50 + coalesce(sum(ff_coins(duration, distracted)), 0)::int from focus_sessions where user_id = p_user
$$;
revoke all on function public.ff_town_earned(uuid) from public, anon, authenticated;

create or replace function public.ff_town_free(p_user uuid, p_x int, p_y int, p_w int, p_d int, p_except uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select p_x >= 0 and p_y >= 0 and p_x + p_w <= 10 and p_y + p_d <= 10 and not exists (
    select 1 from town_objects o join town_catalog c on c.id = o.item
    where o.user_id = p_user and o.x is not null and o.id is distinct from p_except
      and o.x < p_x + p_w and p_x < o.x + c.w and o.y < p_y + p_d and p_y < o.y + c.d)
$$;
revoke all on function public.ff_town_free(uuid, int, int, int, int, uuid) from public, anon, authenticated;

create or replace function public.town_balance()
returns int language sql stable security definer set search_path = public as $$
  select ff_town_earned(auth.uid()) - coalesce((select spent from town_wallet where user_id = auth.uid()), 0)
$$;
revoke all on function public.town_balance() from public, anon;
grant execute on function public.town_balance() to authenticated;

-- La carte d'un élève (la sienne, ou celle d'un autre s'il n'est pas masqué du classement)
create or replace function public.town(p_user uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_me uuid := auth.uid();
  v_id uuid := coalesce(p_user, auth.uid());
  v_name text; v_prefs jsonb; v_spent int;
begin
  if v_me is null then raise exception 'non connecté'; end if;
  select coalesce(nullif(display_name,''), nullif(name,''), nullif(full_name,''), 'Anonyme'), coalesce(prefs,'{}')
    into v_name, v_prefs from profiles where id = v_id;
  if not found then return null; end if;
  if v_id <> v_me and coalesce(v_prefs->>'leaderboard','') = 'masque' then return null; end if;
  select coalesce(spent, 0) into v_spent from town_wallet where user_id = v_id;
  return jsonb_build_object(
    'name', v_name,
    'is_me', v_id = v_me,
    'earned', ff_town_earned(v_id),
    'balance', case when v_id = v_me then ff_town_earned(v_id) - coalesce(v_spent, 0) end,
    'minutes', (select coalesce(sum(duration),0)::int from focus_sessions where user_id = v_id),
    'sessions', (select count(*) from focus_sessions where user_id = v_id),
    'objects', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'item', item, 'x', x, 'y', y, 'flip', flip) order by created_at)
                 from town_objects where user_id = v_id and (x is not null or v_id = v_me)), '[]'),
    'ground', coalesce((select jsonb_agg(jsonb_build_object('x', x, 'y', y, 'kind', kind)) from town_ground where user_id = v_id), '[]'));
end $$;
revoke all on function public.town(uuid) from public, anon;
grant execute on function public.town(uuid) to authenticated;

-- Acheter un élément et le poser (un sol remplace celui de la case)
create or replace function public.town_buy(p_item text, p_x int, p_y int, p_flip boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_c town_catalog; v_spent int; v_balance int; v_id uuid;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  select * into v_c from town_catalog where id = p_item;
  if not found then raise exception 'élément inconnu'; end if;
  insert into town_wallet (user_id) values (v_user) on conflict do nothing;
  select spent into v_spent from town_wallet where user_id = v_user for update;
  v_balance := ff_town_earned(v_user) - v_spent;
  if v_balance < v_c.price then raise exception 'pas assez de pièces'; end if;

  if v_c.cat = 'sol' then
    if p_x is null or p_y is null or p_x < 0 or p_y < 0 or p_x > 9 or p_y > 9 then raise exception 'case invalide'; end if;
    if coalesce((select kind from town_ground where user_id = v_user and x = p_x and y = p_y), 'herbe') = p_item then
      raise exception 'déjà posé';
    end if;
    insert into town_ground (user_id, x, y, kind) values (v_user, p_x, p_y, p_item)
      on conflict (user_id, x, y) do update set kind = excluded.kind;
  else
    if p_x is null or p_y is null or not ff_town_free(v_user, p_x, p_y, v_c.w, v_c.d, null) then
      raise exception 'place occupée';
    end if;
    if (select count(*) from town_objects where user_id = v_user) >= 300 then raise exception 'jardin plein'; end if;
    insert into town_objects (user_id, item, x, y, flip) values (v_user, p_item, p_x, p_y, coalesce(p_flip, false))
      returning id into v_id;
  end if;

  update town_wallet set spent = spent + v_c.price where user_id = v_user;
  return jsonb_build_object('balance', v_balance - v_c.price, 'id', v_id);
end $$;
revoke all on function public.town_buy(text, int, int, boolean) from public, anon;
grant execute on function public.town_buy(text, int, int, boolean) to authenticated;

-- Déplacer, retourner ou ranger (p_x null) un élément déjà acheté : gratuit
create or replace function public.town_move(p_id uuid, p_x int, p_y int, p_flip boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_o town_objects; v_c town_catalog;
begin
  if v_user is null then raise exception 'non connecté'; end if;
  select * into v_o from town_objects where id = p_id and user_id = v_user;
  if not found then raise exception 'élément introuvable'; end if;
  select * into v_c from town_catalog where id = v_o.item;
  if p_x is not null and not ff_town_free(v_user, p_x, coalesce(p_y, -1), v_c.w, v_c.d, p_id) then
    raise exception 'place occupée';
  end if;
  update town_objects set x = p_x, y = case when p_x is null then null else p_y end, flip = coalesce(p_flip, false)
   where id = p_id;
end $$;
revoke all on function public.town_move(uuid, int, int, boolean) from public, anon;
grant execute on function public.town_move(uuid, int, int, boolean) to authenticated;
