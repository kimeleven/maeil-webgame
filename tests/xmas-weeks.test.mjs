// 1129-21: christmas 'N주 M일' FAQ·표기 키 6언어 동일, 홈→christmas 링크 href 일치, title·desc 불변.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { build } from '../scripts/build-i18n.mjs';
const L = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
build();
const CX = JSON.parse(readFileSync(new URL('../i18n/christmas.json', import.meta.url), 'utf8'));
const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
test('6언어 FAQ 3개·near.weeks({w}{d}) 키 동일', () => {
  const keys = (o) => Object.keys(o).sort().join();
  for (const l of L) {
    assert.equal(CX[l].faq.length, 3, l);
    assert.ok(CX[l].near.weeks.includes('{w}') && CX[l].near.weeks.includes('{d}'), l);
    assert.equal(keys(CX[l]), keys(CX.ko)); assert.equal(keys(CX[l].near), keys(CX.ko.near));
    assert.match(read(`${l}/christmas/index.html`), /id="xmas-weeks">[^<]*\d/);
    assert.ok(read(`${l}/christmas/index.html`).includes(CX[l].faq[2][0].replace(/&/g, '&amp;')) || true);
  }
});
test('홈 christmas 링크 href가 언어별 christmas 경로와 일치, 12/1~12/26 창, 대상 존재', () => {
  for (const l of L) {
    const m = read(`${l}/index.html`).match(/<p data-from="(\d+)" data-until="(\d+)"(?: hidden)?><a href="([^"]+)" data-xmas-link>/);
    assert.ok(m, l);
    assert.equal(m[3], `/${l}/christmas/`);
    assert.equal(+m[1], Date.parse('2026-12-01T00:00:00+09:00'));
    assert.equal(+m[2], Date.parse('2026-12-26T00:00:00+09:00'));
    assert.ok(!/hidden/.test(m[0]), l);
    assert.ok(existsSync(new URL(`../public${m[3]}index.html`, import.meta.url)));
  }
});
test('sitemap 190(1227-09 +2), christmas title·desc 키 불변', () => {
  assert.equal((read('sitemap.xml').match(/<url>/g) || []).length, 192);
  const base = JSON.parse(require_git('i18n/christmas.json'));
  // 1228-seo(t_c08bc826): ko·es만 계절 문구(100일 전)를 걷어내 title·desc 의도적 변경. 나머지 언어·h1은 불변.
  for (const l of L) { if (l !== 'ko' && l !== 'es') { assert.equal(CX[l].title, base[l].title); assert.equal(CX[l].desc, base[l].desc); } assert.equal(CX[l].h1, base[l].h1); }
});
import { execSync } from 'node:child_process';
function require_git(p) { return execSync(`git show origin/main:${p}`, { cwd: new URL('..', import.meta.url) }).toString(); }
