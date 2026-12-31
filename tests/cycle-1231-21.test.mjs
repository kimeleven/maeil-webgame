// 1231-21: newyear 정적 문구 연도 중립 + 12/31→1/1·2027·2028 경계
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kstToday, yearProgress } from '../public/js/calc-core.js';

const kst = (iso) => Date.parse(iso + '+09:00'); // KST 벽시계 → epoch
const at = (iso) => yearProgress(kstToday(kst(iso)));

test('경계 5시점: day·left·pct', () => {
  const a = at('2026-12-31T23:59:59'); assert.deepEqual([a.year, a.day, a.left, a.pct], [2026, 365, 1, 100]);
  const b = at('2027-01-01T00:00:00'); assert.deepEqual([b.year, b.day, b.left, b.total], [2027, 1, 365, 365]);
  const c = at('2027-01-02T00:00:00'); assert.deepEqual([c.day, c.left], [2, 364]);
  const d = at('2027-12-31T12:00:00'); assert.deepEqual([d.day, d.total, d.left], [365, 365, 1]);
  const e = at('2028-12-31T12:00:00'); assert.deepEqual([e.day, e.total, e.left, e.leap], [366, 366, 1, true]);
});

test('UTC로는 12/31이어도 KST 1/1 00시면 새해 첫날', () => {
  assert.equal(at('2027-01-01T00:00:00').day, 1);
  assert.equal(yearProgress(kstToday(Date.parse('2026-12-31T15:00:00Z'))).day, 1);
  assert.equal(yearProgress(kstToday(Date.parse('2026-12-31T14:59:59Z'))).day, 365);
});

test('1/1 첫날 문구(first)와 12/31 leftOne 존재', () => {
  const NY = JSON.parse(readFileSync('i18n/newyear.json', 'utf8'));
  for (const l of ['ko', 'en', 'ja']) assert.ok(NY[l].tpl.first && NY[l].tpl.leftOne, l);
});

test('렌더 HTML meta·본문에 "새해까지"·until New Year·新年まで 잔존 0', () => {
  for (const [l, re] of [['ko', /새해까지/], ['en', /until New Year/i], ['ja', /新年まで/]]) {
    const h = readFileSync(`public/${l}/newyear/index.html`, 'utf8');
    const body = h.replace(/<script id="i18n"[\s\S]*?<\/script>/, ''); // 공용 i18n JSON(홈 공유 문구 등)은 제외
    assert.ok(!re.test(body), l);
    assert.ok(h.includes('<link rel="canonical" href="https://www.playtoday.cloud/' + l + '/newyear/">'), l);
  }
});
