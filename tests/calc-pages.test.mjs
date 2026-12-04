// t_61344aaa: /calc 정적 페이지 (JS 없이 title·description·H1·FAQ·FAQPage JSON-LD), 홈 '오늘 계산기' 6카드, sitemap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildCalc, CALC } from '../scripts/build-calc.mjs';
import { SLUGS } from '../public/js/calc-core.js';
const ROOT = new URL('..', import.meta.url).pathname;
buildCalc();

test('10 calc pages + hub: SEO fields, JSON-LD FAQ matches body, no forced share', () => {
  assert.equal(SLUGS.length, 10);
  for (const s of ['', ...SLUGS]) {
    const h = readFileSync(`${ROOT}public/calc/${s ? s + '/' : ''}index.html`, 'utf8');
    const title = /<title>([^<]+)<\/title>/.exec(h)[1], desc = /<meta name="description" content="([^"]+)"/.exec(h)[1];
    assert.ok(title.length <= 60, `${s} title ${title.length}`);
    assert.ok(desc.length >= 60 && desc.length <= 130, `${s} desc ${desc.length}`);
    assert.match(h, /<h1>[^<]+<\/h1>/);
    assert.match(h, new RegExp(`<link rel="canonical" href="https://www.playtoday.cloud/calc/${s ? s + '/' : ''}">`));
    const ld = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1]);
    const faq = ld['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.ok(faq.mainEntity.length >= 3);
    for (const q of faq.mainEntity) assert.ok(h.includes(`<h3>${q.name.replace(/&/g, '&amp;')}</h3>`), q.name);
    if (s) { const app = ld['@graph'].find((x) => x['@type'] === 'WebApplication'); assert.equal(app.applicationCategory, 'UtilitiesApplication'); assert.equal(app.offers.price, 0); assert.ok(CALC[s].faq.length >= 3 && CALC[s].faq.length <= 5); }
    assert.doesNotMatch(h, /type="email"|type="tel"|연락처를 입력/);
  }
});

