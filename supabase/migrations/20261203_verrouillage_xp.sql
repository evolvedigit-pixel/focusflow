-- ════════════════════════════════════════════════════════════════════════════
-- Verrouillage de l'XP — À APPLIQUER UNIQUEMENT APRÈS LE MERGE de la branche
-- « ameliorations-app » (sinon l'ancien site ne peut plus enregistrer de session).
--
-- Après ça, le navigateur ne peut plus modifier l'XP, le niveau, la série ni
-- les sessions : seules les fonctions serveur (complete_focus_session,
-- award_xp, claim_quest) le peuvent.
-- ════════════════════════════════════════════════════════════════════════════

-- Profils : l'utilisateur ne peut modifier que ses infos personnelles
revoke update on public.profiles from anon, authenticated;
grant update (name, display_name, full_name, bio, avatar_url, custom_title, onboarding_completed, updated_at)
  on public.profiles to authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- Sessions de focus : lecture et suppression seulement, la création passe par le serveur
revoke insert, update on public.focus_sessions from anon, authenticated;

-- Les anciennes fonctions XP, jamais appelées, sont supprimées
drop function if exists public.check_level_up() cascade;
drop function if exists public.update_profile_after_session() cascade;
