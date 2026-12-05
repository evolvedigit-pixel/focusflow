const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await pg.goto('http://localhost:3123/promo-video', { waitUntil: 'networkidle' });
  await pg.waitForFunction(() => window.__ready);
  await pg.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  await pg.evaluate(() => document.fonts.ready);
  const FPS = 30, N = 32 * FPS;
  for (let i = 0; i < N; i++) {
    await pg.evaluate(x => window.__setT(x), i / FPS);
    await pg.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
  }
  await b.close();
})();
