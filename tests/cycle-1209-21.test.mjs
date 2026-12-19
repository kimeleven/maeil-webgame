// 1209-21: quiz 도달 서버 계측(quiz_start·quiz_done·result_land) + ja quick-break 5分ゲーム 본문.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBatch } from '../lib/events.js';

const ev = (e) => validateBatch({ v: 1, events: [{ id: 'abcdefghijklmnopqrstuv', lang: 'ja', ...e }] });

test('quiz_start/quiz_done/result_land: quiz만 허용, 다른 필드·게임은 거부, qa=1은 저장 안 함', () => {
  for (const name of ['quiz_start', 'quiz_done', 'result_land']) {
    assert.equal(ev({ name, g: 'quiz' }).rows.length, 1, name);
    assert.equal(ev({ name, g: 'quiz', qa: '1' }).rows.length, 0, name + ' qa');
    for (const bad of [...(name === 'result_land' ? [] : [{ g: 'rush' }]), { g: 'magnet' }, { g: 'calc' }, { g: 'quiz', via: 'shared' }, { g: 'quiz', end: 'time' }, { g: 'quiz', k: 'x' }])
      assert.ok(ev({ name, ...bad }).error, name + JSON.stringify(bad));
  }
});

test('quiz.js는 기존 track 지점에서 gv를 한 번씩 호출, share_click 호출은 그대로 1회', () => {
  const s = readFileSync(new URL('../public/js/quiz.js', import.meta.url), 'utf8');
  for (const n of ['quiz_start', 'quiz_done', 'result_land']) assert.equal((s.match(new RegExp(`gv\\('${n}'\\)`, 'g')) || []).length, 1, n);
  assert.equal((s.match(/gv\('share_click'\)/g) || []).length, 1);
});

test('ja quick-break: 5分ゲーム h2·본문·내부 링크, title·desc 유지', () => {
  const h = readFileSync(new URL('../public/ja/play/quick-break/index.html', import.meta.url), 'utf8');
  assert.match(h, /<h2>休憩5分で遊べる無料の5分ゲーム<\/h2>/);
  for (const a of ['href="/ja/webgame/">ブラウザで遊べる5分ゲームの一覧', 'href="/ja/play/commute/">通勤・通学向けの5分ゲーム', 'href="/ja/play/quick-break/">もっと短い30秒ゲーム']) assert.ok(h.includes(a), a);
  assert.match(h, /<title>ちょっとした休憩に30秒ゲーム｜登録不要の無料ブラウザゲーム/);
  assert.ok(!/<h2>休憩5分/.test(readFileSync(new URL('../public/en/play/quick-break/index.html', import.meta.url), 'utf8')));
});
