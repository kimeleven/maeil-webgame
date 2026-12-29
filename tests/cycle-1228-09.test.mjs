// 1228-09: ko/en 홈의 30초 랜딩 링크가 게임 카드(</nav>) 바로 뒤 버튼형, 링크는 1개, 다른 4언어 변화 없음
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const home = (l) => readFileSync(new URL(`../public/${l}/index.html`, import.meta.url), 'utf8');
for (const [l, href, label] of [['ko', '/ko/play/30-second-game/', '30초 게임 모아보기 →'], ['en', '/en/play/30-second-games/', 'All 30-second games →']]) {
  test(`${l} 홈: 30초 링크는 hero 안(게임 카드 앞) 버튼형 1개`, () => {
    const h = home(l);
    assert.equal(h.split(`href="${href}"`).length - 1, 1);
    const link = h.indexOf('data-from-link="30sec"');
    assert.ok(link > h.indexOf('class="hero"') && link < h.indexOf('class="grid3"'), 'hero 안, 게임 카드 앞');
    const tail = h.slice(h.lastIndexOf('<p class="more"', link));
    assert.ok(tail.startsWith(`<p class="more"><a class="btn ghost" data-from-link="30sec" href="${href}">${label}</a></p>`), tail.slice(0, 160));
    assert.doesNotMatch(h, new RegExp(`${href.replace(/\//g, '\\/')}\\?`));
  });
}
test('다른 4언어 홈에는 30초 링크 없음', () => {
  for (const l of ['ja', 'es', 'pt-br', 'zh-hans']) assert.doesNotMatch(home(l), /30-second-game|data-from-link/);
});
