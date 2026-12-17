// t_cfce8a4a: /zh-hans/ seoCard(from=seo-zh-home) 모바일 첫 화면·가로 넘침·클릭→landing.by +1 확인.
// Usage: STATS_TOKEN=... node qa/zh-home-card-check.mjs http://localhost:PORT
import { chromium } from 'playwright';
const base = process.argv[2] || 'http://localhost:3000';
const tok = process.env.STATS_TOKEN || 'devtok';
const stats = async () => (await (await fetch(base + '/api/stats', { headers: { 'x-stats-token': tok } })).json());
const by = (s) => s.funnel?.landing?.by?.['seo-zh-home'] || {};
const before = by(await stats());
const browser = await chromium.launch();
let ok = true;
for (const w of [412, 390]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 780 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  // gev.js 봇 필터(webdriver·headless UA) 통과용: events-e2e.mjs 와 같은 방식
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  const p = await ctx.newPage();
  const res = await p.goto(base + '/zh-hans/', { waitUntil: 'networkidle' });
  const m = await p.evaluate(() => {
    const a = document.querySelectorAll('[data-seo-cta]');
    const r = a[0]?.getBoundingClientRect();
    return { n: a.length, top: r && Math.round(r.top), href: a[0]?.getAttribute('href'), sw: document.documentElement.scrollWidth, vw: innerWidth,
      dup: [...document.querySelectorAll('.hero a.btn')].filter((x) => x.textContent.includes('Play one 30-second round')).length };
  });
  const pass = res.status() === 200 && m.n === 1 && m.dup === 1 && m.top <= 300 && m.sw <= m.vw;
  ok &&= pass;
  console.log(`${w}px status=${res.status()} cards=${m.n} heroBtn=${m.dup} top=${m.top} scrollWidth=${m.sw}/${m.vw} href=${m.href} ${pass ? 'PASS' : 'FAIL'}`);
  if (w === 412) {
    await Promise.all([p.waitForURL(/gate-rush/), p.click('[data-seo-cta]')]);
    console.log('clicked →', new URL(p.url()).pathname + new URL(p.url()).search);
    await p.waitForTimeout(1500);
    // 게임 시작(첫 입력) → play_start
    await p.locator('.stack .btn').first().tap(); await p.waitForTimeout(1000);
    await p.evaluate(() => window.gev.flush(true)); await p.waitForTimeout(800);
  }
  if (w !== 412) { await p.evaluate(() => window.gev && window.gev.flush(true)); await p.waitForTimeout(800); }
  await ctx.close();
}
await browser.close();
await new Promise((r) => setTimeout(r, 1000));
const after = by(await stats());
const d = (k) => (after[k] || 0) - (before[k] || 0);
console.log(`landing.by['seo-zh-home'] Δ landingView=${d('landingView')} ctaClick=${d('ctaClick')} playStart=${d('playStart')}`);
if (!ok || d('landingView') < 1 || d('ctaClick') !== 1 || d('playStart') !== 1) { console.log('RESULT FAIL'); process.exit(1); }
console.log('RESULT PASS');
