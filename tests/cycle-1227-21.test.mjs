// 1227-21: ko/en 홈에서 30초 랜딩으로 가는 내부 링크 (from 파라미터 없음), 나머지 언어는 링크 없음
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const home = (l) => readFileSync(new URL(`../public/${l}/index.html`, import.meta.url), 'utf8');

test('ko 홈에 30초 랜딩 링크 1개', () => {
  const h = home('ko');
  assert.equal(h.split('href="/ko/play/30-second-game/"').length - 1, 1);
  assert.match(h, /30초 게임 모아보기/);
  assert.ok(existsSync(new URL('../public/ko/play/30-second-game/index.html', import.meta.url)));
});
test('en 홈에 30초 랜딩 링크 1개', () => {
  const h = home('en');
  assert.equal(h.split('href="/en/play/30-second-games/"').length - 1, 1);
  assert.match(h, /All 30-second games/);
  assert.ok(existsSync(new URL('../public/en/play/30-second-games/index.html', import.meta.url)));
});
test('링크에 from 파라미터 없음, 다른 4언어 홈엔 링크 없음', () => {
  assert.doesNotMatch(home('ko') + home('en'), /30-second-games?\/\?/);
  for (const l of ['ja', 'es', 'pt-br', 'zh-hans']) assert.doesNotMatch(home(l), /30-second-game/);
});
