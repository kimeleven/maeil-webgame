// 1201-21: christmas D-day 공유 버튼 6언어, 시즌창(12/1~12/26), title·desc 불변.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../scripts/build-i18n.mjs';
const L = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
build();
const CX = JSON.parse(readFileSync(new URL('../i18n/christmas.json', import.meta.url), 'utf8'));
const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
test('6언어 christmas 에 공유 버튼 1개·문구 키·시즌창', () => {
  for (const l of L) {
    const h = read(`${l}/christmas/index.html`);
    assert.equal((h.match(/<button[^>]*data-xmas-share/g) || []).length, 1, l);
    assert.ok(h.includes(`data-from="${Date.parse('2026-12-01T00:00:00+09:00')}" data-until="${Date.parse('2026-12-26T00:00:00+09:00')}" hidden><button`), l);
    assert.ok(CX[l].share.text.includes('{n}') && CX[l].share.btn && CX[l].share.copied, l);
    assert.ok(h.includes(`<title>${CX[l].title.replace(/&/g, '&amp;')}</title>`) || h.includes(CX[l].title), l);
  }
});

// 1202-09: christmas 검색 의도 문단(6언어, 정적 HTML) + 공유 클릭 계측(calc/dday share|copy).
test('6언어 christmas 에 intent 문단 1개, 정적 HTML, 공유 클릭 계측 포함', () => {
  for (const l of L) {
    const h = read(`${l}/christmas/index.html`);
    assert.equal((h.match(/data-xmas-intent/g) || []).length, 1, l);
    assert.ok(CX[l].intent && h.includes(CX[l].intent), l);
    assert.ok(h.includes('window.gev&&window.gev("share_click",{g:"calc",k:"dday",via:"xmas"})'), l);
    assert.ok(!h.includes('gv("share")') && h.includes('gv();'), l); // 1203-21: via=xmas 단일
  }
  assert.ok(read('ko/christmas/index.html').includes('data-xmas-intent>' + CX.ko.intent + ' <a href="/calc/dday/">'));
});

// 1203-21: 공유 버튼이 #xmas-box 뒤·gate-rush CTA 앞, 주 버튼(btn, ghost 아님). 계산기 D-day → christmas 링크, via=xmas.
test('1203-21 공유 버튼 순서·승격', () => {
  for (const l of L) {
    const h = read(`${l}/christmas/index.html`);
    const a = h.indexOf('id="xmas-box"'), b = h.indexOf('data-xmas-share'), c = h.indexOf('data-xmas-cta>');
    assert.ok(a > 0 && a < b && b < c, l);
    assert.match(h, /<button type="button" class="btn" data-xmas-share>/, l);
    assert.match(h, /class="btn ghost" href="[^"]*" data-xmas-cta>/, l);
  }
});
test('1203-21 계산기 dday 에 christmas 링크, 다른 계산기엔 없음', async () => {
  const { build: bc } = await import('../scripts/build-calc.mjs').catch(() => ({}));
  const f = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
  assert.ok(f('calc/dday/index.html').includes('data-xmas-calc-link hidden><a href="/ko/christmas/">'));
  assert.ok(!f('calc/percent/index.html').includes('data-xmas-calc-link'));
});
