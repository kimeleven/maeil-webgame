// 1229-21 (t_6a91b639): 30초 랜딩 meta description 재작성. title·H1 불변.
import test from 'node:test';
import assert from 'node:assert/strict';
import { L30 } from '../scripts/build-landing30.mjs';

test('30초 랜딩 desc: 30 포함, 길이 한도', () => {
  assert.ok(L30.ko.desc.includes('30') && [...L30.ko.desc].length <= 120);
  assert.ok(L30.en.desc.includes('30 seconds') && L30.en.desc.length <= 160);
  assert.match(L30.en.desc, /^Play 30 seconds online/);
});
test('30초 랜딩 title·H1 불변', () => {
  assert.equal(L30.ko.title, '30초 게임 — 가입 없이 바로 한 판 | 매일웹겜');
  assert.equal(L30.ko.h1, '30초 게임, 지금 바로 한 판');
  assert.equal(L30.en.title, 'Free 30-Second Browser Games – Play Now, No Sign-up');
  assert.equal(L30.en.h1, '30-second games you can play right now');
});
