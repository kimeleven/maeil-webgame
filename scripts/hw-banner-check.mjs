// t_ad5b48b3: /ko/ 등 홈·gate-rush 맨 위 hw-banner(11월 문구) 노출 점검. usage: node scripts/hw-banner-check.mjs <base> [shot-dir]
import { chromium } from 'playwright';
const base = process.argv[2] || 'https://www.playtoday.cloud';
const shot = process.argv[3];
const b = await chromium.launch();
let bad = 0;
for (const w of [412, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 780 }, isMobile: true });
  for (const path of ['/ko/', '/ko/play/gate-rush/', '/en/', '/ja/', '/es/', '/pt-br/', '/zh-hans/']) {
    await p.goto(base + path, { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => {
      const bn = document.querySelector('.hw-banner'); const c = document.querySelector('[data-seo-cta]');
      return { banner: bn ? `${getComputedStyle(bn).display}/${bn.hidden ? 'hidden' : 'shown'}/${bn.offsetHeight}px` : 'none',
        visibleText: bn ? bn.offsetHeight > 0 : false, cta: c ? Math.round(c.getBoundingClientRect().top) : null,
        overflow: document.documentElement.scrollWidth - innerWidth };
    });
    if (r.visibleText || r.overflow > 0 || (path === '/ko/' && !(r.cta <= 300))) bad++;
    console.log(w, path, JSON.stringify(r));
    if (shot && path === '/ko/') await p.screenshot({ path: `${shot}/ko-${w}.png` });
  }
  await p.close();
}
await b.close();
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
