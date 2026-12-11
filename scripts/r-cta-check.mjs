// 1211-21: /{lang}/r/<id> 모바일(390x844) 첫 화면 CTA 위치 + share_cta_click POST 실측 (로컬 dev, 운영 데이터 오염 없음)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const port = 4000 + Math.floor(Math.random() * 3000);
const srv = spawn('node', ['scripts/dev.mjs', String(port)], { stdio: 'ignore', env: { ...process.env, STATS_TOKEN: 'localtest' } });
const base = `http://localhost:${port}`;
for (let i = 0; i < 60; i++) { try { if ((await fetch(base + '/ko/')).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const out = process.argv[2] || 'reboot-evidence/1211-21'; mkdirSync(out, { recursive: true });
const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br']; let bad = 0;
const br = await chromium.launch();
try {
  for (const lang of LANGS) for (const kind of ['quiz', 'rush']) {
    const payload = kind === 'quiz' ? { code: 'SPH' } : { stage: 4, score: 1234, seed: 'abc123', assist: false };
    const id = (await (await fetch(base + '/api/share', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.${LANGS.indexOf(lang)}.${kind === 'quiz' ? 1 : 2}` }, body: JSON.stringify({ kind, lang, payload }) })).json()).id;
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const pg = await ctx.newPage(); const posts = [], codes = [];
    pg.on('response', (rs) => { if (/\/api\/events/.test(rs.url()) && rs.request().method() === 'POST') codes.push(rs.status()); });
    pg.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/events/.test(rq.url())) posts.push(rq.postData()); });
    await pg.goto(`${base}/${lang}/r/${id}`); await pg.waitForSelector('[data-try-too],[data-rush-cta]');
    const sel = kind === 'quiz' ? '[data-try-too]' : '[data-rush-cta]';
    const b = await pg.locator(sel).boundingBox(); const inView = b.y + b.height <= 844;
    await pg.screenshot({ path: `${out}/r-${lang}-${kind}.png` });
    await pg.locator(sel).evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
    await pg.locator(sel).click(); await pg.waitForTimeout(4000);
    const sent = posts.some((p) => /share_cta_click/.test(p || '')) && codes.includes(200 ) || (posts.some((p) => /share_cta_click/.test(p || '')) && codes.some((c) => c >= 200 && c < 300));
    if (!inView || !sent) bad++;
    console.log(`${lang} ${kind} y=${Math.round(b.y)} bottom=${Math.round(b.y + b.height)} inView=${inView} cta_post=${sent} status=${codes.join(',')}`);
    await ctx.close();
  }
  const st = await (await fetch(base + '/api/stats', { headers: { 'x-stats-token': 'localtest' } })).json();
  const js = JSON.stringify(st); const m = js.match(/"shareCtaClick":(\d+)/g);
  console.log('readback shareCtaClick', m); if (!m || !m.every((x) => Number(x.split(':')[1]) >= 6)) bad++;
} finally { await br.close(); srv.kill(); }
console.log(bad ? `FAIL ${bad}` : 'ALL PASS'); process.exit(bad ? 1 : 0);
