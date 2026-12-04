-- Suppression complète du compte par l'élève lui-même (RGPD).
-- Supprimer l'utilisateur efface en cascade toutes ses données (profil, sessions, tâches, jardin, etc.).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'non connecté'; end if;
  delete from auth.users where id = v_user;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
