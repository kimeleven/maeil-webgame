// 오늘 계산기 10종 순수 계산 (t_61344aaa). 브라우저(ESM)·빌드·시험에서 같이 쓴다. DOM 없음.
// 해마다 바뀌는 값은 RATES 한 곳에만 둔다 (빌드가 /calc/rates.json 으로도 내보낸다).
export const RATES = {
  minWage: { year: 2026, hourly: 10320, source: '고용노동부 2026년 적용 최저임금 고시', asOf: '2026-01-01' },
  vat: { rate: 0.1, source: '부가가치세법 제30조(세율 10%)', asOf: '2026-01-01' },
  interestTax: { normal: 0.154, source: '소득세 14% + 지방소득세 1.4%', asOf: '2026-01-01' },
};
export const SLUGS = ['percent', 'date', 'dday', 'pyeong', 'age', 'wage', 'vat', 'discount', 'unit', 'interest'];

// ---------- 공통 ----------
export const num = (v) => { if (typeof v === 'number') return v; const s = String(v ?? '').replace(/[,\s원%]/g, ''); if (s === '' || s === '-' || s === '.') return NaN; return Number(s); };
export const ok = (...xs) => xs.every((x) => Number.isFinite(x));
export const round = (x, d = 2) => { const p = 10 ** d; return Math.round((x + Math.sign(x) * Number.EPSILON) * p) / p; };
export function fmt(x, d = 2) { if (!Number.isFinite(x)) return '-'; const r = round(x, d); return r.toLocaleString('ko-KR', { maximumFractionDigits: d }); }
export const won = (x) => `${Math.trunc(x).toLocaleString('ko-KR')}원`;
export function kstToday(now = Date.now()) { return new Date(now + 9 * 3600e3).toISOString().slice(0, 10); }
const D = /^(\d{4})-(\d{2})-(\d{2})$/;
export function parseDate(s) { const m = D.exec(String(s || '')); if (!m) return null; const t = Date.UTC(+m[1], +m[2] - 1, +m[3]); const d = new Date(t); return d.getUTCDate() === +m[3] && d.getUTCMonth() === +m[2] - 1 ? t : null; }
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const WD = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ja: ['日', '月', '火', '水', '木', '金', '土'], es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], 'pt-br': ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] };
export const weekday = (s, lang = 'ko') => { const t = parseDate(s); return t == null ? '' : (WD[lang] || WD.ko)[new Date(t).getUTCDay()]; };
export const withWd = (s, lang = 'ko') => `${s} (${weekday(s, lang)})`;
// 1215-09: n=1 단수형 보정. 렌더된 문장에서 "1 days"(en)·"1 días"(es)·"1 dias"(pt-br)와 Faltan/Faltam 1 → Falta 1.
export const fixOne = (s) => String(s)
  .replace(/\b([Ff]alta)n 1 días\b/g, '$1 1 día').replace(/\b([Ff]alta)m 1 dias\b/g, '$1 1 dia')
  .replace(/\b1 days\b/g, '1 day').replace(/\b1 días\b/g, '1 día').replace(/\b1 dias\b/g, '1 dia');
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400e3);
export const addDays = (s, n) => iso(parseDate(s) + n * 86400e3);
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const mdays = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
// 개월 더하기: 말일 보정 (1/31 + 1개월 = 2/28 또는 2/29)
export function addMonths(s, n) {
  const d = new Date(parseDate(s)); let y = d.getUTCFullYear(), m = d.getUTCMonth() + n; const day = d.getUTCDate();
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return iso(Date.UTC(y, m, Math.min(day, mdays(y, m))));
}
// a→b 를 '개월 + 일' 로 (a<=b)
export function monthsDays(a, b) {
  let lo = 0, hi = 12 * 300;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (parseDate(addMonths(a, mid)) <= parseDate(b)) lo = mid; else hi = mid - 1; }
  return { months: lo, days: daysBetween(addMonths(a, lo), b) };
}

// ---------- 1. 퍼센트 ----------
export function percent(mode, a, b) {
  a = num(a); b = num(b); if (!ok(a, b)) return null;
  if (mode === 'of') return { value: (a * b) / 100, text: `${fmt(a)}의 ${fmt(b)}% = ${fmt((a * b) / 100, 4)}` };
  if (mode === 'ratio') { if (b === 0) return null; const v = (a / b) * 100; return { value: v, text: `${fmt(a)}은(는) ${fmt(b)}의 ${fmt(v, 4)}%` }; }
  if (mode === 'change') { if (a === 0) return null; const v = ((b - a) / Math.abs(a)) * 100; return { value: v, text: `${fmt(a)} → ${fmt(b)} : ${v >= 0 ? '+' : ''}${fmt(v, 4)}% ${v >= 0 ? '증가' : '감소'}` }; }
  if (mode === 'apply') { const up = a * (1 + b / 100), down = a * (1 - b / 100); return { value: up, down, text: `${fmt(a)}에서 ${fmt(b)}% 증가 = ${fmt(up, 4)} / 감소 = ${fmt(down, 4)}` }; }
  return null;
}

// ---------- 2. 날짜 ----------
export function dateDiff(a, b, inclusive) {
  if (parseDate(a) == null || parseDate(b) == null) return null;
  const neg = parseDate(b) < parseDate(a); const [x, y] = neg ? [b, a] : [a, b];
  const days = daysBetween(x, y) + (inclusive ? 1 : 0);
  const md = monthsDays(x, inclusive ? addDays(y, 1) : y);
  return { days: neg ? -days : days, weeks: Math.floor(days / 7), rest: days % 7, months: md.months, mdays: md.days };
}
export function dateAdd(base, n, unit) {
  n = num(n); if (parseDate(base) == null || !Number.isInteger(n)) return null;
  let out; // 범위 밖(서기 1~9999년 밖)이면 toISOString 이 던지거나 +YYYYYY 형식 → null (t_54d54a22 D2)
  try { out = unit === 'month' ? addMonths(base, n) : unit === 'year' ? addMonths(base, n * 12) : addDays(base, unit === 'week' ? n * 7 : n); } catch (e) { return null; }
  if (parseDate(out) == null) return null;
  return { date: out, wd: weekday(out) };
}

