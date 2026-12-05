# Vidéo promo Kanzen

- `kanzen-promo.mp4` : la vidéo (32 s, 1080×1920, son « forêt » + carillon).
- `scene.tsx` : la scène animée. Pour régénérer : la copier dans `app/promo-video/page.tsx`,
  lancer `npx next dev -p 3123`, puis `node promo/render.js <dossier-images>` et assembler avec ffmpeg
  (`ffmpeg -framerate 30 -i <dossier>/f%04d.jpg -c:v libx264 -crf 18 -pix_fmt yuv420p out.mp4`).

Ce dossier n'est pas utilisé par le site : rien ici n'est mis en ligne.
