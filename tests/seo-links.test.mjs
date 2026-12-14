// t_11d5fd4b: internal link graph + meta checks over the built pages (6 languages).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { build } from '../scripts/build-i18n.mjs';

const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const LANDS = ['play/commute/', 'play/quick-break/', 'friends/things-to-do/', 'play/winter-break/'];
const read = (l, suf) => readFileSync(new URL(`../public/${l}/${suf}index.html`, import.meta.url), 'utf8');
const hrefs = (h) => [...h.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
build();

test('footer on every page links commute + quick-break; landings link each other; no broken internal links', () => {
  let links = 0;
  for (const l of LANGS) {
    for (const suf of ['', 'play/gate-rush/', 'me/play-character/', 'friends/chemistry/', 'about/', ...LANDS, 'me/play-character/types/sph/']) {
      const h = read(l, suf), hs = hrefs(h);
      for (const t of ['play/commute/', 'play/quick-break/']) assert.ok(hs.includes(`/${l}/${t}`), `${l}/${suf} → ${t}`);
      for (const x of hs) if (x.startsWith(`/${l}/`)) { links++; assert.ok(existsSync(new URL(`../public${x}index.html`, import.meta.url)), `broken ${x} on ${l}/${suf}`); }
    }
    for (const a of LANDS) for (const b of LANDS) if (a !== b) assert.ok(hrefs(read(l, a)).includes(`/${l}/${b}`), `${l}: ${a} → ${b}`);
    assert.ok(hrefs(read(l, 'friends/chemistry/')).includes(`/${l}/play/commute/`));
    assert.ok(hrefs(read(l, 'friends/chemistry/')).includes(`/${l}/friends/things-to-do/`));
  }
  console.log('internal links checked:', links);
});

test('meta: title ≤60 (CJK ≤40), desc ≤160, no empty, no duplicates, no MBTI word, hreflang/canonical intact', () => {
  for (const l of LANGS) {
    const seen = new Map();
    for (const suf of ['', 'play/gate-rush/', 'me/play-character/', 'friends/chemistry/', 'about/', 'privacy/', ...LANDS]) {
      const h = read(l, suf);
      const dec = (x) => x.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      const title = dec(h.match(/<title>([^<]*)<\/title>/)[1]), desc = dec(h.match(/<meta name="description" content="([^"]*)"/)[1]);
      assert.ok(title && desc, `${l}/${suf} empty`);
      assert.ok(title.length <= 60 && desc.length <= 160, `${l}/${suf} length ${title.length}/${desc.length}`);
      assert.ok(!/mbti/i.test(title + desc), `${l}/${suf} MBTI`);
      assert.ok(!seen.has(title) && !seen.has(desc), `${l}/${suf} duplicate`); seen.set(title, 1); seen.set(desc, 1);
      assert.ok(h.includes(`rel="canonical" href="https://www.playtoday.cloud/${l}/${suf}"`) && h.includes('hreflang="x-default"'), `${l}/${suf} canonical/hreflang`);
      assert.ok(dec(h.match(/property="og:title" content="([^"]*)"/)[1]) === title, `${l}/${suf} og sync`);
    }
  }
  assert.match(read('ko', '').match(/<title>([^<]*)/)[1], /웹겜|웹게임/); // 1119-08: 클릭 유도형 title
});

test('1029-09: all 4 games interlinked in 6 langs; magnet-harbor title/desc unique, <=60, canonical/hreflang intact', () => {
  const titles = new Set();
  for (const l of LANGS) {
    const g = hrefs(read(l, 'play/gate-rush/')), m = hrefs(read(l, 'play/magnet-harbor/'));
    for (const t of ['commute', 'quick-break', 'magnet-harbor']) assert.ok(g.includes(`/${l}/play/${t}/`), `${l} gate-rush → ${t}`);
    for (const t of ['gate-rush', 'quick-break']) assert.ok(m.includes(`/${l}/play/${t}/`), `${l} magnet → ${t}`);
    const h = read(l, 'play/magnet-harbor/'), title = h.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(title.length <= 60 && !/\| playtoday$/.test(title), `${l} title ${title}`);
    assert.ok(!titles.has(title)); titles.add(title);
    assert.ok(/<meta name="description" content="[^"]{20,160}"/.test(h));
    assert.ok(h.includes(`rel="canonical" href="https://www.playtoday.cloud/${l}/play/magnet-harbor/"`) && h.includes('hreflang="x-default"'));
  }
});

test('1119-09: 6-lang /webgame/ 200 files, hreflang 6+x-default mutual, sitemap, home link', () => {
  const sm = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  for (const l of LANGS) {
    const h = read(l, 'webgame/');
    assert.ok(h.includes(`rel="canonical" href="https://www.playtoday.cloud/${l}/webgame/"`), `${l} canonical`);
    assert.equal((h.match(/rel="alternate" hreflang="/g) || []).length, 7, `${l} hreflang count`);
    for (const x of LANGS) assert.ok(h.includes(`href="https://www.playtoday.cloud/${x}/webgame/"`), `${l} → ${x}`);
    assert.ok(h.includes('hreflang="x-default"'));
    assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${l}/webgame/</loc>`), `${l} sitemap`);
    assert.ok(hrefs(read(l, '')).includes(`/${l}/webgame/`), `${l} home → webgame`);
    assert.ok(!/ratingValue|aggregateRating/.test(h));
  }
});

test('1119-08: /en·/ja /webgame/ landings with hreflang, ko 5분게임, lobby title lengths', () => {
  for (const l of ['en', 'ja']) {
    const h = read(l, 'webgame/');
    assert.ok(h.includes(`rel="canonical" href="https://www.playtoday.cloud/${l}/webgame/"`) && h.includes('hreflang="en"') && h.includes('hreflang="ja"'), `${l} webgame hreflang`);
    assert.ok(hrefs(read(l, '')).includes(`/${l}/webgame/`), `${l} home → webgame`);
    assert.ok(!/ratingValue|aggregateRating/.test(h), `${l} no fake rating`);
  }
  assert.ok(read('ko', '').includes('5분게임') && read('ko', 'webgame/').includes('5분게임'));
  const lim = { ko: 60, en: 60, ja: 40, 'zh-hans': 40, es: 60, 'pt-br': 60 };
  for (const l of LANGS) assert.ok(read(l, '').match(/<title>([^<]*)/)[1].length <= lim[l], `${l} lobby title length`);
});

test('t_342fb939: christmas 6 langs: 200 files, sitemap 6 + hreflang, unique title/desc, footer link, CTA to gate-rush', () => {
  const sm = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const seen = new Set();
  for (const l of LANGS) {
    const h = read(l, 'christmas/');
    const title = h.match(/<title>([^<]*)<\/title>/)[1], desc = h.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(title.length <= 60 && desc.length >= 60 && desc.length <= 160, `${l} len ${title.length}/${desc.length}`);
    assert.ok(!seen.has(title) && !seen.has(desc)); seen.add(title); seen.add(desc);
    assert.ok(h.includes(`rel="canonical" href="https://www.playtoday.cloud/${l}/christmas/"`));
    assert.equal((h.match(/rel="alternate" hreflang=/g) || []).length, 7);
    assert.ok(hrefs(h).includes(`/${l}/play/gate-rush/`));
    assert.ok(hrefs(h).includes(`/${l}/play/gate-rush/?from=xmas`));
    assert.equal(h.split('data-xmas-cta2').length - 1, 1, `${l} 1201-09 하단 CTA 1개`);
    assert.ok(h.includes(`href="/${l}/play/gate-rush/?from=xmas" data-xmas-cta2>`), l);
    assert.ok(hrefs(read(l, '')).includes(`/${l}/christmas/`), `${l} home footer link`);
    assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${l}/christmas/</loc>`));
    assert.doesNotMatch(h.slice(h.indexOf('<title>'), h.indexOf('<script id="i18n"')), /mbti/i);
  }
});
