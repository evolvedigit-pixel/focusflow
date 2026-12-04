-- Un nouvel élève commence au niveau 1 : il lui faut 500 XP pour passer au niveau 2
-- (même règle que ff_xp_for_level). L'ancienne valeur par défaut affichait 1000.
alter table public.profiles alter column xp_to_next_level set default 500;
update public.profiles set xp_to_next_level = ff_xp_for_level(level) where xp_to_next_level is distinct from ff_xp_for_level(level);
