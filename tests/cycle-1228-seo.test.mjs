// 1228-seo (t_c08bc826): christmas 메타 계절 문구 제거, 새해 랜딩·sitemap·내부 링크
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const rd = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
const meta = (h) => [h.match(/<title>([^<]*)<\/title>/)[1], h.match(/<meta name="description" content="([^"]*)"/)[1]];
test('es·ko christmas 메타에 9월 100일/90일 문구 없음', () => {
  for (const p of ['es', 'ko']) { const [t, d] = meta(rd(`${p}/christmas/index.html`)); assert.doesNotMatch(t + d, /9월|sep\)|100 días|100일/); assert.match(d, /30/); }
});
test('en/zh-hans/루트 메타에 클릭 문구', () => {
  assert.match(meta(rd('en/index.html')).join(' '), /30 seconds online/i);
  assert.match(meta(rd('zh-hans/index.html')).join(' '), /Play Today/);
  assert.match(meta(rd('index.html')).join(' '), /30 seconds online/i);
});
test('새해 랜딩 ko/en 존재·hreflang·CTA·D-표시', () => {
  const ko = rd('ko/newyear/index.html'), en = rd('en/new-year-countdown/index.html');
  assert.match(ko, /data-ny="ny"/); assert.match(ko, /data-seo-card="seo-ko-30sec"/);
  assert.match(en, /data-seo-card="seo-en-30sec"/);
  assert.match(ko, /hreflang="en" href="https:\/\/[^"]+\/en\/new-year-countdown\/"/);
  const sm = rd('sitemap.xml'); assert.match(sm, /\/ko\/newyear\//); assert.match(sm, /\/en\/new-year-countdown\//);
});
test('christmas ko/en에 새해 링크 1줄', () => {
  assert.equal(rd('ko/christmas/index.html').split('href="/ko/newyear/"').length - 1, 1);
  assert.equal(rd('en/christmas/index.html').split('href="/en/new-year-countdown/"').length - 1, 1);
});
