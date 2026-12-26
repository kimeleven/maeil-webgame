// 1213-21: rush 결과 노출 result_land 계측 + 신기록 시 공유 primary + 기록 포함 shareHint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBatch } from '../lib/events.js';

const ev = (e) => validateBatch({ v: 1, events: [{ id: 'abcdefghijklmnopqrstuv', lang: 'ko', ...e }] });
const rush = readFileSync(new URL('../public/js/rush.js', import.meta.url), 'utf8');

test('rush result_land 허용, qa=1 저장 안 함, 다른 필드 거부', () => {
  assert.equal(ev({ name: 'result_land', g: 'rush' }).rows.length, 1);
  assert.equal(ev({ name: 'result_land', g: 'rush', qa: '1' }).rows.length, 0);
  assert.ok(ev({ name: 'result_land', g: 'rush', via: 'shared' }).error);
  assert.ok(ev({ name: 'result_land', g: 'magnet' }).error);
});

test('rush.js: 결과 모달에서 result_land 1회, 신기록일 때만 공유 primary', () => {
  assert.equal((rush.match(/gv\('result_land'\)/g) || []).length, 1);
  // 1224-09: ja만 옛 배치(12/30까지), 그 외 언어는 도전장 항상 primary·공유 항상 ghost
  assert.match(rush, /btn\(D\.cta\.share, jaOld \? \(newRecord \? '' : 'ghost'\) : ''/);
  assert.match(rush, /btn\(g\.challenge, jaOld \? \(newRecord \? 'ghost' : ''\) : 'ghost'/);
});

test('6언어 game.shareHint는 {stage} 포함, 강제 문구 없음', () => {
  for (const l of ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br']) {
    const h = JSON.parse(readFileSync(new URL(`../i18n/${l}.json`, import.meta.url), 'utf8')).game.shareHint;
    assert.ok(h.includes('{stage}'), l);
    assert.ok(!/must|필수|반드시|해금|unlock/i.test(h), l);
  }
});
