// 1219-09: 초대 진입·케미 완료 gev 병행, rush 결과 공유 계측이 6언어 공통 코드·gev.js 로드임을 고정.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('chem: app.js·chem.js가 gev invite_land·chem_done(g=chem)을 track과 함께 부른다, gev.js allowlist 포함', () => {
  assert.match(read('public/js/app.js'), /track\('invite_land'\);[^\n]*window\.gev\('invite_land', \{ g: 'chem' \}\)/);
  assert.match(read('public/js/chem.js'), /track\('chem_done'\);[^\n]*window\.gev\('chem_done', \{ g: 'chem' \}\)/);
  const g = read('public/js/gev.js'); assert.ok(g.includes("'invite_land'") && g.includes("'chem_done'"));
});

for (const l of LANGS) {
  test(`${l}: 초대 페이지·rush 페이지가 gev.js를 로드한다`, () => {
    assert.ok(read(`public/${l}/i/index.html`).includes('/js/gev.js'));
    assert.ok(read(`public/${l}/play/gate-rush/index.html`).includes('/js/gev.js'));
  });
}

test('rush 결과 공유 버튼은 언어 분기 없이 share_click track+gev를 기록한다', () => {
  const js = read('public/js/rush.js');
  assert.match(js, /track\('share_click', \{ from: 'rush' \}\); gv\('share_click'\)/);
  assert.ok(!/lang\s*===?\s*'(ko|ja|en|es)'/.test(js));
});
