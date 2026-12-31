// 1231-09: 신년 D-day·연 진행률 랜딩 (ko/en/ja) + ?from=ny
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yearProgress } from '../public/js/calc-core.js';
import { FROMS, CALC_SHARE, validateBatch } from '../lib/events.js';

const page = (l) => readFileSync(`public/${l}/newyear/index.html`, 'utf8');

test('yearProgress: 12/31·1/1 KST 경계, 윤년 2028', () => {
  assert.deepEqual(yearProgress('2026-12-31'), { year: 2026, day: 365, total: 365, left: 1, pct: 100, leap: false });
  const a = yearProgress('2027-01-01'); assert.equal(a.day, 1); assert.equal(a.left, 365); assert.equal(a.pct, 0.3);
  const b = yearProgress('2028-12-31'); assert.equal(b.day, 366); assert.equal(b.total, 366); assert.equal(b.left, 1); assert.equal(b.leap, true);
  assert.equal(yearProgress('2028-03-01').day, 61); assert.equal(yearProgress('2027-03-01').day, 60);
  assert.equal(yearProgress('2026-07-02').pct, 50.1);
  assert.equal(yearProgress('bad'), null);
});

test('newyear 3 URL: canonical 자기참조, hreflang 3개 상호 일치, 6언어 중 3개만', () => {
  for (const l of ['ko', 'en', 'ja']) {
    const h = page(l);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/newyear/">`), l);
    const alts = [...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => m[1] + '=' + m[2]).sort();
    assert.deepEqual(alts, ['en=https://www.playtoday.cloud/en/newyear/', 'ja=https://www.playtoday.cloud/ja/newyear/', 'ko=https://www.playtoday.cloud/ko/newyear/', 'x-default=https://www.playtoday.cloud/en/newyear/'].sort(), l);
    assert.ok(h.includes('?from=ny'), l);
    assert.ok(h.includes('via:"newyear"') || h.includes('via:\\"newyear\\"') || /via:.?"newyear/.test(h), l);
  }
  for (const l of ['zh-hans', 'es', 'pt-br']) assert.throws(() => readFileSync(`public/${l}/newyear/index.html`), l);
  const sm = readFileSync('public/sitemap.xml', 'utf8');
  for (const l of ['ko', 'en', 'ja']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${l}/newyear/</loc>`));
  assert.ok(!sm.includes('/zh-hans/newyear/'));
});

test('newyear ko H1·공유·강제 해금/연락처 없음', () => {
  const h = page('ko');
  assert.ok(h.includes('올해 며칠 남았나? 새해 D-day·연 진행률'));
  assert.ok(h.includes('data-ny-share'));
  assert.ok(!/mailto:|tel:|ratingValue|aggregateRating/.test(h));
});

test('from=ny: rush play_start 허용, 기존 from 불변, 허용 밖 거절; share_click via=newyear', () => {
  assert.deepEqual(FROMS, ['c', 'direct', 'xmas', 'ny']);
  assert.ok(CALC_SHARE.includes('newyear') && CALC_SHARE.includes('xmas') && CALC_SHARE.includes('share') && CALC_SHARE.includes('copy'));
  const ev = (o) => ({ id: 'a'.repeat(16), name: 'play_start', g: 'rush', lang: 'ko', from: 'ny', ...o });
  const ok = (o) => validateBatch({ v: 1, events: [ev(o)] });
  assert.equal(ok({}).rows.length, 1);
  assert.equal(ok({ from: 'xmas' }).rows.length, 1);
  assert.ok(ok({ from: 'nyx' }).error);
  assert.equal(ok({ name: 'share_click', g: 'calc', k: 'dday', via: 'newyear', from: undefined }).rows.length, 1);
  assert.ok(ok({ name: 'calc_use', g: 'calc', k: 'dday', via: 'newyear', from: undefined }).error);
});
