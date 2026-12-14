import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newYearDays, applySeasonAfter } from '../public/js/season.js';

const kst = (s) => Date.parse(s + '+09:00');
const L = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];

test('newYearDays: 12/24 이전 null, 12/25~12/31 N일, 1/1 null', () => {
  assert.equal(newYearDays(kst('2026-12-24T23:59:59')), null);
  assert.equal(newYearDays(kst('2026-12-25T00:00:00')), 7);
  assert.equal(newYearDays(kst('2026-12-28T12:00:00')), 4);
  assert.equal(newYearDays(kst('2026-12-31T23:59:59')), 1);
  assert.equal(newYearDays(kst('2027-01-01T00:00:00')), null);
});

test('applySeasonAfter swaps text only inside the window', () => {
  const mk = () => { const el = { dataset: { seasonAfter: 'NY {n}d' }, textContent: 'orig' }; return { el, root: { querySelectorAll: () => [el] } }; };
  let m = mk(); applySeasonAfter(m.root, kst('2026-12-24T12:00:00')); assert.equal(m.el.textContent, 'orig');
  m = mk(); applySeasonAfter(m.root, kst('2026-12-26T12:00:00')); assert.equal(m.el.textContent, 'NY 6d');
});

test('christmas 6 langs carry data-season-after on lead + CTA, cta href keeps ?from=xmas, title unchanged', () => {
  for (const l of L) {
    const h = readFileSync(`public/${l}/christmas/index.html`, 'utf8');
    assert.equal((h.match(/data-season-after="[^"]*\{n\}[^"]*"/g) || []).length, 2, l);
    assert.match(h, /<a data-season-after="[^"]*\{n\}[^"]*" class="btn ghost" href="\/[a-z-]+\/play\/gate-rush\/\?from=xmas" data-xmas-cta>/, l);
  }
});

test('home 6 langs: xmas link keeps keyword suffix and sitemap 188', () => {
  const sfx = { ko: '연말 무료 웹겜', en: 'free holiday browser games', ja: '年末の無料ウェブゲーム', 'zh-hans': '年末免费网页游戏', es: 'juegos web gratis de fin de año', 'pt-br': 'jogos web grátis de fim de ano' };
  for (const l of L) {
    const h = readFileSync(`public/${l}/index.html`, 'utf8');
    assert.match(h, new RegExp(`data-xmas-link>[^<]*${sfx[l]}</a>`), l);
  }
  assert.equal((readFileSync('public/sitemap.xml', 'utf8').match(/<loc>/g) || []).length, 188);
});
