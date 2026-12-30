// 1230-09 (t_2e2bb6c7): ja 30秒 페이지 meta description 재작성. title·H1 불변.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (k) => fs.readFileSync(new URL(`../public/ja/play/${k}/index.html`, import.meta.url), 'utf8');
const desc = (h) => h.match(/<meta name="description" content="([^"]*)"/)[1];
for (const k of ['gate-rush', 'quick-break']) {
  test(`ja ${k} desc: 30秒 포함·120자 이내·og 동기화`, () => {
    const h = read(k), d = desc(h);
    assert.ok(d.includes('30秒') && [...d].length <= 120);
    assert.ok(h.includes(`property="og:description" content="${d}"`));
  });
}
test('ja title·H1 불변', () => {
  assert.match(read('gate-rush'), /<title>30秒ゲーム ゲートラッシュ\(Gate Rush\) 無料ブラウザゲーム \| まいにちアーケード<\/title>/);
  assert.match(read('quick-break'), /<h1>ひまな時に、30秒ゲームを一回<\/h1>/);
});
