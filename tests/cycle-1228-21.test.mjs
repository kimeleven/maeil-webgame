// 1228-21: landing.js 가 홈 [data-from-link] 클릭 시 landing_cta_click(g:landing, from:home-30sec) 1회만 보내고, 6언어 홈 HTML 은 그대로
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src = readFileSync(new URL('../public/js/landing.js', import.meta.url), 'utf8');
function run({ link, card }) {
  const calls = []; let handler;
  const gev = (n, p) => calls.push([n, p]); gev.flush = () => calls.push(['flush']);
  const el = { addEventListener: (_, f) => { handler = f; } };
  const ctx = { window: { gev }, location: { search: '' }, localStorage: { setItem() {}, removeItem() {} },
    document: { querySelector: (s) => (s === '[data-from-link]' ? (link ? el : null) : card ? { getAttribute: () => 'seo-ko-home', querySelector: () => null } : null) } };
  vm.runInNewContext(src, ctx);
  return { calls, click: () => handler && handler() };
}
test('링크 클릭 → home-30sec 1회(두 번 눌러도 1건)', () => {
  const t = run({ link: true, card: true });
  t.click(); t.click();
  const c = t.calls.filter((x) => x[0] === 'landing_cta_click');
  assert.deepEqual(JSON.parse(JSON.stringify(c)), [['landing_cta_click', { g: 'landing', from: 'home-30sec' }]]);
});
test('링크 없는 언어(ja 등)는 핸들러 없음, 카드 landing_view 유지', () => {
  const t = run({ link: false, card: true });
  assert.equal(t.click(), undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(t.calls)), [['landing_view', { g: 'landing', from: 'seo-ko-home' }]]);
});
test('링크 외 URL 쿼리·hreflang 변화 없음: 홈 링크 href 에 ? 없음', () => {
  for (const l of ['ko', 'en']) assert.doesNotMatch(readFileSync(new URL(`../public/${l}/index.html`, import.meta.url), 'utf8').match(/data-from-link="30sec" href="([^"]+)"/)[1], /\?/);
});
