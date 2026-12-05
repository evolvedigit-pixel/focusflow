# Vidéo promo Kanzen

- `kanzen-promo.mp4` : la vidéo (32 s, 1080×1920, son « forêt » + carillon).
- `kanzen-promo-tiktok.mp4` : version TikTok (30 s, effets, sous-titres, musique et bruitages synthétisés).
- `scene-tiktok.tsx`, `music.py`, `script-voix.md` : sa scène, sa bande-son et le texte de la voix off.
- `scene.tsx` : la scène animée de la première version. Pour régénérer : la copier dans `app/promo-video/page.tsx`,
  lancer `npx next dev -p 3123`, puis `node promo/render.js <dossier-images>` et assembler avec ffmpeg
  (`ffmpeg -framerate 30 -i <dossier>/f%04d.jpg -c:v libx264 -crf 18 -pix_fmt yuv420p out.mp4`).

Ce dossier n'est pas utilisé par le site : rien ici n'est mis en ligne.
