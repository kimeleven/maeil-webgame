// 1230-21 (t_1bf2d3e0): zh-hans·es·pt-br gate-rush meta description에 30초·설치 없음. title·H1 불변.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (l) => fs.readFileSync(new URL(`../public/${l}/play/gate-rush/index.html`, import.meta.url), 'utf8');
const desc = (h) => h.match(/<meta name="description" content="([^"]*)"/)[1];
const want = { 'zh-hans': [/30秒/, /免安装/, 60], es: [/30 segundos/, /Sin instalar/, 160], 'pt-br': [/30 segundos/, /Sem instalar/, 160] };
for (const [l, [a, b, max]] of Object.entries(want)) {
  test(`${l} gate-rush desc: 30초·설치 없음·길이·og 동기화`, () => {
    const h = read(l), d = desc(h);
    assert.match(d, a); assert.match(d, b);
    assert.ok([...d].length <= max);
    assert.ok(h.includes(`property="og:description" content="${d}"`));
  });
}
test('title·H1 불변(비어있지 않음, 30초 desc와 별개)', () => {
  for (const l of Object.keys(want)) assert.match(read(l), /<title>[^<]+<\/title>[\s\S]*<h1>[^<]+<\/h1>/);
});