// ---------- 3. D-day ----------
export function dday(base, target) {
  if (parseDate(base) == null || parseDate(target) == null) return null;
  const n = daysBetween(base, target);
  return { n, label: n > 0 ? `D-${n}` : n === 0 ? 'D-day' : `D+${-n}` };
}
// 크리스마스 카운트다운 (t_342fb939): 오늘(KST) 기준 올해 12/25까지, 지났으면 내년 12/25. n=0 이면 당일.
// 1231-09: 연 진행률 (KST 오늘 기준). day=올해 N번째 날, total=365|366, left=다음 1/1까지 남은 날, pct=day/total (소수 1자리)
export function yearProgress(today = kstToday()) {
  if (parseDate(today) == null) return null;
  const y = +today.slice(0, 4), day = daysBetween(`${y}-01-01`, today) + 1, total = daysBetween(`${y}-01-01`, `${y + 1}-01-01`);
  return { year: y, day, total, left: total - day + 1, pct: Math.round(day / total * 1000) / 10, leap: total === 366 };
}
export function xmasCountdown(today = kstToday()) {
  if (parseDate(today) == null) return null;
  const y = +today.slice(0, 4); let target = `${y}-12-25`, n = daysBetween(today, target), next = false;
  if (n < 0) { target = `${y + 1}-12-25`; n = daysBetween(today, target); next = true; }
  return { n, target, next, d100: addDays(target, -100), d90: addDays(target, -90) };
}
// 'N일 후/전' 날짜 블록 (1127-09): 오늘+N일, 크리스마스 기준 N일 전. 12/25 이후엔 다음해 크리스마스 기준.
export const DAYCALC_PLUS = [14, 30, 45, 60, 90, 100, 120, 150, 180, 200, 365]; // 1128-09: 인접 롱테일 N 확장
export const DAYCALC_BEFORE = [50, 30, 14, 7];
export function dayCalc(today = kstToday()) {
  const x = xmasCountdown(today); if (!x) return null;
  return { plus: DAYCALC_PLUS.map((n) => ({ n, date: addDays(today, n) })), before: DAYCALC_BEFORE.map((n) => ({ n, date: addDays(x.target, -n) })), target: x.target };
}
// 'N일 후' 입력형 (1127-21): N은 1~999 정수만. 오늘(KST)+N일 날짜와 크리스마스까지 D-n(없으면 null).
export function customDays(today, n) {
  const k = Number(n); if (!Number.isInteger(k) || k < 1 || k > 999 || parseDate(today) == null) return null;
  const date = addDays(today, k), x = xmasCountdown(today);
  return { n: k, date, wd: weekday(date), dday: x ? x.n : null };
}
// 1128-21: 인접 D-day (크리스마스 이브·연말·새해·설날). 지난 날짜는 다음 해(설날은 다음 설날)로 센다.
export const NEAR_DAYS = [{ k: 'eve', md: '12-24' }, { k: 'xmas', md: '12-25' }, { k: 'eoy', md: '12-31' }, { k: 'ny', md: '01-01' }, { k: 'seol', list: ['2027-02-06', '2028-01-26', '2029-02-13'] }];
export function nearDays(today = kstToday()) {
  if (parseDate(today) == null) return null;
  const y = +today.slice(0, 4);
  return NEAR_DAYS.map((t) => {
    let date;
    if (t.list) date = t.list.find((d) => daysBetween(today, d) >= 0) || null;
    else { date = `${y}-${t.md}`; if (daysBetween(today, date) < 0) date = `${y + 1}-${t.md}`; }
    return { k: t.k, date, n: date ? daysBetween(today, date) : null };
  });
}
export function fmtDate(iso, X, withYear) {
  const [y, m, d] = iso.split('-').map(Number);
  return (withYear ? X.fmtY : X.fmt).replace('{y}', y).replace('{m}', X.months[m - 1]).replace('{d}', d);
}
// 기념일: 시작일을 1일로 센다 (사귄 날 = 1일 → 100일 = 시작일 + 99일)
export const ANNIV = [100, 200, 300, 365, 500, 1000, 2000, 3000];
export function anniversaries(start, today, lang = 'ko') {
  if (parseDate(start) == null) return null;
  const [dl, yl] = { en: [(d) => `Day ${d}`, '1st anniversary'], ja: [(d) => `${d}日`, '1周年'] }[lang] || [(d) => `${d}일`, '1주년'];
  return ANNIV.map((d) => { const date = d === 365 ? addMonths(start, 12) : addDays(start, d - 1); return { label: d === 365 ? yl : dl(d), date, wd: weekday(date, lang), left: today ? daysBetween(today, date) : null }; });
}
export const dayCount = (start, today) => (parseDate(start) == null || parseDate(today) == null ? null : daysBetween(start, today) + 1);

// ---------- 4. 평수 ----------
export const M2_PER_PY = 400 / 121; // 1평 = 3.3058㎡
export const pyToM2 = (p) => num(p) * M2_PER_PY;
export const m2ToPy = (m) => num(m) / M2_PER_PY;

