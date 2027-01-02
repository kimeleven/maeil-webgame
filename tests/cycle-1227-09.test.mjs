import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const PAGES = { ko: ['ko/play/30-second-game/', 'https://www.playtoday.cloud/ko/play/30-second-game/'], en: ['en/play/30-second-games/', 'https://www.playtoday.cloud/en/play/30-second-games/'] };

for (const [l, [p, self]] of Object.entries(PAGES)) {
  test(`${l} 30-second landing: meta, canonical, hreflang pair, 4 CTAs, length`, () => {
    const h = read(p + 'index.html');
    const title = h.match(/<title>(.*?)<\/title>/)[1], desc = h.match(/name="description" content="(.*?)"/)[1];
    assert.ok(title.length <= 60, 'title ' + title.length);
    assert.ok(desc.length <= 155, 'desc ' + desc.length);
    assert.ok(h.includes(`<link rel="canonical" href="${self}">`));
    assert.ok(h.includes('hreflang="ko" href="https://www.playtoday.cloud/ko/play/30-second-game/"'));
    assert.ok(h.includes('hreflang="en" href="https://www.playtoday.cloud/en/play/30-second-games/"'));
    assert.equal((h.match(/hreflang="/g) || []).length, 3);
    const from = `seo-${l}-30sec`;
    assert.equal((h.match(new RegExp(`/play/[a-z-]+/\\?from=${from}"`, 'g')) || []).length, 5); // 0102-09: 푸터 gate-rush 링크도 from 부여(+1)
    const main = h.split('<main')[1].split('</main>')[0].replace(/<script[\s\S]*?<\/script>/g, '');
    const text = main.replace(/<[^>]+>/g, ' ');
    if (l === 'ko') assert.ok((text.match(/[가-힣]/g) || []).length >= 500);
    else assert.ok((text.match(/[A-Za-z]+/g) || []).length >= 300);
    assert.ok((main.match(/<a [^>]*href="\/(ko|en)\/(webgame|play\/quick-break|me|friends)/g) || []).length >= 3);
  });
}

test('sitemap lists both new URLs', () => {
  const s = read('sitemap.xml');
  for (const [, [, self]] of Object.entries(PAGES)) assert.ok(s.includes(`<loc>${self}</loc>`));
});

test('from allowlist includes new landing sources', async () => {
  const { SEO_FROMS } = await import('../lib/events.js');
  assert.ok(SEO_FROMS.includes('seo-ko-30sec') && SEO_FROMS.includes('seo-en-30sec'));
  for (const f of ['public/js/landing.js', 'public/js/rush.js']) {
    const t = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(t.includes("'seo-ko-30sec'") && t.includes("'seo-en-30sec'"), f);
  }
});
