-- ════════════════════════════════════════════════════════════════════════════
-- À APPLIQUER UNIQUEMENT APRÈS LE MERGE de la branche « options ».
-- Le classement passe désormais par la fonction leaderboard(), qui ne renvoie que
-- le prénom, la photo (si l'élève l'accepte) et les scores. On ferme donc la
-- lecture publique de la table profiles (qui exposait aussi l'email et les réglages).
-- ════════════════════════════════════════════════════════════════════════════
drop policy if exists profiles_select_for_leaderboard on public.profiles;
