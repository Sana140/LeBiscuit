const { chromium } = require('playwright');
const W = process.argv[2], OUT = process.argv[3];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 });
  await p.goto('file://' + W + '/logo.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await (await p.$('#full svg')).screenshot({ path: OUT + '/img/logo.png', omitBackground: true });
  await (await p.$('#mark svg')).screenshot({ path: OUT + '/img/mark.png', omitBackground: true });
  await (await p.$('#icon svg')).screenshot({ path: W + '/icon-raw.png', omitBackground: true });
  await b.close();
})();
