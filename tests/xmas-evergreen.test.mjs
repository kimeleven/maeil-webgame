// t_78e30cf7: christmas 6언어 하단 상시 30초 CTA. from 은 기존 SEO_FROMS 만.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEO_FROMS } from '../lib/events.js';

const MAP = { ko: 'seo-ko-home', en: 'seo-en-home', ja: 'seo-ja-home', 'zh-hans': 'seo-zh-home', es: 'seo-es-home', 'pt-br': 'seo-pt-home' };

test('christmas 6언어 상시 CTA 1개, allowlist from', () => {
  for (const [l, from] of Object.entries(MAP)) {
    assert.ok(SEO_FROMS.includes(from), from);
    const h = readFileSync(new URL(`../public/${l}/christmas/index.html`, import.meta.url), 'utf8');
    assert.equal(h.split('data-xmas-evergreen').length - 1, 1, l);
    assert.ok(h.includes(`href="/${l}/play/gate-rush/?from=${from}" data-xmas-evergreen>`), l);
  }
});

test('newyear 페이지는 건드리지 않음', () => {
  for (const l of Object.keys(MAP)) {
    let h = '';
    try { h = readFileSync(new URL(`../public/${l}/newyear/index.html`, import.meta.url), 'utf8'); } catch { continue; }
    assert.ok(!h.includes('data-xmas-evergreen'), l);
  }
});
