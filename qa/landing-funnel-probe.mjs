// t_625fc900 (20261216-09 개선2): seo-* 랜딩 8곳 계측 점검. 각 랜딩을 qa=0으로 1회 열어
// landing_view POST 응답·카드 href의 from 값을 확인한다. 테스트 트래픽 8회(landing_view 8, 코드 변경 없음).
// Usage: [STATS_TOKEN=...] node qa/landing-funnel-probe.mjs https://www.playtoday.cloud
import { chromium } from 'playwright';
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const tok = process.env.STATS_TOKEN;
const PAGES = [['seo-ja-home', '/ja/'], ['seo-ja-chem', '/ja/friends/chemistry/'], ['seo-ko-words', '/ko/' + encodeURI('단어묶음') + '/' + encodeURI('오늘') + '/'], ['seo-en-break', '/en/play/quick-break/'], ['seo-zh-break', '/zh-hans/play/quick-break/'], ['seo-ja-break', '/ja/play/quick-break/'], ['seo-ja-webgame', '/ja/webgame/'], ['seo-ko-webgame', '/ko/webgame/'], ['seo-ko-break', '/ko/play/quick-break/'], ['seo-ko-home', '/ko/'], ['seo-es-home', '/es/'], ['seo-en-home', '/en/'], ['seo-zh-home', '/zh-hans/'], ['seo-pt-home', '/pt-br/']];
const stats = async () => tok ? (await (await fetch(base + '/api/stats', { headers: { 'x-stats-token': tok } })).json()).funnel?.landing?.by || {} : null;
const before = await stats();
const browser = await chromium.launch();
let bad = 0;
for (const [from, path] of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 780 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  const p = await ctx.newPage();
  const posts = [];
  p.on('request', (q) => { if (q.method() === 'POST' && /\/api\/events/.test(q.url())) posts.push({ s: 0, body: (q.postDataBuffer() || Buffer.from(q.postData() || '')).toString(), q }); });
  const res = await p.goto(base + path + '?qa=0', { waitUntil: 'networkidle' });
  await p.evaluate(() => window.gev && window.gev.flush(true)); await p.waitForTimeout(1200);
  for (const x of posts) { const r = await x.q.response().catch(() => null); x.s = r ? r.status() : 0; }
  const href = await p.evaluate(() => document.querySelector('[data-seo-cta]')?.getAttribute('href') || '');
  const hrefFrom = (href.match(/[?&]from=([a-z-]+)/) || [])[1];
  // sendBeacon(Blob) 본문은 playwright에서 읽히지 않아 /api/events POST 응답코드만 본다. from별 집계는 아래 stats 전후 비교(STATS_TOKEN)로 확인.
  const lv = posts;
  const ok = res.status() === 200 && lv.length >= 1 && lv.every((x) => x.s >= 200 && x.s < 300) && hrefFrom === from;
  if (!ok) bad++;
  console.log(`${from.padEnd(13)} page=${res.status()} landing_view_POST=${lv.map((x) => x.s).join(',') || 'none'} hrefFrom=${hrefFrom} ${ok ? 'PASS' : 'FAIL'}`);
  await ctx.close();
}
await browser.close();
if (tok) { await new Promise((r) => setTimeout(r, 1500)); const after = await stats(); for (const [from] of PAGES) console.log(`  stats ${from} landingView ${(before[from]?.landingView || 0)} -> ${(after[from]?.landingView || 0)}`); }
console.log(bad ? `RESULT FAIL (${bad})` : 'RESULT PASS'); process.exit(bad ? 1 : 0);
