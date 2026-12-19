-- ════════════════════════════════════════════════════════════════════════════
-- Fiches prêtes à réviser (écrites par StudySeal, une fois pour toutes, sans IA)
--   fiches          : le catalogue (niveau, matière, titre, résumé) et, pour une fiche
--                     par matière, un aperçu court. Lisible par tout élève connecté.
--   fiches_contenu  : la fiche complète. Lisible seulement après le paiement
--                     (profiles.paid_at, que l'élève ne peut pas écrire).
-- Le texte des fiches n'est pas dans le dépôt : il est rangé directement en base.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.fiches (
  id       text primary key check (id ~ '^[a-z0-9-]{3,80}$'),
  niveau   text not null check (niveau in ('seconde', 'premiere', 'terminale')),
  matiere  text not null check (char_length(matiere) between 1 and 40),
  ordre    int  not null default 0,
  titre    text not null check (char_length(titre) between 1 and 80),
  resume   text not null check (char_length(resume) between 1 and 8000),  -- HTML rendu (formules KaTeX) ; le texte source est limité à 300 caractères à l'import
  apercu   jsonb,                                  -- seulement pour la fiche offerte de la matière
  sommaire jsonb not null default '{}'::jsonb,     -- ce que contient la fiche complète (nombre de points, méthode…)
  maj      timestamptz not null default now()
);
create index if not exists fiches_niveau_matiere on public.fiches (niveau, matiere, ordre);
alter table public.fiches enable row level security;
drop policy if exists fiches_lecture on public.fiches;
create policy fiches_lecture on public.fiches for select to authenticated using (true);

create table if not exists public.fiches_contenu (
  fiche_id text primary key references public.fiches on delete cascade,
  contenu  jsonb not null
);
alter table public.fiches_contenu enable row level security;
drop policy if exists fiches_contenu_payeurs on public.fiches_contenu;
create policy fiches_contenu_payeurs on public.fiches_contenu for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.paid_at is not null));

revoke all on public.fiches, public.fiches_contenu from anon;
revoke insert, update, delete, truncate on public.fiches, public.fiches_contenu from authenticated;
grant select on public.fiches, public.fiches_contenu to authenticated;
