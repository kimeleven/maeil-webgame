// 0101-21 (t_03a0709b): ja percent 질의형 title/H1/예시, en/es/ko 30초·5분게임 desc 행동 훅
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = (p) => fs.readFileSync(new URL(`../public/${p}/index.html`, import.meta.url), 'utf8');
const meta = (h, re) => (re.exec(h) || [])[1] || '';
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const desc = (h) => dec(meta(h, /<meta name="description" content="([^"]*)"/));
const ogd = (h) => dec(meta(h, /property="og:description" content="([^"]*)"/));
test('ja percent: title≤60·desc≤120·H1 질의형·2,000億円 첫 화면', () => {
  const h = rd('ja/calc/percent');
  const t = dec(meta(h, /<title>([^<]*)<\/title>/));
  assert.ok([...t].length <= 60, t);
  assert.ok([...desc(h)].length <= 120, desc(h));
  assert.match(t, /^兆円の1パーセントはいくら/);
  assert.match(meta(h, /<h1>([^<]*)<\/h1>/), /兆円の1パーセントはいくら/);
  assert.ok(h.includes('id="calc-hook"') && h.includes('2,000億円'));
  assert.ok(desc(h).includes('2,000億円'));
});
test('en/es/ko desc 훅 + og 동기 + 길이 + 과장 표현 0', () => {
  const c = [['en/play/30-second-games', /^Play 30 seconds online/, 155], ['es/play/quick-break', /^¿30 segundos\? Juega ya/, 155], ['ko/play/quick-break', /^5분게임 고민 끝/, 80]];
  for (const [p, re, max] of c) {
    const h = rd(p), d = desc(h);
    assert.match(d, re); assert.ok([...d].length <= max, `${p} ${[...d].length}`);
    assert.equal(ogd(h), d, p);
    assert.doesNotMatch(d, /#1|1위|best[- ]rated|★|평점|rating/i);
  }
});
test('newyear 페이지 meta 동결(변경 없음 확인용 존재 검사)', () => {
  assert.ok(desc(rd('ko/newyear')).length > 10);
});
