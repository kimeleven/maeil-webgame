import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../public/js/rush.js', import.meta.url), 'utf8');
test('1222-09 seo-* 유입은 compact(시작 버튼 우선) 첫 화면', () => {
  assert.match(src, /const seoFrom = .*startsWith\('seo-'\).*FROM_OK\.includes\(fromQ\).*!challenge && !landing/);
  assert.match(src, /const inv = !!\(challenge \|\| landing \|\| seoFrom\) && run\.stage === 1/);
  assert.match(src, /btn\(inv && !seoFrom \? \(g\.challengeStart/); // seo는 일반 시작 라벨
  assert.match(src, /if \(inv && !seoFrom\) .*challenge-sub/); // 도전장 문구 미노출
});
test('1222-09 play_start from 허용 목록 단일 상수·15개 유지', () => {
  const m = src.match(/const FROM_OK = \[([^\]]+)\]/);
  assert.equal(m[1].split(',').length, 15);
  assert.match(src, /FROM_OK\.includes\(fromQ\) \? fromQ : 'direct'/);
});