// ---------- 5. 만 나이 ----------
const ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
export const zodiac = (y) => ZODIAC[(((y - 4) % 12) + 12) % 12];
// 2/29 생은 평년에 3/1 을 생일로 본다 (민법 관행)
function birthdayIn(birth, y) { const [, m, d] = birth.split('-').map(Number); if (m === 2 && d === 29 && !isLeap(y)) return `${y}-03-01`; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
export function age(birth, ref) {
  const tb = parseDate(birth), tr = parseDate(ref); if (tb == null || tr == null || tr < tb) return null;
  const by = +birth.slice(0, 4), ry = +ref.slice(0, 4);
  const had = parseDate(birthdayIn(birth, ry)) <= tr;
  const man = ry - by - (had ? 0 : 1);
  const next = birthdayIn(birth, had ? ry + 1 : ry);
  const nb = daysBetween(ref, next);
  return { man, year: ry - by, zodiac: zodiac(by), next, toNext: nb };
}

// ---------- 6. 시급 ----------
// 주휴시간 = 주 15시간 이상일 때 주 근로시간/40×8 (최대 8). 월 환산 = (주 근로 + 주휴) × 365/7/12, 반올림 (40시간 → 209)
export function monthHours(weekly, holiday = true) {
  weekly = num(weekly); if (!ok(weekly) || weekly <= 0) return NaN;
  const hol = holiday && weekly >= 15 ? Math.min(8, (weekly / 40) * 8) : 0;
  return Math.round(((weekly + hol) * 365) / 7 / 12);
}
export function wage(hourly, weekly = 40, holiday = true) {
  hourly = num(hourly); const h = monthHours(weekly, holiday); if (!ok(hourly, h)) return null;
  const monthly = Math.round(hourly * h);
  return { hours: h, monthly, annual: monthly * 12, belowMin: hourly < RATES.minWage.hourly };
}

// ---------- 7. 부가세 ----------
export function vat(mode, amount, ratePct = RATES.vat.rate * 100, dec = 0) {
  const a = num(amount), rp = num(ratePct); if (!ok(a, rp) || a < 0 || rp < 0 || rp > 100) return null;
  const r = ratePct === RATES.vat.rate * 100 ? RATES.vat.rate : rp / 100, k = 10 ** dec, A = dec ? Math.round(a * k) : Math.trunc(a);
  if (mode === 'supply') { const tax = Math.floor(A * r + 1e-9); return { supply: A / k, tax: tax / k, total: (A + tax) / k }; }
  const supply = Math.round(A / (1 + r)); return { supply: supply / k, tax: (A - supply) / k, total: A / k };
}
// 부가세 계산기 en·ja 문구 (1205-21). 계산은 ko 와 같은 vat(): en 은 소수 2자리(센트), ja 는 정수(엔).
const nf = (lang, dec) => (n) => n.toLocaleString({ ja: 'ja-JP', es: 'es-ES', 'pt-br': 'pt-BR' }[lang] || 'en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const VAT_TX = {
  en: { dec: 2, defX: '110', fmt: nf('en', 2), net: 'Net price (excl. VAT)', tax: (r) => `VAT (${r}%)`, gross: 'Gross price (incl. VAT)', main: { total: 'net', supply: 'gross' }, f1: (a, r, t, s) => `${a} ÷ (1 + ${r}%) = ${s} (rounded), VAT = gross − net = ${t}`, f2: (a, r, t) => `${a} × ${r}% = ${t} (rounded down)` },
  ja: { dec: 0, defX: '1100', fmt: nf('ja', 0), net: '税抜金額', tax: (r) => `消費税（${r}%）`, gross: '税込金額', main: { total: 'net', supply: 'gross' }, f1: (a, r, t, s) => `${a} ÷ (1 + ${r}%) = ${s}（四捨五入）、消費税 = 税込 − 税抜 = ${t}`, f2: (a, r, t) => `${a} × ${r}% = ${t}（切り捨て）` },
  es: { dec: 2, defX: '110', fmt: nf('es', 2), net: 'Base (sin IVA)', tax: (r) => `IVA (${r}%)`, gross: 'Precio final (con IVA)', main: { total: 'net', supply: 'gross' }, f1: (a, r, t, s) => `${a} ÷ (1 + ${r}%) = ${s} (redondeado), IVA = final − base = ${t}`, f2: (a, r, t) => `${a} × ${r}% = ${t} (redondeado hacia abajo)` },
  'pt-br': { dec: 2, defX: '110', fmt: nf('pt-br', 2), net: 'Valor líquido (sem imposto)', tax: (r) => `Imposto (${r}%)`, gross: 'Preço final (com imposto)', main: { total: 'net', supply: 'gross' }, f1: (a, r, t, s) => `${a} ÷ (1 + ${r}%) = ${s} (arredondado), imposto = final − líquido = ${t}`, f2: (a, r, t) => `${a} × ${r}% = ${t} (arredondado para baixo)` },
};
// ---------- 8. 할인율 ----------
export function discount(price, rates) {
  price = num(price); const rs = (Array.isArray(rates) ? rates : [rates]).map(num).filter((x) => Number.isFinite(x));
  if (!ok(price) || !rs.length || rs.some((x) => x < 0 || x > 100)) return null;
  const k = rs.reduce((p, x) => p * (1 - x / 100), 1); const sale = Math.round(price * k);
  return { sale, off: price - sale, rate: round((1 - k) * 100, 4) };
}
export function discountRate(price, sale) {
  price = num(price); sale = num(sale); if (!ok(price, sale) || price <= 0) return null;
  return { rate: round(((price - sale) / price) * 100, 2), off: price - sale };
}

// ---------- 9. 단위 ----------
export const UNITS = {
  length: { name: '길이', base: 'm', u: { mm: ['밀리미터', 0.001], cm: ['센티미터', 0.01], m: ['미터', 1], km: ['킬로미터', 1000], in: ['인치', 0.0254], ft: ['피트', 0.3048], yd: ['야드', 0.9144], mi: ['마일', 1609.344], ja: ['자(척)', 10 / 33] } },
  weight: { name: '무게', base: 'kg', u: { g: ['그램', 0.001], kg: ['킬로그램', 1], t: ['톤', 1000], oz: ['온스', 0.028349523125], lb: ['파운드', 0.45359237], geun: ['근(600g)', 0.6], don: ['돈(3.75g)', 0.00375] } },
  area: { name: '넓이', base: 'm2', u: { m2: ['제곱미터(㎡)', 1], py: ['평', 400 / 121], km2: ['제곱킬로미터', 1e6], ha: ['헥타르', 1e4], a: ['아르', 100], ft2: ['제곱피트', 0.09290304], ac: ['에이커', 4046.8564224] } },
  temp: { name: '온도', base: 'C', u: { C: ['섭씨(℃)'], F: ['화씨(℉)'], K: ['켈빈(K)'] } },
  volume: { name: '부피', base: 'L', u: { ml: ['밀리리터', 0.001], L: ['리터', 1], m3: ['세제곱미터', 1000], gal: ['미국 갤런', 3.785411784], floz: ['미국 액량온스', 0.0295735295625], cup: ['컵(200ml)', 0.2], doe: ['되(1.8L)', 1.8] } },
};
export function convert(cat, from, to, v) {
  v = num(v); const c = UNITS[cat]; if (!c || !c.u[from] || !c.u[to] || !ok(v)) return null;
  if (cat === 'temp') { const C = from === 'C' ? v : from === 'F' ? ((v - 32) * 5) / 9 : v - 273.15; return to === 'C' ? C : to === 'F' ? (C * 9) / 5 + 32 : C + 273.15; }
  return (v * c.u[from][1]) / c.u[to][1];
}

// ---------- 10. 이자 ----------
// kind: deposit(예금, 원금 일시) | savings(적금, 매월 납입). method: simple | monthly(월복리). 이자·세금 원 미만 절사.
export function interest(kind, amount, months, ratePct, method = 'simple', tax = 'normal') {
  const P = num(amount), n = num(months), r = num(ratePct) / 100; if (!ok(P, n, r) || P < 0 || n <= 0 || !Number.isInteger(n) || r < 0) return null;
  const i = r / 12; let principal, gross;
  if (kind === 'deposit') { principal = P; gross = method === 'monthly' ? P * ((1 + i) ** n - 1) : P * r * (n / 12); }
  else { principal = P * n; gross = method === 'monthly' ? Array.from({ length: n }, (_, k) => P * ((1 + i) ** (n - k) - 1)).reduce((a, b) => a + b, 0) : (P * (n * (n + 1)) / 2) * i; }
  gross = Math.floor(gross + 1e-6); const t = tax === 'none' ? 0 : Math.floor(gross * RATES.interestTax.normal);
  return { principal, gross, tax: t, net: gross - t, total: principal + gross - t };
}

// ---------- 페이지 공통: slug + 입력값(문자열 맵) → 결과 줄 ----------
// 반환 { main, lines:[[라벨,값]], formula, mode } | null. UI·빌드(SSR 미리보기)·시험이 함께 쓴다.
// D-day 계산기 en·ja 문구 (1204-09). 계산은 ko 와 같고 글자만 다르다.
export const DDAY_TX = {
  ko: { base: '기준일', target: '목표일', days: (n) => `${n}일`, today: (n) => `오늘 ${n.toLocaleString('ko-KR')}일째`, until: (n) => `시작까지 ${n}일`, past: '지남', one: (s) => `${s}을 1일로 세요` },
  en: { base: 'Start date', target: 'Target date', days: (n) => `${n} day${Math.abs(n) === 1 ? '' : 's'}`, today: (n) => `Day ${n.toLocaleString('en-US')} today`, until: (n) => `Starts in ${n} day${n === 1 ? '' : 's'}`, past: 'Passed', one: (s) => `${s} counts as day 1` },
  ja: { base: '基準日', target: '目標日', days: (n) => `${n}日`, today: (n) => `今日で${n.toLocaleString('ja-JP')}日目`, until: (n) => `開始まであと${n}日`, past: '経過', one: (s) => `${s}を1日目として数えます` },
};
// 만 나이 계산기 en·ja 문구 (1204-21). 계산은 ko 와 같고 글자만 다르다. 띠는 zodiac() 의 ko 이름을 키로 매핑.
const ZEN = { 쥐: 'Rat', 소: 'Ox', 호랑이: 'Tiger', 토끼: 'Rabbit', 용: 'Dragon', 뱀: 'Snake', 말: 'Horse', 양: 'Goat', 원숭이: 'Monkey', 닭: 'Rooster', 개: 'Dog', 돼지: 'Pig' };
const ZJA = { 쥐: '子', 소: '丑', 호랑이: '寅', 토끼: '卯', 용: '辰', 뱀: '巳', 말: '午', 양: '未', 원숭이: '申', 닭: '酉', 개: '戌', 돼지: '亥' };
export const AGE_TX = {
  en: { main: (n) => `Age ${n}`, year: 'Korean year-age', yr: (n) => `${n}`, zodiac: 'Zodiac animal', zd: (z) => `Year of the ${ZEN[z]}`, next: 'Next birthday', formula: (ref, passed) => `As of ${ref}, birthday this year ${passed ? 'passed' : 'not yet'}` },
  ja: { main: (n) => `満${n}歳`, year: '数え年', yr: (n) => `${n}歳`, zodiac: '干支', zd: (z) => `${ZJA[z]}年`, next: '次の誕生日', formula: (ref, passed) => `${ref}時点、今年の誕生日は${passed ? '経過済み' : 'まだ'}` },
};
// 날짜 계산기 en·ja 문구 (1205-09). 계산은 ko 와 같고 글자만 다르다.
const pl = (n, w) => `${n.toLocaleString('en-US')} ${w}${Math.abs(n) === 1 ? '' : 's'}`;
export const DATE_TX = {
  en: { days: (n) => pl(n, 'day'), wk: 'Weeks + days', wkv: (w, r) => `${pl(w, 'week')} ${pl(r, 'day')}`, mo: 'Months + days', mov: (m, d) => `${pl(m, 'month')} ${pl(d, 'day')}`, start: 'Start', end: 'End', inc: ' (first day included)', base: 'Base date', unit: (u, n) => ` ${u}${Math.abs(n) === 1 ? '' : 's'}` },
  ja: { days: (n) => `${n.toLocaleString('ja-JP')}日`, wk: '週＋日', wkv: (w, r) => `${w}週間${r}日`, mo: 'か月＋日', mov: (m, d) => `${m}か月${d}日`, start: '開始', end: '終了', inc: '（初日を含む）', base: '基準日', unit: (u) => ({ day: '日', week: '週間', month: 'か月', year: '年' }[u] || '日') },
  es: { days: (n) => `${n.toLocaleString('es-ES')} ${Math.abs(n) === 1 ? 'día' : 'días'}`, wk: 'Semanas + días', wkv: (w, r) => `${w} ${Math.abs(w) === 1 ? 'semana' : 'semanas'} ${r} ${Math.abs(r) === 1 ? 'día' : 'días'}`, mo: 'Meses + días', mov: (m, d) => `${m} ${Math.abs(m) === 1 ? 'mes' : 'meses'} ${d} ${Math.abs(d) === 1 ? 'día' : 'días'}`, start: 'Inicio', end: 'Fin', inc: ' (primer día incluido)', base: 'Fecha base', unit: (u, n) => ' ' + ({ day: ['día', 'días'], week: ['semana', 'semanas'], month: ['mes', 'meses'], year: ['año', 'años'] }[u] || ['día', 'días'])[Math.abs(n) === 1 ? 0 : 1] },
  'pt-br': { days: (n) => `${n.toLocaleString('pt-BR')} ${Math.abs(n) === 1 ? 'dia' : 'dias'}`, wk: 'Semanas + dias', wkv: (w, r) => `${w} ${Math.abs(w) === 1 ? 'semana' : 'semanas'} ${r} ${Math.abs(r) === 1 ? 'dia' : 'dias'}`, mo: 'Meses + dias', mov: (m, d) => `${m} ${Math.abs(m) === 1 ? 'mês' : 'meses'} ${d} ${Math.abs(d) === 1 ? 'dia' : 'dias'}`, start: 'Início', end: 'Fim', inc: ' (primeiro dia incluído)', base: 'Data base', unit: (u, n) => ' ' + ({ day: ['dia', 'dias'], week: ['semana', 'semanas'], month: ['mês', 'meses'], year: ['ano', 'anos'] }[u] || ['dia', 'dias'])[Math.abs(n) === 1 ? 0 : 1] },
};
// 퍼센트 계산기 en·ja 문구 (1206-09). 계산은 ko 와 같은 percent(), 글자만 다르다.
const pf = (lang) => (n) => (Number.isFinite(n) ? Math.round(n * 1e4) / 1e4 : NaN).toLocaleString(lang === 'ja' ? 'ja-JP' : 'en-US', { maximumFractionDigits: 4 });
export const PCT_TX = {
  en: { fmt: pf('en'), of: (a, b, v) => `${b}% of ${a} = ${v}`, ratio: (a, b, v) => `${a} is ${v}% of ${b}`, change: (a, b, v, up) => `${a} → ${b}: ${up ? '+' : ''}${v}% ${up ? 'increase' : 'decrease'}`, apply: (a, b, u, d) => `${a} +${b}% = ${u} / −${b}% = ${d}`, inc: 'Increase', dec: 'Decrease' },
  ja: { fmt: pf('ja'), of: (a, b, v) => `${a}の${b}％ = ${v}`, ratio: (a, b, v) => `${a}は${b}の${v}％`, change: (a, b, v, up) => `${a} → ${b}：${up ? '+' : ''}${v}％ ${up ? '増加' : '減少'}`, apply: (a, b, u, d) => `${a}を${b}％増やすと${u}、減らすと${d}`, inc: '増加', dec: '減少' },
  es: { fmt: pf('es'), of: (a, b, v) => `${b}% de ${a} = ${v}`, ratio: (a, b, v) => `${a} es el ${v}% de ${b}`, change: (a, b, v, up) => `${a} → ${b}: ${up ? '+' : ''}${v}% ${up ? 'de aumento' : 'de reducción'}`, apply: (a, b, u, d) => `${a} +${b}% = ${u} / −${b}% = ${d}`, inc: 'Aumento', dec: 'Reducción' },
  'pt-br': { fmt: pf('pt-br'), of: (a, b, v) => `${b}% de ${a} = ${v}`, ratio: (a, b, v) => `${a} é ${v}% de ${b}`, change: (a, b, v, up) => `${a} → ${b}: ${up ? '+' : ''}${v}% de ${up ? 'aumento' : 'redução'}`, apply: (a, b, u, d) => `${a} +${b}% = ${u} / −${b}% = ${d}`, inc: 'Aumento', dec: 'Redução' },
};
// 할인 계산기 en·ja 문구 (1206-21). 계산은 ko 와 같은 discount()·discountRate(), 글자만 다르다(원 단위 반올림 동일).
const df = (lang) => (n) => Math.round(n).toLocaleString(lang === 'ja' ? 'ja-JP' : 'en-US');
const dp = (lang) => (n) => (Math.round(n * 100) / 100).toLocaleString(lang === 'ja' ? 'ja-JP' : 'en-US', { maximumFractionDigits: 2 });
export const DISC_TX = {
  en: { defP: '100', defS: '75', fmt: df('en'), pct: dp('en'), off: 'You save', real: 'Effective discount', sale: (r) => `${r} off`, f1: (p, rs, s) => `${p} × ${rs.map((x) => `(1 − ${x}%)`).join(' × ')} = ${s}`, f2: (p, s) => `(${p} − ${s}) ÷ ${p}` },
  ja: { defP: '10000', defS: '7500', fmt: df('ja'), pct: dp('ja'), off: '割引額', real: '実質の割引率', sale: (r) => `${r}％引き`, f1: (p, rs, s) => `${p} × ${rs.map((x) => `(1 − ${x}％)`).join(' × ')} = ${s}`, f2: (p, s) => `(${p} − ${s}) ÷ ${p}` },
  es: { defP: '100', defS: '75', fmt: df('es'), pct: dp('es'), off: 'Ahorras', real: 'Descuento real', sale: (r) => `${r} de descuento`, f1: (p, rs, s) => `${p} × ${rs.map((x) => `(1 − ${x}%)`).join(' × ')} = ${s}`, f2: (p, s) => `(${p} − ${s}) ÷ ${p}` },
  'pt-br': { defP: '100', defS: '75', fmt: df('pt-br'), pct: dp('pt-br'), off: 'Você economiza', real: 'Desconto real', sale: (r) => `${r} de desconto`, f1: (p, rs, s) => `${p} × ${rs.map((x) => `(1 − ${x}%)`).join(' × ')} = ${s}`, f2: (p, s) => `(${p} − ${s}) ÷ ${p}` },
};

// 단위·이자 계산기 en·ja 문구 (1207-09). 계산은 ko 와 같은 convert()·interest(), 이름·문구만 다르다. 이자는 세전만(한국 이자 과세 15.4% 문구 제외).
export const UNIT_TX = {
  en: {
    defX: '1', conv: 'Converted to other units',
    cat: { length: 'Length', weight: 'Weight', area: 'Area', temp: 'Temperature', volume: 'Volume' },
    u: { mm: 'Millimeter', cm: 'Centimeter', m: 'Meter', km: 'Kilometer', in: 'Inch', ft: 'Foot', yd: 'Yard', mi: 'Mile', ja: 'Shaku (Japanese, ≈30.3 cm)', g: 'Gram', kg: 'Kilogram', t: 'Metric ton', oz: 'Ounce', lb: 'Pound', geun: 'Geun (Korean, 600 g)', don: 'Don (Korean, 3.75 g)', m2: 'Square meter (m²)', py: 'Pyeong (Korean, ≈3.31 m²)', km2: 'Square kilometer', ha: 'Hectare', a: 'Are', ft2: 'Square foot', ac: 'Acre', C: 'Celsius (°C)', F: 'Fahrenheit (°F)', K: 'Kelvin (K)', ml: 'Milliliter', L: 'Liter', m3: 'Cubic meter', gal: 'US gallon', floz: 'US fluid ounce', cup: 'Cup (200 ml)', doe: 'Doe (Korean, 1.8 L)' },
  },
  ja: {
    defX: '1', conv: '他の単位に換算',
    cat: { length: '長さ', weight: '重さ', area: '面積', temp: '温度', volume: '体積' },
    u: { mm: 'ミリメートル', cm: 'センチメートル', m: 'メートル', km: 'キロメートル', in: 'インチ', ft: 'フィート', yd: 'ヤード', mi: 'マイル', ja: '尺（約30.3cm）', g: 'グラム', kg: 'キログラム', t: 'トン', oz: 'オンス', lb: 'ポンド', geun: '斤（韓国, 600g）', don: 'ドン（韓国, 3.75g）', m2: '平方メートル（㎡）', py: '坪（約3.31㎡）', km2: '平方キロメートル', ha: 'ヘクタール', a: 'アール', ft2: '平方フィート', ac: 'エーカー', C: '摂氏（℃）', F: '華氏（℉）', K: 'ケルビン（K）', ml: 'ミリリットル', L: 'リットル', m3: '立方メートル', gal: '米ガロン', floz: '米液量オンス', cup: 'カップ（200ml）', doe: 'ドエ（韓国, 1.8L）' },
  },
  es: {
    defX: '1', conv: 'Convertido a otras unidades',
    cat: { length: 'Longitud', weight: 'Peso', area: 'Área', temp: 'Temperatura', volume: 'Volumen' },
    u: { mm: 'Milímetro', cm: 'Centímetro', m: 'Metro', km: 'Kilómetro', in: 'Pulgada', ft: 'Pie', yd: 'Yarda', mi: 'Milla', ja: 'Shaku (japonés, ≈30,3 cm)', g: 'Gramo', kg: 'Kilogramo', t: 'Tonelada métrica', oz: 'Onza', lb: 'Libra', geun: 'Geun (coreano, 600 g)', don: 'Don (coreano, 3,75 g)', m2: 'Metro cuadrado (m²)', py: 'Pyeong (coreano, ≈3,31 m²)', km2: 'Kilómetro cuadrado', ha: 'Hectárea', a: 'Área (a)', ft2: 'Pie cuadrado', ac: 'Acre', C: 'Celsius (°C)', F: 'Fahrenheit (°F)', K: 'Kelvin (K)', ml: 'Mililitro', L: 'Litro', m3: 'Metro cúbico', gal: 'Galón estadounidense', floz: 'Onza líquida estadounidense', cup: 'Taza (200 ml)', doe: 'Doe (coreano, 1,8 L)' },
  },
  'pt-br': {
    defX: '1', conv: 'Convertido para outras unidades',
    cat: { length: 'Comprimento', weight: 'Peso', area: 'Área', temp: 'Temperatura', volume: 'Volume' },
    u: { mm: 'Milímetro', cm: 'Centímetro', m: 'Metro', km: 'Quilômetro', in: 'Polegada', ft: 'Pé', yd: 'Jarda', mi: 'Milha', ja: 'Shaku (japonês, ≈30,3 cm)', g: 'Grama', kg: 'Quilograma', t: 'Tonelada métrica', oz: 'Onça', lb: 'Libra', geun: 'Geun (coreano, 600 g)', don: 'Don (coreano, 3,75 g)', m2: 'Metro quadrado (m²)', py: 'Pyeong (coreano, ≈3,31 m²)', km2: 'Quilômetro quadrado', ha: 'Hectare', a: 'Are (a)', ft2: 'Pé quadrado', ac: 'Acre', C: 'Celsius (°C)', F: 'Fahrenheit (°F)', K: 'Kelvin (K)', ml: 'Mililitro', L: 'Litro', m3: 'Metro cúbico', gal: 'Galão americano', floz: 'Onça líquida americana', cup: 'Xícara (200 ml)', doe: 'Doe (coreano, 1,8 L)' },
  },
};
export const unitName = (cat, key, lang = 'ko') => (UNIT_TX[lang] ? UNIT_TX[lang].u[key] : UNITS[cat].u[key][0]);
export const unitCat = (cat, lang = 'ko') => (UNIT_TX[lang] ? UNIT_TX[lang].cat[cat] : UNITS[cat].name);
const wf = (lang) => (n) => Math.round(n).toLocaleString(lang === 'ja' ? 'ja-JP' : 'en-US');
export const INT_TX = {
  en: { fmt: wf('en'), kind: [['savings', 'Savings (monthly deposits)'], ['deposit', 'Deposit (lump sum)']], meth: [['simple', 'Simple interest'], ['monthly', 'Monthly compounding']], lab: { k: 'Type', p: 'Monthly deposit / principal', n: 'Term', r: 'Annual rate', q: 'Interest method' }, units: { n: 'months', r: '%' }, principal: 'Total principal', gross: 'Interest earned (before tax)', total: 'Balance at maturity (before tax)', f: (k, q, r, n) => `${k === 'deposit' ? 'Deposit' : 'Savings'}, ${q === 'monthly' ? 'monthly compounding' : 'simple interest'}, ${r}% a year, ${n} months, before tax` },
  ja: { fmt: wf('ja'), kind: [['savings', '積立（毎月入金）'], ['deposit', '預金（一括）']], meth: [['simple', '単利'], ['monthly', '月複利']], lab: { k: '種類', p: '毎月の入金額・元本', n: '期間', r: '年利', q: '利息の計算方法' }, units: { n: 'か月', r: '％' }, principal: '元本の合計', gross: '利息（税引前）', total: '満期の金額（税引前）', f: (k, q, r, n) => `${k === 'deposit' ? '預金' : '積立'}、${q === 'monthly' ? '月複利' : '単利'}、年利${r}％、${n}か月、税引前` },
  es: { fmt: wf('es'), kind: [['savings', 'Ahorro (aportes mensuales)'], ['deposit', 'Depósito (pago único)']], meth: [['simple', 'Interés simple'], ['monthly', 'Capitalización mensual']], lab: { k: 'Tipo', p: 'Aporte mensual / capital', n: 'Plazo', r: 'Tasa anual', q: 'Método de interés' }, units: { n: 'meses', r: '%' }, principal: 'Capital total aportado', gross: 'Intereses ganados (antes de impuestos)', total: 'Saldo al vencimiento (antes de impuestos)', f: (k, q, r, n) => `${k === 'deposit' ? 'Depósito' : 'Ahorro'}, ${q === 'monthly' ? 'capitalización mensual' : 'interés simple'}, ${r}% anual, ${n} meses, antes de impuestos` },
  'pt-br': { fmt: wf('pt-br'), kind: [['savings', 'Poupança (aportes mensais)'], ['deposit', 'Depósito (valor único)']], meth: [['simple', 'Juros simples'], ['monthly', 'Capitalização mensal']], lab: { k: 'Tipo', p: 'Aporte mensal / capital', n: 'Prazo', r: 'Taxa anual', q: 'Método de juros' }, units: { n: 'meses', r: '%' }, principal: 'Capital total aportado', gross: 'Juros ganhos (antes de impostos)', total: 'Saldo no vencimento (antes de impostos)', f: (k, q, r, n) => `${k === 'deposit' ? 'Depósito' : 'Poupança'}, ${q === 'monthly' ? 'capitalização mensal' : 'juros simples'}, ${r}% ao ano, ${n} meses, antes de impostos` },
};
export function compute(slug, v, today = kstToday(), lang = 'ko') {
  const g = (k, d = '') => (v[k] == null || v[k] === '' ? d : String(v[k]));
  switch (slug) {
    case 'percent': {
      const mode = g('m', 'of'), r = percent(mode, g('a', '200'), g('b', '15')); if (!r) return null;
      const P = PCT_TX[lang];
      if (P) {
        const f = P.fmt, A = f(num(g('a', '200'))), B = f(num(g('b', '15')));
        if (mode === 'apply') return { mode, main: f(r.value), lines: [[P.inc, f(r.value)], [P.dec, f(r.down)]], formula: P.apply(A, B, f(r.value), f(r.down)) };
        const v = f(r.value);
        return { mode, main: mode === 'ratio' || mode === 'change' ? `${mode === 'change' && r.value >= 0 ? '+' : ''}${v}%` : v, lines: [], formula: mode === 'of' ? P.of(A, B, v) : mode === 'ratio' ? P.ratio(A, B, v) : P.change(A, B, f(r.value), r.value >= 0) };
      }
      const main = mode === 'ratio' || mode === 'change' ? `${r.value >= 0 && mode === 'change' ? '+' : ''}${fmt(r.value, 4)}%` : fmt(r.value, 4);
      return { mode, main, lines: mode === 'apply' ? [['증가', fmt(r.value, 4)], ['감소', fmt(r.down, 4)]] : [], formula: r.text };
    }
    case 'date': {
      const mode = g('m', 'diff'), X = DATE_TX[lang];
      if (mode === 'add') {
        const base = g('s', today), r = dateAdd(base, g('n', '100'), g('u', 'day')); if (!r) return null;
        if (X) { const n = num(g('n', '100')), u = g('u', 'day'); return { mode, main: withWd(r.date, lang), lines: [[X.base, withWd(base, lang)]], formula: `${base} ${n >= 0 ? '+' : ''}${n}${X.unit(u, n)} = ${r.date}` }; }
        return { mode, main: withWd(r.date), lines: [['기준일', withWd(base)]], formula: `${base} ${num(g('n', '100')) >= 0 ? '+' : ''}${g('n', '100')}${{ day: '일', week: '주', month: '개월', year: '년' }[g('u', 'day')] || '일'} = ${r.date}` };
      }
      const a = g('s', today), b = g('e', today), inc = g('i') === '1', r = dateDiff(a, b, inc); if (!r) return null;
      if (X) return { mode, main: X.days(r.days), lines: [[X.wk, X.wkv(r.weeks, r.rest)], [X.mo, X.mov(r.months, r.mdays)], [X.start, withWd(a, lang)], [X.end, withWd(b, lang)]], formula: `${a} ~ ${b}${inc ? X.inc : ''}` };
      return { mode, main: `${r.days.toLocaleString('ko-KR')}일`, lines: [['주+일', `${r.weeks}주 ${r.rest}일`], ['개월+일', `${r.months}개월 ${r.mdays}일`], ['시작', withWd(a)], ['끝', withWd(b)]], formula: `${a} ~ ${b}${inc ? ' (첫날 포함)' : ''}` };
    }
    case 'dday': {
      const mode = g('m', 'dday');
      const X = DDAY_TX[lang] || DDAY_TX.ko;
      if (mode === 'anniv') { const s = g('s', today), list = anniversaries(s, today, lang); if (!list) return null; const n = dayCount(s, today); return { mode, main: n > 0 ? X.today(n) : X.until(1 - n), lines: list.map((x) => [x.label, `${withWd(x.date, lang)} ${x.left > 0 ? `D-${x.left}` : x.left === 0 ? 'D-day' : X.past}`]), formula: X.one(s) }; }
      const base = g('s', today), t = g('e', `${today.slice(0, 4)}-12-25`), r = dday(base, t); if (!r) return null;
      return { mode, main: r.label, lines: [[X.base, withWd(base, lang)], [X.target, withWd(t, lang)]], formula: `${t} - ${base} = ${X.days(r.n)}` };
    }
    case 'pyeong': {
      const mode = g('m', 'py');
      if (mode === 'm2') { const m = num(g('x', '84')); if (!ok(m)) return null; return { mode, main: `${fmt(m2ToPy(m))}평`, lines: [], formula: `${fmt(m)}㎡ × 121 ÷ 400 = ${fmt(m2ToPy(m))}평` }; }
      const p = num(g('x', '30')); if (!ok(p)) return null; return { mode, main: `${fmt(pyToM2(p))}㎡`, lines: [], formula: `${fmt(p)}평 × 400 ÷ 121 = ${fmt(pyToM2(p))}㎡` };
    }
    case 'age': {
      const b = g('b', '2000-01-01'), ref = g('r', today), r = age(b, ref); if (!r) return null;
      const A = AGE_TX[lang];
      if (A) return { mode: 'age', main: A.main(r.man), lines: [[A.year, A.yr(r.year)], [A.zodiac, A.zd(r.zodiac)], [A.next, `${withWd(r.next, lang)} D-${r.toNext}`]], formula: A.formula(ref, r.man === r.year) };
      return { mode: 'age', main: `만 ${r.man}세`, lines: [['연 나이', `${r.year}세`], ['띠', `${r.zodiac}띠`], ['다음 생일', `${withWd(r.next)} D-${r.toNext}`]], formula: `${ref} 기준, 올해 생일 ${r.man === r.year ? '지남' : '전'}` };
    }
    case 'wage': {
      const h = g('h', String(RATES.minWage.hourly)), w = g('w', '40'), hol = g('j', '1') === '1', r = wage(h, w, hol); if (!r) return null;
      return { mode: hol ? 'holiday' : 'plain', main: won(r.monthly), lines: [['월 환산 시간', `${r.hours}시간`], ['연봉(×12)', won(r.annual)], ...(r.belowMin ? [['주의', `${RATES.minWage.year} 최저시급 ${won(RATES.minWage.hourly)}보다 낮아요`]] : [])], formula: `${won(num(h))} × ${r.hours}시간 = ${won(r.monthly)}` };
    }
    case 'vat': {
      const mode = g('m', 'total'), X = VAT_TX[lang], rp = g('r', '10');
      if (X) {
        const r = vat(mode, g('x', X.defX), rp, X.dec), f = X.fmt; if (!r) return null;
        return { mode, main: mode === 'supply' ? f(r.total) : f(r.supply), lines: [[X.net, f(r.supply)], [X.tax(rp), f(r.tax)], [X.gross, f(r.total)]], formula: mode === 'supply' ? X.f2(f(r.supply), rp, f(r.tax)) : X.f1(f(r.total), rp, f(r.tax), f(r.supply)) };
      }
      const r = vat(mode, g('x', '11000')); if (!r) return null;
      return { mode, main: mode === 'supply' ? won(r.total) : won(r.supply), lines: [['공급가액', won(r.supply)], ['부가세(10%)', won(r.tax)], ['합계', won(r.total)]], formula: mode === 'supply' ? `${won(r.supply)} × 10% = ${won(r.tax)} (원 미만 버림)` : `${won(r.total)} ÷ 1.1 = ${won(r.supply)} (반올림), 부가세 = 합계 - 공급가` };
    }
    case 'discount': {
      const D = DISC_TX[lang], mode = g('m', 'rate'), p = g('p', D ? D.defP : '10000');
      if (D) {
        const f = D.fmt;
        if (mode === 'sale') { const sv = g('s', D.defS), r = discountRate(p, sv); if (!r) return null; return { mode, main: D.sale(`${D.pct(r.rate)}${lang === 'ja' ? '' : '%'}`), lines: [[D.off, f(r.off)]], formula: D.f2(f(num(p)), f(num(sv))) }; }
        const rs = [g('r', '20'), g('r2', '')].filter((x) => x !== ''), r = discount(p, rs); if (!r) return null;
        return { mode, main: f(r.sale), lines: [[D.off, f(r.off)], [D.real, `${D.pct(r.rate)}${lang === 'ja' ? '％' : '%'}`]], formula: D.f1(f(num(p)), rs, f(r.sale)) };
      }
      if (mode === 'sale') { const r = discountRate(p, g('s', '7500')); if (!r) return null; return { mode, main: `${fmt(r.rate)}% 할인`, lines: [['할인액', won(r.off)]], formula: `(${won(num(p))} - ${won(num(g('s', '7500')))}) ÷ ${won(num(p))}` }; }
      const rs = [g('r', '20'), g('r2', '')].filter((x) => x !== ''), r = discount(p, rs); if (!r) return null;
      return { mode, main: won(r.sale), lines: [['할인액', won(r.off)], ['실제 할인율', `${fmt(r.rate)}%`]], formula: `${won(num(p))} × ${rs.map((x) => `(1 - ${x}%)`).join(' × ')} = ${won(r.sale)}` };
    }
    case 'unit': {
      const c = g('c', 'length'), cat = UNITS[c]; if (!cat) return null; const keys = Object.keys(cat.u);
      const f = cat.u[g('f')] ? g('f') : keys[c === 'temp' ? 0 : 2], t = cat.u[g('t')] ? g('t') : keys[c === 'temp' ? 1 : 4], x = g('x', '1'), r = convert(c, f, t, x); if (r == null) return null;
      if (UNIT_TX[lang]) { const N = (k) => unitName(c, k, lang); return { mode: c, main: `${fmt(r, 4)} ${N(t)}`, lines: keys.filter((k) => k !== f).map((k) => [N(k), fmt(convert(c, f, k, x), 4)]), formula: `${fmt(num(x), 4)} ${N(f)} = ${fmt(r, 4)} ${N(t)}` }; }
      return { mode: c, main: `${fmt(r, 4)} ${cat.u[t][0]}`, lines: keys.filter((k) => k !== f).map((k) => [cat.u[k][0], fmt(convert(c, f, k, x), 4)]), formula: `${fmt(num(x), 4)} ${cat.u[f][0]} = ${fmt(r, 4)} ${cat.u[t][0]}` };
    }
    case 'interest': {
      const kind = g('k', 'savings'), meth = g('q', 'simple'), r = interest(kind, g('p', '300000'), g('n', '12'), g('r', '3.5'), meth, INT_TX[lang] ? 'none' : g('t', 'normal')); if (!r) return null;
      if (INT_TX[lang]) { const X = INT_TX[lang], f = X.fmt; return { mode: kind, main: f(r.principal + r.gross), lines: [[X.principal, f(r.principal)], [X.gross, f(r.gross)], [X.total, f(r.principal + r.gross)]], formula: X.f(kind, meth, g('r', '3.5'), g('n', '12')) }; }
      return { mode: kind, main: won(r.total), lines: [['원금 합계', won(r.principal)], ['세전 이자', won(r.gross)], ['이자 과세', won(r.tax)], ['세후 이자', won(r.net)]], formula: `${kind === 'deposit' ? '예금' : '적금'} ${meth === 'monthly' ? '월복리' : '단리'} 연 ${g('r', '3.5')}%, ${g('n', '12')}개월, ${g('t', 'normal') === 'none' ? '비과세' : '일반과세 15.4%'}` };
    }
  }
  return null;
}

// 홈 '오늘 계산기' 카드 미리보기 한 줄
export function todayPreview(today = kstToday()) {
  const y = today.slice(0, 4), xmas = `${y}-12-25`, n = daysBetween(today, xmas);
  return { percent: '할인·증감률 바로 계산', date: `오늘은 ${withWd(today)}`, dday: n >= 0 ? `크리스마스 D-${n}`.replace('D-0', 'D-day') : `새해 D-${daysBetween(today, `${+y + 1}-01-01`)}`, age: `올해 남은 날 ${daysBetween(today, `${y}-12-31`)}일`, pyeong: '30평 = 99.17㎡', wage: `${RATES.minWage.year} 최저시급 ${RATES.minWage.hourly.toLocaleString('ko-KR')}원` };
}
