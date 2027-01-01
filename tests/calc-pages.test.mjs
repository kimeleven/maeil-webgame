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

// 1205-09: 날짜 계산기 en·ja 2페이지 + 정적 예시 날짜 갱신
import { DATE_LOC } from '../scripts/build-calc.mjs';
import { compute as cmp, kstToday as kt, age as ageFn, dday as ddayFn, xmasCountdown as xc, dateDiff as dd2 } from '../public/js/calc-core.js';
test('1205-09 en·ja date: title·H1·FAQ JSON-LD 일치, lang·canonical·og:locale, 한글 없음, 연락처 칸 없음', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/date/index.html`), t = DATE_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/date/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
  assert.equal(DATE_LOC.en.title, 'Days Between Dates Calculator – Date Difference & Add/Subtract Days | Daily Web Game');
  assert.equal(DATE_LOC.ja.title, '日付計算機 – 日数の差・○日後の日付を計算 | 毎日ウェブゲーム');
});
test('1205-09 date hreflang 3방향 + x-default=ko, ko date title·desc 불변, 교차 내부링크', () => {
  for (const p of ['calc/date', 'en/calc/date', 'ja/calc/date']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/date/'], ['en', '/en/calc/date/'], ['ja', '/ja/calc/date/'], ['x-default', '/calc/date/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  const ko = rd('calc/date/index.html');
  assert.ok(ko.includes('<title>날짜 계산기 - 두 날짜 사이 일수·며칠 뒤 날짜 | 오늘 계산기</title>'));
  assert.ok(ko.includes('두 날짜 사이가 며칠인지 첫날 포함 여부까지 골라 계산하고, 몇 주·몇 개월인지도 보여 줘요.'));
  for (const l of ['en', 'ja']) {
    const d = rd(`${l}/calc/date/index.html`);
    assert.ok(d.includes(`href="/${l}/calc/dday/"`) && d.includes(`href="/${l}/calc/age/"`));
    assert.ok(rd(`${l}/calc/dday/index.html`).includes(`href="/${l}/calc/date/"`));
    assert.ok(rd(`${l}/calc/age/index.html`).includes(`href="/${l}/calc/date/"`));
  }
});
test('1205-09 sitemap 166, en·ja date 포함', () => {
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/date/', 'ja/calc/date/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
});
test('1205-09 date en·ja 일수가 ko 와 같은 숫자, 월말·윤년 경계', () => {
  const v = { s: '2026-01-31', e: '2027-03-01', i: '0' };
  const k = cmp('date', v, '2026-12-05', 'ko'), e = cmp('date', v, '2026-12-05', 'en'), j = cmp('date', v, '2026-12-05', 'ja');
  const n = (r) => r.main.replace(/\D/g, '');
  assert.equal(n(e), n(k)); assert.equal(n(j), n(k)); assert.equal(n(k), String(dd2('2026-01-31', '2027-03-01', false).days));
  assert.equal(cmp('date', { m: 'add', s: '2024-01-31', n: '1', u: 'month' }, '2026-12-05', 'en').main.slice(0, 10), '2024-02-29');
  assert.equal(cmp('date', { m: 'add', s: '2026-01-31', n: '1', u: 'month' }, '2026-12-05', 'ja').main.slice(0, 10), '2026-02-28');
  assert.equal(cmp('date', { s: '2024-02-28', e: '2024-03-01' }, '2026-12-05', 'en').main, '2 days');
  assert.equal(cmp('date', { s: '2024-02-28', e: '2024-02-29' }, '2026-12-05', 'en').main, '1 day');
  assert.equal(cmp('date', { s: '2024-02-28', e: '2024-03-01' }, '2026-12-05', 'ko').main, '2일');
  assert.doesNotMatch(JSON.stringify(cmp('date', { m: 'add', s: '2026-01-31', n: '10', u: 'week' }, '2026-12-05', 'en')), /[가-힣]/);
});
test('1205-09 정적 예시에 옛 날짜 2026-11-11 0건, 예시 숫자가 compute 결과와 일치', () => {
  for (const f of ['calc/date', 'calc/dday', 'calc/age', 'en/calc/dday', 'ja/calc/dday', 'en/calc/age', 'ja/calc/age', 'en/calc/date', 'ja/calc/date']) assert.doesNotMatch(rd(`${f}/index.html`), /2026-11-11|2026年11月11日|2026년 11월 11일/, f);
  const today = kt(), x = xc(today), lbl = ddayFn(today, x.target).label, a = ageFn('1990-12-01', today);
  assert.ok(rd('en/calc/dday/index.html').includes(`Christmas (Dec 25) is ${lbl}.`));
  assert.ok(rd('calc/dday/index.html').includes(`크리스마스(12월 25일)는 ${lbl}예요.`));
  assert.ok(rd('en/calc/age/index.html').includes(`you are ${a.man} (international), ${a.year} (Korean year-age)`));
  assert.ok(rd('ja/calc/age/index.html').includes(`満${a.man}歳、数え年${a.year}歳`));
  assert.ok(rd('sitemap.xml').includes(`<lastmod>${today}</lastmod>`));
});

// 1205-21: 부가세 계산기 en·ja 2페이지
import { VAT_LOC } from '../scripts/build-calc.mjs';
import { vat as vatFn } from '../public/js/calc-core.js';
test('1205-21 en·ja vat: title·H1·FAQ JSON-LD 일치, lang·canonical·og:locale, 한글 없음, 연락처 칸 없음', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/vat/index.html`), t = VAT_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/vat/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
  assert.equal(VAT_LOC.en.title, 'VAT Calculator – Add or Remove VAT from a Price | Daily Web Game');
  assert.equal(VAT_LOC.ja.title, '消費税計算機｜税込・税抜を10%・8%で即計算（1300円の税込など）');
  assert.equal(VAT_LOC.en.name, 'VAT calculator'); assert.equal(VAT_LOC.ja.name, '消費税計算機');
});
test('1205-21 vat hreflang 3방향 + x-default=ko, ko vat title·desc 불변, 교차 내부링크', () => {
  for (const p of ['calc/vat', 'en/calc/vat', 'ja/calc/vat']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/vat/'], ['en', '/en/calc/vat/'], ['ja', '/ja/calc/vat/'], ['x-default', '/calc/vat/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  const ko = rd('calc/vat/index.html');
  assert.ok(ko.includes('<title>부가세 계산기 - 공급가액·부가세 10% 역산 | 오늘 계산기</title>'));
  for (const l of ['en', 'ja']) for (const s of ['date', 'dday', 'age']) { assert.ok(rd(`${l}/calc/${s}/index.html`).includes(`href="/${l}/calc/vat/"`), `${l} ${s}`); assert.ok(rd(`${l}/calc/vat/index.html`).includes(`href="/${l}/calc/${s}/"`)); }
});
test('1205-21 sitemap 184(1207-09 +4), en·ja vat 포함', () => {
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/vat/', 'ja/calc/vat/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
  assert.equal((sm.match(/<url>/g) || []).length, 193);
});
test('1205-21 vat en·ja 숫자가 ko 와 같음, 세율 8%·소수, 한글 없음', () => {
  for (const [m, x] of [['total', '11000'], ['total', '10000'], ['supply', '12345'], ['supply', '10000']]) {
    const k = cmp('vat', { m, x }, '2026-12-05', 'ko'), n = (s) => s.replace(/\D/g, '');
    const nn = (s) => s.replace(/\.00$/, '').replace(/\D/g, '');
    for (const l of (['11000', '10000'].includes(x) && (m === 'total') === (x === '11000') || x === '10000' && m === 'supply' ? ['en', 'ja'] : ['ja'])) { const r = cmp('vat', { m, x, r: '10' }, '2026-12-05', l); assert.deepEqual(r.lines.map((q) => nn(q[1])), k.lines.map((q) => n(q[1]))); assert.doesNotMatch(JSON.stringify(r), /[가-힣]/); }
  }
  assert.deepEqual(vatFn('total', 1080, 8), { supply: 1000, tax: 80, total: 1080 });
  assert.deepEqual(vatFn('supply', 1000, 8), { supply: 1000, tax: 80, total: 1080 });
  assert.deepEqual(vatFn('supply', 19.99, 20, 2), { supply: 19.99, tax: 3.99, total: 23.98 });
  assert.deepEqual(vatFn('total', 100, 10, 2), { supply: 90.91, tax: 9.09, total: 100 });
  assert.equal(vatFn('total', 100, 101), null); assert.equal(vatFn('total', 100, -1), null);
  assert.equal(cmp('vat', { m: 'total', x: '110' }, '2026-12-05', 'en').main, '100.00');
  assert.equal(cmp('vat', {}, '2026-12-05', 'ja').main, '1,000');
  assert.equal(cmp('vat', { m: 'total', x: '1080', r: '8' }, '2026-12-05', 'ja').lines[1][1], '80');
});

// 1206-09: 퍼센트 계산기 en·ja 2페이지
import { PERCENT_LOC } from '../scripts/build-calc.mjs';
test('1206-09 en·ja percent: title·H1·FAQ 일치, lang·canonical, 한글 없음, 연락처 칸 없음', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/percent/index.html`), t = PERCENT_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.h1 || t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/percent/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
  assert.equal(PERCENT_LOC.en.title, 'Percentage Calculator – % of, Increase, Decrease | Daily Web Game');
  assert.equal(PERCENT_LOC.ja.title, '兆円の1パーセントはいくら？ 割合を無料で即計算｜まいにちアーケード');
});
test('1206-09 percent hreflang 3방향 + x-default=ko, ko title 불변, 교차 링크, sitemap', () => {
  for (const p of ['calc/percent', 'en/calc/percent', 'ja/calc/percent']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/percent/'], ['en', '/en/calc/percent/'], ['ja', '/ja/calc/percent/'], ['x-default', '/calc/percent/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  assert.ok(rd('calc/percent/index.html').includes('<title>퍼센트 계산기 - 증감률·비율 바로 계산 | 오늘 계산기</title>'));
  for (const l of ['en', 'ja']) for (const s of ['date', 'dday', 'age', 'vat']) { assert.ok(rd(`${l}/calc/${s}/index.html`).includes(`href="/${l}/calc/percent/"`), `${l} ${s}`); assert.ok(rd(`${l}/calc/percent/index.html`).includes(`href="/${l}/calc/${s}/"`)); }
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/percent/', 'ja/calc/percent/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
  assert.equal((sm.match(/<url>/g) || []).length, 193);
});
test('1206-09 percent en·ja 숫자가 ko 와 같음, 한글 없음', () => {
  const nn = (s) => s.replace(/[^\d-]/g, '');
  for (const m of ['of', 'ratio', 'change', 'apply']) for (const [a, b] of [['200', '15'], ['80', '100'], ['300', '5']]) {
    const k = cmp('percent', { m, a, b }, '2026-12-06', 'ko');
    for (const l of ['en', 'ja']) { const r = cmp('percent', { m, a, b }, '2026-12-06', l); assert.equal(nn(r.main), nn(k.main), `${l} ${m} ${a} ${b}`); assert.deepEqual(r.lines.map((q) => nn(q[1])), k.lines.map((q) => nn(q[1]))); assert.doesNotMatch(JSON.stringify(r), /[가-힣]/); }
  }
  assert.equal(cmp('percent', { m: 'of', a: '200', b: '15' }, '2026-12-06', 'en').formula, '15% of 200 = 30');
  assert.equal(cmp('percent', { m: 'change', a: '80', b: '100' }, '2026-12-06', 'ja').main, '+25%');
});

// 1206-21: 할인 계산기 en·ja 2페이지
import { DISCOUNT_LOC } from '../scripts/build-calc.mjs';
test('1206-21 en·ja discount: title·H1·FAQ 일치, lang·canonical, 한글 없음, 연락처 칸 없음', () => {
  for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
    const h = rd(`${l}/calc/discount/index.html`), t = DISCOUNT_LOC[l];
    assert.match(h, new RegExp(`<html lang="${l}">`));
    assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
    assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/discount/">`));
    assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
    const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, 3);
    for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
    assert.doesNotMatch(h, /type="email"|type="tel"/);
    assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
  }
  assert.equal(DISCOUNT_LOC.en.title, 'Discount Calculator – Sale Price & Savings | Daily Web Game');
  assert.equal(DISCOUNT_LOC.ja.title, '割引計算機 – セール価格と割引額をすぐ計算 | 毎日ウェブゲーム');
  assert.equal(DISCOUNT_LOC.en.name, 'Discount calculator');
  assert.equal(DISCOUNT_LOC.ja.name, '割引計算機');
});
test('1206-21 discount hreflang 3방향 + x-default=ko, ko title·desc 불변, 교차 링크, sitemap 172', () => {
  for (const p of ['calc/discount', 'en/calc/discount', 'ja/calc/discount']) {
    const h = rd(`${p}/index.html`);
    for (const [hl, href] of [['ko', '/calc/discount/'], ['en', '/en/calc/discount/'], ['ja', '/ja/calc/discount/'], ['x-default', '/calc/discount/']]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
  }
  const ko = rd('calc/discount/index.html');
  assert.ok(ko.includes('<title>할인율 계산기 - 할인가·중복 할인·할인율 역산 | 오늘 계산기</title>'));
  assert.ok(ko.includes('정가와 할인율로 판매가를 구하고, 20%에 10%를 더 깎는 중복 할인이 실제 몇 %인지 계산해요. 정가와 판매가만 알면 할인율을 거꾸로 구하는 것도 무료로 바로 돼요.'));
  for (const l of ['en', 'ja']) for (const s of ['date', 'dday', 'age', 'vat', 'percent']) { assert.ok(rd(`${l}/calc/${s}/index.html`).includes(`href="/${l}/calc/discount/"`), `${l} ${s}`); assert.ok(rd(`${l}/calc/discount/index.html`).includes(`href="/${l}/calc/${s}/"`)); }
  const sm = rd('sitemap.xml');
  for (const u of ['en/calc/discount/', 'ja/calc/discount/']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
  assert.equal((sm.match(/<url>/g) || []).length, 193);
});
test('1206-21 discount en·ja 숫자가 ko 와 같음, 한글 없음', () => {
  const nn = (s) => s.replace(/[^\d-]/g, '');
  const cases = [{ m: 'rate', p: '10000', r: '20', r2: '10' }, { m: 'rate', p: '39900', r: '30', r2: '' }, { m: 'rate', p: '12345', r: '15', r2: '5' }, { m: 'sale', p: '10000', s: '7500' }, { m: 'sale', p: '39900', s: '27930' }];
  for (const v of cases) {
    const k = cmp('discount', v, '2026-12-06', 'ko');
    for (const l of ['en', 'ja']) { const r = cmp('discount', v, '2026-12-06', l); assert.equal(nn(r.main), nn(k.main), `${l} ${JSON.stringify(v)}`); assert.deepEqual(r.lines.map((q) => nn(q[1])), k.lines.map((q) => nn(q[1]))); assert.doesNotMatch(JSON.stringify(r), /[가-힣]/); }
  }
  assert.equal(cmp('discount', { m: 'rate', p: '10000', r: '20', r2: '10' }, '2026-12-06', 'en').main, '7,200');
  assert.equal(cmp('discount', { m: 'rate', p: '10000', r: '20', r2: '10' }, '2026-12-06', 'ja').lines[1][1], '28％');
  assert.equal(cmp('discount', { m: 'sale', p: '10000', s: '7500' }, '2026-12-06', 'en').main, '25% off');
  assert.equal(cmp('discount', { m: 'sale', p: '10000', s: '7500' }, '2026-12-06', 'ja').main, '25％引き');
  assert.equal(cmp('discount', { m: 'rate', p: '0', r: '20' }, '2026-12-06', 'en').main, '0');
});

// 1207-09: 단위 변환기·이자 계산기 en·ja 4페이지
import { UNIT_LOC, INTEREST_LOC } from '../scripts/build-calc.mjs';
for (const [slug, LOC, kot] of [['unit', UNIT_LOC, '단위 변환기 - 인치·파운드·화씨·평 바로 변환 | 오늘 계산기'], ['interest', INTEREST_LOC, '이자 계산기 - 적금·예금 이자, 세후 수령액 | 오늘 계산기']]) {
  test(`1207-09 en·ja ${slug}: title·H1·FAQ 일치, lang·canonical, 한글 없음, 연락처 칸 없음`, () => {
    for (const [l, og] of [['en', 'en_US'], ['ja', 'ja_JP']]) {
      const h = rd(`${l}/calc/${slug}/index.html`), t = LOC[l];
      assert.match(h, new RegExp(`<html lang="${l}">`));
      assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
      assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
      assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/${slug}/">`));
      assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
      const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
      assert.equal(faq.mainEntity.length, 3);
      for (const q of faq.mainEntity) { assert.ok(h.includes(`<h3>${q.name}</h3>`)); assert.ok(h.includes(`<p>${q.acceptedAnswer.text}</p>`)); }
      assert.doesNotMatch(h, /type="email"|type="tel"/);
      assert.doesNotMatch(h.replace(/한국어 \(ko\)/g, ''), /[가-힣]/);
    }
  });
  test(`1207-09 ${slug} hreflang 3방향 + x-default=ko, ko title 불변, 교차 링크`, () => {
    for (const p of [`calc/${slug}`, `en/calc/${slug}`, `ja/calc/${slug}`]) {
      const h = rd(`${p}/index.html`);
      for (const [hl, href] of [['ko', `/calc/${slug}/`], ['en', `/en/calc/${slug}/`], ['ja', `/ja/calc/${slug}/`], ['x-default', `/calc/${slug}/`]]) assert.ok(h.includes(`<link rel="alternate" hreflang="${hl}" href="https://www.playtoday.cloud${href}">`), `${p} ${hl}`);
    }
    assert.ok(rd(`calc/${slug}/index.html`).includes(`<title>${kot}</title>`));
    for (const l of ['en', 'ja']) for (const s of ['date', 'dday', 'age', 'vat', 'percent', 'discount']) { assert.ok(rd(`${l}/calc/${s}/index.html`).includes(`href="/${l}/calc/${slug}/"`), `${l} ${s}`); assert.ok(rd(`${l}/calc/${slug}/index.html`).includes(`href="/${l}/calc/${s}/"`)); }
    const sm = rd('sitemap.xml');
    for (const u of [`en/calc/${slug}/`, `ja/calc/${slug}/`]) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${u}</loc>`), u);
  });
}
test('1207-09 unit en·ja 숫자가 ko 와 같음, 한글 없음', () => {
  const nn = (s) => s.replace(/[^\d.-]/g, '');
  for (const v of [{ c: 'length', f: 'm', t: 'in', x: '1' }, { c: 'weight', f: 'kg', t: 'lb', x: '70' }, { c: 'temp', f: 'C', t: 'F', x: '100' }, { c: 'area', f: 'py', t: 'm2', x: '30' }, { c: 'volume', f: 'L', t: 'gal', x: '10' }]) {
    const k = cmp('unit', v, '2026-12-07', 'ko');
    for (const l of ['en', 'ja']) { const r = cmp('unit', v, '2026-12-07', l); assert.equal(r.main.split(' ')[0], k.main.split(' ')[0], `${l} ${JSON.stringify(v)}`); assert.deepEqual(r.lines.map((q) => q[1]), k.lines.map((q) => q[1])); assert.doesNotMatch(JSON.stringify(r), /[가-힣]/); }
  }
  assert.equal(cmp('unit', { c: 'length', f: 'm', t: 'in', x: '1' }, '2026-12-07', 'en').main, '39.3701 Inch');
  assert.equal(cmp('unit', { c: 'temp', f: 'F', t: 'C', x: '212' }, '2026-12-07', 'ja').main, '100 摂氏（℃）');
});
test('1207-09 interest en·ja 세전 숫자가 ko 세전 이자와 같음, 세금 문구 없음', () => {
  const nn = (s) => s.replace(/[^\d-]/g, '');
  for (const v of [{ k: 'savings', p: '100000', n: '12', r: '3', q: 'simple' }, { k: 'deposit', p: '10000000', n: '12', r: '3.5', q: 'simple' }, { k: 'deposit', p: '10000000', n: '12', r: '3', q: 'monthly' }, { k: 'savings', p: '300000', n: '24', r: '4', q: 'monthly' }]) {
    const k = cmp('interest', { ...v, t: 'none' }, '2026-12-07', 'ko');
    for (const l of ['en', 'ja']) { const r = cmp('interest', v, '2026-12-07', l); assert.equal(nn(r.lines[0][1]), nn(k.lines[0][1])); assert.equal(nn(r.lines[1][1]), nn(k.lines[1][1]), `${l} ${JSON.stringify(v)}`); assert.equal(nn(r.main), nn(k.main)); assert.doesNotMatch(JSON.stringify(r), /[가-힣]|15\.4/); }
  }
  assert.equal(cmp('interest', { k: 'savings', p: '100000', n: '12', r: '3', q: 'simple' }, '2026-12-07', 'en').lines[1][1], '19,500');
  assert.equal(cmp('interest', { k: 'deposit', p: '10000000', n: '12', r: '3', q: 'monthly' }, '2026-12-07', 'ja').lines[1][1], '304,159');
  for (const l of ['en', 'ja']) assert.doesNotMatch(rd(`${l}/calc/interest/index.html`), /15\.4/);
});

// 1207-21: percent·unit es·pt-br 4페이지
test('1207-21 es·pt-br percent·unit: 200, title·H1·FAQ 일치, hreflang 양방향, 숫자 ko와 일치', () => {
  for (const [l, og] of [['es', 'es_ES'], ['pt-br', 'pt_BR']]) {
    for (const [sl, T] of [['percent', PERCENT_LOC], ['unit', UNIT_LOC]]) {
      const h = rd(`${l}/calc/${sl}/index.html`), t = T[l];
      assert.match(h, new RegExp(`<html lang="${l}">`));
      assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
      assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
      assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
      assert.ok(!/[가-힣]/.test(h.replace(/한국어 \(ko\)/g, '')), 'no hangul');
      const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
      assert.equal(faq.mainEntity.length, 3);
      for (const [i, [q]] of t.faq.entries()) assert.equal(faq.mainEntity[i].name, q);
      for (const h2 of ['ko', 'en', 'ja', 'es', 'pt-br']) assert.ok(h.includes(`hreflang="${h2}"`), `${l}/${sl} hreflang ${h2}`);
      assert.ok(h.includes('hreflang="x-default" href="https://www.playtoday.cloud/calc/'));
      for (const o of ['calc', 'en/calc', 'ja/calc', 'es/calc', 'pt-br/calc']) assert.ok(rd(`${o === 'calc' ? 'calc' : o}/${sl}/index.html`).includes(`hreflang="${l}" href="https://www.playtoday.cloud/${l}/calc/${sl}/"`), `${o}/${sl} -> ${l}`);
    }
  }
  assert.equal(compute('percent', { m: 'of', a: '200', b: '15' }, '2026-12-07', 'es').main, compute('percent', { m: 'of', a: '200', b: '15' }, '2026-12-07', 'ko').main);
  assert.equal(compute('unit', { c: 'length', x: '1', f: 'in', t: 'cm' }, '2026-12-07', 'pt-br').main.split(' ')[0], compute('unit', { c: 'length', x: '1', f: 'in', t: 'cm' }, '2026-12-07', 'ko').main.split(' ')[0]);
});

// 1208-09: discount·interest es·pt-br 4페이지
test('1208-09 es·pt-br discount·interest: title·H1·FAQ 일치, hreflang 6언어 양방향, 한글 없음, 숫자 ko와 일치', () => {
  for (const [l, og] of [['es', 'es_ES'], ['pt-br', 'pt_BR']]) {
    for (const [sl, T] of [['discount', DISCOUNT_LOC], ['interest', INTEREST_LOC]]) {
      const h = rd(`${l}/calc/${sl}/index.html`), t = T[l];
      assert.match(h, new RegExp(`<html lang="${l}">`));
      assert.equal(/<title>([^<]+)<\/title>/.exec(h)[1].replace(/&amp;/g, '&'), t.title);
      assert.equal(/<h1>([^<]+)<\/h1>/.exec(h)[1], t.name);
      assert.ok(h.includes(`<meta property="og:locale" content="${og}">`));
      assert.ok(!/[가-힣]/.test(h.replace(/한국어 \(ko\)/g, '')), 'no hangul');
      const faq = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(h)[1])['@graph'].find((x) => x['@type'] === 'FAQPage');
      assert.equal(faq.mainEntity.length, 3);
      for (const [i, [q]] of t.faq.entries()) assert.equal(faq.mainEntity[i].name, q);
      for (const h2 of ['ko', 'en', 'ja', 'es', 'pt-br']) assert.ok(h.includes(`hreflang="${h2}"`), `${l}/${sl} hreflang ${h2}`);
      for (const o of ['calc', 'en/calc', 'ja/calc', 'es/calc', 'pt-br/calc']) assert.ok(rd(`${o}/${sl}/index.html`).includes(`hreflang="${l}" href="https://www.playtoday.cloud/${l}/calc/${sl}/"`), `${o}/${sl} -> ${l}`);
    }
  }
  const sm = rd('sitemap.xml');
  for (const l of ['es', 'pt-br']) for (const sl of ['discount', 'interest']) assert.ok(sm.includes(`<loc>https://www.playtoday.cloud/${l}/calc/${sl}/</loc>`));
  const nn = (s) => s.replace(/[^\d-]/g, '');
  for (const l of ['es', 'pt-br']) {
    assert.equal(nn(compute('discount', { m: 'rate', p: '100', r: '20', r2: '10' }, '2026-12-08', l).main), '72');
    assert.equal(nn(compute('discount', { m: 'rate', p: '39900', r: '30' }, '2026-12-08', l).main), nn(compute('discount', { m: 'rate', p: '39900', r: '30' }, '2026-12-08', 'en').main));
    assert.equal(compute('interest', { k: 'deposit', p: '10000000', n: '12', r: '3', q: 'monthly' }, '2026-12-08', l).lines[1][1], '304,159');
    assert.equal(compute('interest', { k: 'savings', p: '100000', n: '12', r: '3', q: 'simple' }, '2026-12-08', l).lines[1][1], '19,500');
  }
});

// ---------- 1208-21: date·vat es·pt-br 4페이지 ----------
import { VAT_LOC as VL21, DATE_LOC as DL21 } from '../scripts/build-calc.mjs';
test('1208-21 es·pt-br date·vat: lang·canonical, title·H1·FAQ 일치, 한글 없음, hreflang 6언어', () => {
  for (const l of ['es', 'pt-br']) for (const [s, T] of [['date', DL21], ['vat', VL21]]) {
    const h = rd(`${l}/calc/${s}/index.html`), t = T[l];
    assert.ok(h.includes(`<html lang="${l}"`), `${l} ${s} lang`);
    assert.ok(h.includes(`<link rel="canonical" href="https://www.playtoday.cloud/${l}/calc/${s}/">`));
    assert.ok(h.includes(`<title>${t.title}</title>`));
    assert.ok(h.includes(`<h1>${t.name}</h1>`));
    assert.equal(t.faq.length, 3);
    for (const [q] of t.faq) { assert.ok(h.includes(`<h3>${q}</h3>`)); assert.ok(h.includes(JSON.stringify(q).slice(1, -1))); }
    for (const [hl, pre] of [['ko', ''], ['en', 'en/'], ['ja', 'ja/'], ['es', 'es/'], ['pt-br', 'pt-br/'], ['x-default', '']]) assert.ok(h.includes(`hreflang="${hl}" href="https://www.playtoday.cloud/${pre}calc/${s}/">`), `${l} ${s} ${hl}`);
    assert.doesNotMatch(h.replace(/<a href="[^"]*">[^<]*\(ko\)<\/a>/g, ''), /[가-힣]/, `${l} ${s} 한글`);
  }
  for (const s of ['date', 'vat']) for (const p of [`calc/${s}`, `en/calc/${s}`, `ja/calc/${s}`]) assert.ok(rd(`${p}/index.html`).includes(`hreflang="es" href="https://www.playtoday.cloud/es/calc/${s}/"`), `${p} es hreflang`);
});
test('1208-21 es·pt-br date·vat 숫자가 ko 와 같음, 한글 없음', () => {
  const d = (s) => s.replace(/\D/g, '');
  for (const l of ['es', 'pt-br']) {
    const k = cmp('date', { s: '2024-02-28', e: '2024-03-01' }, '2026-12-08', 'ko'), r = cmp('date', { s: '2024-02-28', e: '2024-03-01' }, '2026-12-08', l);
    assert.equal(d(r.main), d(k.main));
    assert.equal(cmp('date', { m: 'add', s: '2026-01-31', n: '1', u: 'month' }, '2026-12-08', l).main.slice(0, 10), '2026-02-28');
    assert.doesNotMatch(JSON.stringify(cmp('date', { m: 'add', s: '2026-01-31', n: '10', u: 'week' }, '2026-12-08', l)), /[가-힣]/);
    const kv = cmp('vat', { m: 'total', x: '11000' }, '2026-12-08', 'ko'), v = cmp('vat', { m: 'total', x: '110', r: '10' }, '2026-12-08', l);
    assert.equal(d(v.main), d(kv.main).slice(0, 3) + '00'); assert.doesNotMatch(JSON.stringify(v), /[가-힣]/);
    assert.equal(d(cmp('vat', { m: 'total', x: '100', r: '10' }, '2026-12-08', l).lines[0][1]), '9091');
  }
});
