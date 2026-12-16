// t_625fc900 (20261216-09 개선3): 12/24~25 시즌 전환 모의 날짜 × 6언어 christmas. 읽기 전용.
// Usage: node qa/season-xmas-check.mjs http://localhost:PORT
import { chromium } from 'playwright';
const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');
const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const DATES = [['12/24 23:59', '2026-12-24T23:59:00+09:00'], ['12/25 00:00', '2026-12-25T00:00:00+09:00'], ['12/31 12:00', '2026-12-31T12:00:00+09:00'], ['1/1 00:00', '2027-01-01T00:00:00+09:00']];
const browser = await chromium.launch();
let bad = 0; const sig = {};
for (const l of LANGS) for (const [label, iso] of DATES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 } });
  const p = await ctx.newPage();
  await p.clock.install({ time: new Date(iso) });
  const res = await p.goto(`${base}/${l}/christmas/?qa=1`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  const m = await p.evaluate(() => {
    const vis = (e) => e.offsetParent !== null || getComputedStyle(e).display !== 'none';
    const hero = [...document.querySelectorAll('main p, main .hero *')].filter((e) => !e.hidden && vis(e) && e.children.length === 0).map((e) => e.textContent.trim()).filter(Boolean).slice(0, 4);
    const a = [...document.querySelectorAll('a[href*="gate-rush"]')].filter((e) => !e.closest('[hidden]'));
    return { hero, cta: a.map((e) => e.textContent.trim() + ' ' + e.getAttribute('href')).slice(0, 2), sw: document.documentElement.scrollWidth, vw: innerWidth };
  });
  const xmasFrom = m.cta.every((c) => /from=xmas/.test(c)) && m.cta.length > 0;
  const ok = res.status() === 200 && m.sw <= m.vw && xmasFrom;
  if (!ok) bad++;
  (sig[l] ||= {})[label] = m.hero.join(' | ') + ' || ' + m.cta.join(' ; ');
  console.log(`${l.padEnd(8)} ${label.padEnd(12)} ${res.status()} overflow=${m.sw > m.vw ? 'Y' : 'N'} fromXmas=${xmasFrom ? 'Y' : 'N'} ${ok ? 'PASS' : 'FAIL'}`);
  await ctx.close();
}
for (const l of LANGS) {
  const s = sig[l], k = DATES.map((d) => d[0]);
  console.log(`${l.padEnd(8)} 12/24→12/25 문안 변경=${s[k[0]] !== s[k[1]] ? 'Y' : 'N'} 12/25=12/31=${s[k[1]] === s[k[2]] ? 'Y' : 'N'} 12/31→1/1 변경=${s[k[2]] !== s[k[3]] ? 'Y' : 'N'}`);
}
await browser.close();
console.log(bad ? `RESULT FAIL (${bad})` : 'RESULT PASS'); process.exit(bad ? 1 : 0);
