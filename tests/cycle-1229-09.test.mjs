// 1229-09: ko/en 30초 링크가 hero 안 seo-card 다음, 첫 화면 근처. 문구·이벤트 불변
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const home = (l) => readFileSync(new URL(`../public/${l}/index.html`, import.meta.url), 'utf8');
for (const l of ['ko', 'en']) {
  test(`${l} 홈: 링크가 hero 섹션 안, 카드 3개 앞, 1개`, () => {
    const h = home(l);
    const heroEnd = h.indexOf('</section>', h.indexOf('class="hero"'));
    const link = h.indexOf('data-from-link="30sec"');
    assert.ok(link > h.indexOf('class="hero"') && link < heroEnd);
    assert.ok(link < h.indexOf('class="grid3"'));
    assert.equal(h.split('data-from-link="30sec"').length - 1, 1);
    assert.ok(h.indexOf('data-seo-card') < 0 || h.indexOf('data-seo-card') < link);
  });
}
