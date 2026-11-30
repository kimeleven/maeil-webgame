// 1130-09: weeks/days 단복수(w==1, d==1) + 홈 christmas 링크 서버 렌더(12/1~12/25, 빌드 시각 기준)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fmtWeeks, xmasLinkHidden, build } from '../scripts/build-i18n.mjs';
const L = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const CX = JSON.parse(readFileSync(new URL('../i18n/christmas.json', import.meta.url), 'utf8'));
test('weeks 단복수: w,d ∈ {1,2} 조합에 "1 weeks"·"1 days" 없음, 6언어 키 동일', () => {
  const keys = (o) => Object.keys(o).sort().join();
  for (const l of L) {
    assert.equal(keys(CX[l].near), keys(CX.ko.near), l);
    for (const [w, d] of [[1, 1], [1, 2], [2, 1], [2, 2], [3, 0]]) {
      const r = fmtWeeks(CX[l].near, w * 7 + d);
      assert.ok(r.includes(String(w)) && !r.includes('{'), `${l} ${r}`);
      if (w === 1 || d === 1) assert.doesNotMatch(r, /\b1 (weeks|semanas|days|días|dias)\b/, `${l} ${r}`);
    }
  }
  assert.equal(fmtWeeks(CX.en.near, 8), 'Until Christmas: 1 week 1 day');
  assert.equal(fmtWeeks(CX.es.near, 15), 'Hasta Navidad: 2 semanas y 1 día');
  assert.equal(fmtWeeks(CX['pt-br'].near, 9), 'Até o Natal: 1 semana e 2 dias');
});
test('홈 christmas 링크: 12/1 00:00 KST~12/25 말 서버 렌더, 이전·이후 hidden', () => {
  const t = (s) => Date.parse(s);
  assert.equal(xmasLinkHidden(t('2026-11-30T23:59:59+09:00')), ' hidden');
  assert.equal(xmasLinkHidden(t('2026-12-01T00:00:00+09:00')), '');
  assert.equal(xmasLinkHidden(t('2026-12-25T23:59:59+09:00')), '');
  assert.equal(xmasLinkHidden(t('2026-12-26T00:00:00+09:00')), ' hidden');
});
test('빌드 모킹(12/5)·실제: 6언어 홈 HTML에 href 일치, 모킹 시 hidden 없음', () => {
  const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
  process.env.BUILD_NOW = String(Date.parse('2026-12-05T12:00:00+09:00')); build();
  for (const l of L) assert.match(read(`${l}/index.html`), new RegExp(`<p data-from="\\d+" data-until="\\d+"><a href="/${l}/christmas/" data-xmas-link>`));
  process.env.BUILD_NOW = String(Date.parse('2026-11-30T12:00:00+09:00')); build();
  for (const l of L) assert.match(read(`${l}/index.html`), new RegExp(`hidden><a href="/${l}/christmas/" data-xmas-link>`));
  delete process.env.BUILD_NOW; build();
});
test('1130-21 winter-break 하단 christmas 링크: 6언어 1개, 모킹 12/5 hidden 없음·11/30 hidden', () => {
  const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
  process.env.BUILD_NOW = String(Date.parse('2026-12-05T12:00:00+09:00')); build();
  for (const l of L) {
    const h = read(`${l}/play/winter-break/index.html`);
    assert.equal(h.split('data-xmas-link').length - 1, 1, l);
    assert.match(h, new RegExp(`<p data-from="\\d+" data-until="\\d+"><a href="/${l}/christmas/" data-xmas-link>`));
  }
  process.env.BUILD_NOW = String(Date.parse('2026-11-30T12:00:00+09:00')); build();
  for (const l of L) assert.match(read(`${l}/play/winter-break/index.html`), new RegExp(`hidden><a href="/${l}/christmas/" data-xmas-link>`));
  delete process.env.BUILD_NOW; build();
});
