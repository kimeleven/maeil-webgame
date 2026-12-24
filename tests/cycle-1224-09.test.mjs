import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const rush = readFileSync(new URL('../public/js/rush.js', import.meta.url), 'utf8');

test('1224-09 ②: 러시 결과에 친구 케미 링크(D.cta.chem 재사용), ja 제외, 연락처·해금 없음', () => {
  assert.match(rush, /if \(!jaOld\) \{ const chem = document\.createElement\('a'\)/);
  assert.match(rush, /chem\.href = `\/\$\{lang\}\/friends\/chemistry\/`/);
  assert.match(rush, /chem\.textContent = D\.cta\.chem/);
  assert.ok(rush.indexOf('rushChem') < rush.indexOf('buttons.push(btn(g.newRun'), '새 판 버튼이 마지막(capture 클릭 대상) 유지');
});

test('1224-09 ①: ja는 기존 배치 유지 가드', () => {
  assert.match(rush, /const jaOld = new Set\(\['ja'\]\)\.has\(lang\)/);
});