test('home ko has 오늘 계산기 6 cards + /calc link; sitemap has /calc and 10 slugs', () => {
  const home = readFileSync(`${ROOT}public/ko/index.html`, 'utf8');
  assert.equal((home.match(/data-calc-card=/g) || []).length, 6);
  assert.ok(home.includes('href="/calc/"'));
  const sm = readFileSync(`${ROOT}public/sitemap.xml`, 'utf8');
  for (const s of ['', ...SLUGS]) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/calc/${s ? s + '/' : ''}</loc>`), s);
});

test('t_54d54a22 D1: f/t 건너뛰기는 단위 폼(c 있음)에서만', () => {
  const ui = readFileSync(`${ROOT}public/js/calc-ui.js`, 'utf8');
  assert.match(ui, /form\.elements\.c && \(el\.name === 'f' \|\| el\.name === 't'\)/);
});

// 1204-09: D-day 계산기 en·ja 2페이지
const rd = (p) => readFileSync(`${ROOT}public/${p}`, 'utf8');
import { compute } from '../public/js/calc-core.js';
import { DDAY_LOC } from '../scripts/build-calc.mjs';
test('1204-09 en·ja dday: title·H1·FAQ JSON-LD 일치, lang·canonical·og:locale', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/dday/index.html`), t = DDAY_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/dday/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const ld = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1]);
    const faq = ld['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`), q.name); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`), q.name); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.ok(h.includes(`data-xmas-calc-link hidden><a href="/${l}/christmas/">`));
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
});
test('1204-09 hreflang 3방향(ko·en·ja + x-default=ko) 서로 가리킴, ko title·desc 불변', () => {
  for (const p of ['calc/dday', 'en/calc/dday', 'ja/calc/dday']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/dday/'], ['en', '/en/calc/dday/'], ['ja', '/ja/calc/dday/'], ['x-default', '/calc/dday/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  const ko = rd('calc/dday/index.html');
  assert.ok(ko.includes('<title>D-day 계산기 - 디데이·100일·1000일 기념일 | 오늘 계산기</title>'));
  assert.ok(ko.includes('사귄 날을 넣으면 100일·200일·1주년·1000일 기념일 날짜와 요일까지 한 번에 나와요.'));
});
test('1204-09 sitemap 에 en·ja dday, 기존 6언어 홈·christmas 존재', () => {
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/dday/', 'ja/calc/dday/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
  for (const l of ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br']) assert.ok(existsSync(`${ROOT}public/${l}/index.html`) && existsSync(`${ROOT}public/${l}/christmas/index.html`), l);
});
test('1204-09 계산 결과는 ko 와 같고(숫자·D-n) 글자만 en·ja', () => {
  const T = '2026-12-04';
  for (const v of [{ m: 'dday', s: T, e: '2026-12-25' }, { m: 'dday', s: T, e: '2026-11-01' }, { m: 'dday', s: T, e: T }, { m: 'anniv', s: '2026-01-01' }, { m: 'anniv', s: '2026-12-10' }]) {
    const ko = compute('dday', v, T), digits = (r) => JSON.stringify([r.main, ...r.lines.map((x) => x[1]), r.formula]).replace(/[^0-9D+\-]/g, '');
    for (const l of ['en', 'ja']) {
      const r = compute('dday', v, T, l);
      assert.equal(r.lines.length, ko.lines.length);
      if (v.m === 'dday') { assert.equal(r.main, ko.main); assert.equal(digits(r).replace(/-/g, ''), digits(ko).replace(/-/g, '')); }
      else { assert.deepEqual(r.lines.map((x) => x[1].match(/\d{4}-\d{2}-\d{2}|D-\d+|D-day/g)), ko.lines.map((x) => x[1].match(/\d{4}-\d{2}-\d{2}|D-\d+|D-day/g))); }
      assert.doesNotMatch(JSON.stringify(r), /[가-힣]/);
    }
  }
  assert.equal(compute('dday', { m: 'anniv', s: '2026-01-01' }, '2026-12-04', 'en').lines[0][1].slice(0, 10), '2026-04-10');
  assert.equal(compute('dday', {}, '2026-12-04', 'ko').lines[0][0], '기준일');
});
test('1204-09 calc-ui 가 html lang 으로 compute 에 언어를 넘긴다', () => {
  assert.match(readFileSync(`${ROOT}public/js/calc-ui.js`, 'utf8'), /compute\(slug, v, today, PL\)/);
});

// 1204-21: 만 나이 계산기 en·ja 2페이지
import { AGE_LOC } from '../scripts/build-calc.mjs';
test('1204-21 en·ja age: title·H1·FAQ JSON-LD 일치, lang·canonical·og:locale, 한글 없음', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/age/index.html`), t = AGE_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/age/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
});
test('1204-21 age hreflang 3방향 + x-default=ko, ko age title·desc 불변, 교차 내부링크', () => {
  for (const p of ['calc/age', 'en/calc/age', 'ja/calc/age']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/age/'], ['en', '/en/calc/age/'], ['ja', '/ja/calc/age/'], ['x-default', '/calc/age/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  const ko = rd('calc/age/index.html');
  assert.ok(ko.includes('<title>만 나이 계산기 - 생년월일로 만 나이·띠·생일 | 오늘 계산기</title>'));
  assert.ok(ko.includes('생년월일을 넣으면 오늘 기준 만 나이와 연 나이, 띠, 다음 생일까지 남은 날수를 알려 줘요.'));
  for (const l of ['en', 'ja']) { assert.ok(rd(`${l}/calc/age/index.html`).includes(`href="/${l}/calc/dday/"`)); assert.ok(rd(`${l}/calc/dday/index.html`).includes(`href="/${l}/calc/age/"`)); }
});
test('1204-21 sitemap 164, en·ja age 포함', () => {
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/age/', 'ja/calc/age/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
});
test('1204-21 age 숫자는 ko 와 같고 글자만 en·ja, 2/29생 포함', () => {
  const T = '2026-11-11', dg = (r) => [r.main, r.lines[0][1], r.lines[2][1]].join(' ').replace(/[^0-9]/g, '');
  for (const b of ['1990-12-01', '2000-02-29', '2026-11-11', '1985-11-11', '2000-01-01']) {
    const ko = compute('age', { b }, T);
    for (const l of ['en', 'ja']) { const r = compute('age', { b }, T, l); assert.equal(dg(r), dg(ko), `${b} ${l}`); assert.equal(r.lines.length, 3); assert.doesNotMatch(JSON.stringify(r), /[가-힣]/); }
  }
  assert.equal(compute('age', { b: '1990-12-01' }, T, 'en').main, 'Age 35');
  assert.equal(compute('age', { b: '1990-12-01' }, T, 'en').lines[1][1], 'Year of the Horse');
  assert.equal(compute('age', { b: '1990-12-01' }, T, 'ja').main, '満35歳');
  assert.equal(compute('age', { b: '1990-12-01' }, T, 'ja').lines[1][1], '午年');
  assert.equal(compute('age', { b: '2000-02-29' }, T, 'en').main, 'Age 26');
  assert.equal(compute('age', { b: '1990-12-01' }, T).main, '만 35세');
});
