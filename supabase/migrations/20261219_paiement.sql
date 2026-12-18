-- ════════════════════════════════════════════════════════════════════════════
-- Essai de 7 jours puis accès à vie pour 5 € (paiement unique Stripe).
--   profiles.trial_ends_at : fin de l'essai (7 jours après l'inscription ;
--                            7 jours à partir d'aujourd'hui pour les comptes existants)
--   profiles.paid_at       : date du paiement, écrite uniquement par le serveur
--   payments               : trace de chaque paiement Stripe
-- L'élève ne peut modifier aucune de ces colonnes (pas de « grant update »).
-- ════════════════════════════════════════════════════════════════════════════

alter table public.profiles add column if not exists trial_ends_at timestamptz not null default (now() + interval '7 days');
alter table public.profiles add column if not exists paid_at timestamptz;

create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references auth.users on delete set null,
  stripe_session_id text not null unique,
  amount_cents      int not null,
  currency          text not null,
  created_at        timestamptz not null default now()
);
create index if not exists payments_user on public.payments (user_id);
alter table public.payments enable row level security;
drop policy if exists payments_read_own on public.payments;
create policy payments_read_own on public.payments for select using (auth.uid() = user_id);
revoke all on public.payments from anon;
revoke insert, update, delete, truncate on public.payments from authenticated;

-- Enregistre un paiement (appelée seulement par les fonctions serveur, avec la clé de service)
create or replace function public.kz_mark_paid(p_user uuid, p_session text, p_amount int, p_currency text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.payments (user_id, stripe_session_id, amount_cents, currency)
  values (p_user, p_session, p_amount, p_currency)
  on conflict (stripe_session_id) do nothing;
  update public.profiles set paid_at = coalesce(paid_at, now()) where id = p_user;
end $$;
revoke all on function public.kz_mark_paid(uuid, text, int, text) from public, anon, authenticated;
grant execute on function public.kz_mark_paid(uuid, text, int, text) to service_role;
