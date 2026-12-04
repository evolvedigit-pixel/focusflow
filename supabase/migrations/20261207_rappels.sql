-- ════════════════════════════════════════════════════════════════════════════
-- Rappel quotidien : clés dans le coffre-fort Supabase + tâche planifiée horaire
-- qui appelle la fonction « rappels ». Aucune clé n'est écrite dans le code.
-- ════════════════════════════════════════════════════════════════════════════
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Secret partagé entre la tâche planifiée et la fonction (créé une seule fois, jamais affiché)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'reminder_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'reminder_secret');
  end if;
end $$;

-- Lecture des clés : réservée à la fonction « rappels » (service_role)
create or replace function public.ff_push_config() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets where name in ('vapid_public', 'vapid_private', 'reminder_secret')
$$;
revoke all on function public.ff_push_config() from public, anon, authenticated;
grant execute on function public.ff_push_config() to service_role;

-- Enregistrement des clés de notification, une seule fois
create or replace function public.ff_push_store_keys(p_public text, p_private text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from vault.secrets where name = 'vapid_public') then return; end if;
  perform vault.create_secret(p_public, 'vapid_public');
  perform vault.create_secret(p_private, 'vapid_private');
end $$;
revoke all on function public.ff_push_store_keys(text, text) from public, anon, authenticated;
grant execute on function public.ff_push_store_keys(text, text) to service_role;

-- Clé publique pour abonner le navigateur
create or replace function public.push_public_key() returns text
language sql stable security definer set search_path = public as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'vapid_public'
$$;
revoke all on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

-- Toutes les heures pile
select cron.unschedule('kanzen-rappels') where exists (select 1 from cron.job where jobname = 'kanzen-rappels');
select cron.schedule('kanzen-rappels', '0 * * * *', $cron$
  select net.http_post(
    url := 'https://sjkebxvlagcetojzhrzg.supabase.co/functions/v1/rappels',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-kanzen-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminder_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000)
$cron$);
