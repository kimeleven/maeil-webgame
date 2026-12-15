// 1215-09: n=1 단수형 보정(fixOne) + 12/31 새해 문안 + 빌드 산출물에 "1 days" 없음
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fixOne } from '../public/js/calc-core.js';
import { applySeasonAfter } from '../public/js/season.js';

test('fixOne singular for en/es/pt-br, leaves other numbers', () => {
  assert.equal(fixOne('1 days left'), '1 day left');
  assert.equal(fixOne('¡Faltan 1 días para Navidad!'), '¡Falta 1 día para Navidad!');
  assert.equal(fixOne('faltan 1 días'), 'falta 1 día');
  assert.equal(fixOne('Faltam 1 dias para o Natal'), 'Falta 1 dia para o Natal');
  assert.equal(fixOne('Dentro de 1 días: x'), 'Dentro de 1 día: x');
  assert.equal(fixOne('Daqui a 1 dias: x'), 'Daqui a 1 dia: x');
  for (const k of ['11 days', '21 días', '31 dias', '2 days', 'あと1日']) assert.equal(fixOne(k), k);
});
test('applySeasonAfter on 12/31 (n=1) is singular in en/es/pt-br, ko/ja/zh unchanged', () => {
  const run = (tpl) => { const el = { dataset: { seasonAfter: tpl }, textContent: '' }; applySeasonAfter({ querySelectorAll: () => [el] }, Date.parse('2026-12-31T12:00:00+09:00')); return el.textContent; };
  assert.equal(run('{n} days to New Year — one 30-second game?'), '1 day to New Year — one 30-second game?');
  assert.equal(run('Faltan {n} días para Año Nuevo · una partida de 30 segundos'), 'Falta 1 día para Año Nuevo · una partida de 30 segundos');
  assert.equal(run('Faltam {n} dias para o Ano Novo · uma partida de 30 segundos'), 'Falta 1 dia para o Ano Novo · uma partida de 30 segundos');
  assert.equal(run('새해까지 {n}일 남았어요'), '새해까지 1일 남았어요');
});
test('christmas pages ship fixOne in inline script and no static "1 days"', () => {
  for (const l of ['en', 'es', 'pt-br', 'ko', 'ja', 'zh-hans']) {
    const h = readFileSync(new URL(`../public/${l}/christmas/index.html`, import.meta.url), 'utf8');
    assert.match(h, /fixOne/, l);
    assert.doesNotMatch(h, /\b1 (days|días|dias)\b/, l);
  }
});
