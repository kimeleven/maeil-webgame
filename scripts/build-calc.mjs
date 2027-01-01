// 오늘 계산기 10종 (t_61344aaa, 기획 workspace/maeil-arcade-local/calc/GDD.md): /calc/ 목록 + /calc/<slug>/ 정적 HTML.
// 서버 렌더 HTML 에 title·description·H1·설명·FAQ·JSON-LD(WebApplication+FAQPage+BreadcrumbList)가 다 들어 있어 JS 없이도 읽힌다.
// 계산은 public/js/calc-core.js 하나(브라우저·빌드·시험 공용). 해마다 바뀌는 값(RATES)은 /calc/rates.json 으로도 내보낸다.
import { writeFileSync, mkdirSync } from 'node:fs';
import { compute, VAT_TX, DISC_TX, UNIT_TX, INT_TX, unitName, unitCat, RATES, SLUGS, UNITS, kstToday, dateAdd, age as calcAge, xmasCountdown, dday as calcDday, zodiac } from '../public/js/calc-core.js';

const ROOT = new URL('..', import.meta.url).pathname;
const SITE = 'https://www.playtoday.cloud';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BRAND = '오늘 계산기';
const asOf = kstToday(); // 1205-09: 빌드일(KST). 예시문 날짜·note·sitemap lastmod 가 빌드 때마다 오늘로 갱신된다 (옛 고정 예시 날짜 제거)
const KO_D = (d) => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
const JA_D = (d) => { const [y, m, dd] = d.split('-').map(Number); return `${y}年${m}月${dd}日`; };
const X_ = xmasCountdown(asOf), XLBL = calcDday(asOf, X_.target).label;
const A1 = calcAge('2000-02-29', asOf), A2 = calcAge('1990-12-01', asOf), P100 = dateAdd(asOf, 100, 'day');
const EN_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const EN_D = (d) => { const [, m, dd] = d.split('-').map(Number); return `${EN_MON[m - 1]} ${dd}`; };
const EN_WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], JA_WD = ['日', '月', '火', '水', '木', '金', '土'], ES_WD = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], PT_WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const wdi = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
export const CALC_LASTMOD = asOf;

// ---------- 입력 칸 ----------
const show = (s) => (s ? ` data-show="${s}"` : '');
const seg = (def, modes) => `<input type="hidden" name="m" value="${def}"><div class="seg" role="group" aria-label="계산 방식">${modes.map(([m, t]) => `<button type="button" class="btn" data-mode="${m}" aria-pressed="${m === def}">${esc(t)}</button>`).join('')}</div>`;
const numF = (n, label, def, s, unit = '') => `<label class="fld"${show(s)}><span>${esc(label)}</span><span class="in"><input name="${n}" inputmode="decimal" autocomplete="off" value="${esc(def)}">${unit ? `<i>${esc(unit)}</i>` : ''}</span></label>`;
const dateF = (n, label, s, def = '') => `<label class="fld"${show(s)}><span>${esc(label)}</span><span class="in"><input type="date" name="${n}"${def ? ` data-def="${def}"` : ''}></span></label>`;
const dateV = (n, label, v, s) => `<label class="fld"${show(s)}><span>${esc(label)}</span><span class="in"><input type="date" name="${n}" value="${v}"></span></label>`;
const sel = (n, label, opts, def, s) => `<label class="fld"${show(s)}><span>${esc(label)}</span><span class="in"><select name="${n}">${opts.map(([v, t]) => `<option value="${v}"${v === def ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></span></label>`;
const chk = (n, label, on, s) => `<label class="chk"${show(s)}><input type="checkbox" name="${n}"${on ? ' checked' : ''}> ${esc(label)}</label>`;
const unitOpts = (c) => Object.entries(UNITS[c].u).map(([k, [t]]) => [k, t]);
const pyTable = () => `<table class="tbl"><caption>자주 쓰는 평형</caption><thead><tr><th>평</th><th>㎡</th><th>평</th><th>㎡</th></tr></thead><tbody>${[10, 15, 20, 25, 30, 35, 40, 45, 50, 60].reduce((a, p, i, arr) => (i % 2 ? a : a + `<tr><td>${p}평</td><td>${(p * 400 / 121).toFixed(2)}㎡</td><td>${arr[i + 1]}평</td><td>${(arr[i + 1] * 400 / 121).toFixed(2)}㎡</td></tr>`), '')}</tbody></table>`;

// ---------- 종목별 글 (직접 작성, 대량 생성 아님) ----------
// 롱테일 검색 대응 섹션 (직접 쓴 설명, 값은 RATES·계산식에서 가져옴) — t_6d159b1a
const wageExtra = () => { const h = RATES.minWage.hourly, f = (n) => n.toLocaleString('ko-KR'); return `<section id="minwage-monthly"><h2>${RATES.minWage.year} 최저시급 월급 환산</h2><p>${RATES.minWage.year}년 최저시급 ${f(h)}원으로 주 40시간(주휴 포함, 월 209시간) 일하면 세전 월급은 ${f(h * 209)}원이에요. 주휴를 빼고 월 174시간만 세면 ${f(h * 174)}원이에요. 기준일과 출처는 아래에 표시했어요.</p><table class="tbl"><caption>${RATES.minWage.year} 최저시급 기준 월급 (세전)</caption><thead><tr><th>기준</th><th>월 시간</th><th>월급</th></tr></thead><tbody><tr><td>주 40시간, 주휴 포함</td><td>209시간</td><td>${f(h * 209)}원</td></tr><tr><td>주휴 제외</td><td>174시간</td><td>${f(h * 174)}원</td></tr></tbody></table></section>`; };
const ageExtra = () => `<section id="man-age-rule"><h2>만 나이 계산 규칙 (${new Date().getFullYear()}년 기준)</h2><p>만 나이는 기준 연도에서 태어난 연도를 뺀 뒤, 올해 생일이 아직 안 지났으면 1을 더 빼요. 예를 들어 12월 1일생은 11월에는 아직 생일 전이라 연도 차보다 한 살 적어요.</p><p>연 나이는 생일과 상관없이 연도 차이만 보는 방식이고, 법과 행정에서는 2023년 6월부터 만 나이를 써요. 2월 29일생은 평년에 3월 1일이 되면 한 살 더 먹는 것으로 봐요.</p></section>`;

const C = {
  percent: {
    name: '퍼센트 계산기', icon: '％', kw: '퍼센트계산기',
    title: '퍼센트 계산기 - 증감률·비율 바로 계산 | 오늘 계산기',
    desc: 'A의 B%가 얼마인지, A가 B의 몇 %인지, 증감률과 몇 % 올린 값을 숫자만 넣으면 바로 계산해요. 계산식을 함께 보여 줘서 결과를 확인하기 쉽고 설치도 필요 없어요.',
    lead: '숫자를 넣는 즉시 결과가 바뀌어요. 위에서 계산 방식을 고르세요.',
    form: () => seg('of', [['of', 'A의 B%'], ['ratio', 'A는 B의 몇 %'], ['change', '증감률'], ['apply', 'B% 올리기·내리기']]) + numF('a', 'A', '200', '', '') + numF('b', 'B', '15', ''),
    how: ['A의 B% = A × B ÷ 100', 'A는 B의 몇 % = A ÷ B × 100', '증감률 = (B - A) ÷ A × 100 (A가 이전 값, B가 바뀐 값)', 'A에서 B% 증가 = A × (1 + B÷100), 감소 = A × (1 - B÷100)'],
    ex: ['200의 15%는 30이에요.', '80에서 100으로 오르면 증감률은 +25%예요. 거꾸로 100에서 80이 되면 -20%예요.', '월급 300만 원이 5% 오르면 315만 원이에요.'],
    faq: [['증감률과 퍼센트포인트는 다른가요?', '네. 금리가 3%에서 4%가 되면 1%포인트 오른 것이고, 증감률로는 약 33.3% 오른 거예요.'], ['10% 올리고 10% 내리면 원래 값인가요?', '아니요. 100을 10% 올리면 110, 다시 10% 내리면 99라서 1% 줄어요.'], ['음수도 넣을 수 있나요?', '네. 손익처럼 음수인 값도 계산돼요. 증감률은 이전 값의 절댓값을 기준으로 나눠요.'], ['소수점은 몇 자리까지 보여 주나요?', '결과는 소수 넷째 자리까지 보여 주고, 그 아래는 반올림해요.']],
    extra: () => `<section id="percent-howto"><h2>퍼센트 구하는 법</h2><p>전체의 몇 %인지 구할 때는 부분 ÷ 전체 × 100을 해요. 어떤 수의 몇 %를 구할 때는 수 × 퍼센트 ÷ 100이에요. 오르거나 내린 비율은 (바뀐 값 - 이전 값) ÷ 이전 값 × 100이에요.</p><table class="tbl"><caption>퍼센트 공식 한눈에</caption><thead><tr><th>구하는 것</th><th>공식</th><th>예</th></tr></thead><tbody><tr><td>A의 B%</td><td>A × B ÷ 100</td><td>200의 15% = 30</td></tr><tr><td>A는 B의 몇 %</td><td>A ÷ B × 100</td><td>30은 200의 15%</td></tr><tr><td>증감률</td><td>(B - A) ÷ A × 100</td><td>80→100 = +25%</td></tr><tr><td>할인가</td><td>가격 × (1 - 할인율)</td><td>10,000원 20% 할인 = 8,000원</td></tr></tbody></table></section>`,
    rel: ['discount', 'vat', 'interest'],
  },
  date: {
    name: '날짜 계산기', icon: '📅', kw: '날짜계산기',
    title: '날짜 계산기 - 두 날짜 사이 일수·며칠 뒤 날짜 | 오늘 계산기',
    desc: '두 날짜 사이가 며칠인지 첫날 포함 여부까지 골라 계산하고, 몇 주·몇 개월인지도 보여 줘요. 오늘부터 100일 뒤가 언제이고 무슨 요일인지도 가입 없이 바로 알 수 있어요.',
    lead: '기본값은 오늘(한국 시간)이에요. 날짜를 바꾸면 바로 다시 계산돼요.',
    form: () => seg('diff', [['diff', '날짜 사이 일수'], ['add', '며칠 뒤·전']]) + dateF('s', '시작일(기준일)', '') + dateF('e', '종료일', 'diff', 'xmas') + chk('i', '첫날 포함 (+1일)', false, 'diff') + numF('n', '더할 수 (빼려면 -)', '100', 'add') + sel('u', '단위', [['day', '일'], ['week', '주'], ['month', '개월'], ['year', '년']], 'day', 'add'),
    how: ['일수 = 종료일 - 시작일. 첫날 포함이면 1일을 더해요.', '윤년(2월 29일)을 반영해요.', '개월 더하기는 말일을 맞춰요. 1월 31일 + 1개월 = 2월 28일(윤년은 29일).'],
    ex: ['2026년 1월 1일부터 12월 31일까지는 첫날 포함 365일이에요.', `${KO_D(asOf)}부터 100일 뒤는 ${KO_D(P100.date)}(${P100.wd})이에요.`, '1월 15일부터 3월 20일까지는 2개월 5일이에요.'],
    faq: [['첫날 포함은 언제 켜나요?', '근무일·투약일처럼 시작한 날도 하루로 세면 켜세요. 단순히 날짜 간격만 보려면 끄면 돼요.'], ['시간대는 어떻게 되나요?', '한국 시간(KST) 날짜 기준이에요. 시·분은 따지지 않아요.'], ['과거 날짜도 되나요?', '네. 종료일이 시작일보다 앞이면 음수 일수로 보여 줘요.']],
    rel: ['dday', 'age', 'wage'],
  },
  dday: {
    name: 'D-day 계산기', icon: '⏳', kw: '디데이계산기',
    title: 'D-day 계산기 - 디데이·100일·1000일 기념일 | 오늘 계산기',
    desc: '목표일까지 D-며칠 남았는지, 지난 날은 D+며칠인지 바로 보여 줘요. 사귄 날을 넣으면 100일·200일·1주년·1000일 기념일 날짜와 요일까지 한 번에 나와요.',
    lead: '시험·여행·기념일까지 며칠 남았는지 확인하세요. 기본 목표일은 올해 크리스마스예요.',
    form: () => seg('dday', [['dday', 'D-day'], ['anniv', '기념일 (100일·1000일)']]) + dateF('s', '기준일 / 시작한 날', '') + dateF('e', '목표일', 'dday', 'xmas'),
    how: ['D-N = 목표일 - 기준일. 목표일이 지나면 D+N이에요.', '기념일은 시작한 날을 1일로 세요. 그래서 100일 = 시작일 + 99일이에요.', '1주년은 같은 날짜의 다음 해예요.'],
    ex: [`${KO_D(asOf)} 기준 크리스마스(12월 25일)는 ${XLBL}예요.`, '2026년 1월 1일에 사귀었다면 100일은 4월 10일이에요.', '같은 날 시작했다면 1000일은 2028년 9월 26일이에요.'],
    faq: [['100일은 시작일 포함인가요?', '네. 우리나라에서 많이 쓰는 방식대로 시작한 날을 1일로 세요.'], ['D-day 당일은 어떻게 표시되나요?', '목표일이 오늘이면 D-day로 보여 줘요.'], ['결과를 저장할 수 있나요?', '주소에 날짜가 들어가서, 즐겨찾기하거나 링크를 보내면 같은 결과가 나와요.']],
    rel: ['date', 'age', 'percent'],
  },
  pyeong: {
    name: '평수 계산기', icon: '🏠', kw: '평수계산기',
    title: '평수 계산기 - 평↔㎡ 제곱미터 바로 변환 | 오늘 계산기',
    desc: '평을 제곱미터(㎡)로, ㎡를 평으로 바로 바꿔요. 1평은 400/121㎡(약 3.3058㎡)로 계산하고, 10평부터 60평까지 자주 찾는 평형 환산표도 함께 볼 수 있어요.',
    lead: '아파트 공고의 ㎡를 평으로, 평을 ㎡로 바꿔 보세요.',
    form: () => seg('py', [['py', '평 → ㎡'], ['m2', '㎡ → 평']]) + numF('x', '값', '30', ''),
    how: ['1평 = 400 ÷ 121 ㎡ ≈ 3.3058㎡', '㎡ → 평 = ㎡ × 121 ÷ 400 (≈ ㎡ × 0.3025)', '결과는 소수 둘째 자리까지 반올림해요.'],
    ex: ['33㎡는 9.98평이에요.', '30평은 99.17㎡예요.', '전용 84㎡는 약 25.41평이에요(공급면적 평형과는 달라요).'],
    faq: [['1평은 정확히 몇 ㎡인가요?', '1평은 400/121㎡, 약 3.3058㎡예요. 흔히 3.3으로 줄여 쓰면 약간 차이가 나요.'], ['84㎡가 왜 34평이라고 하나요?', '분양에서 말하는 34평은 전용면적에 공용 부분을 더한 공급면적 기준이라 전용 84㎡(약 25.4평)와 달라요.'], ['법정 단위는 무엇인가요?', '공식 문서는 ㎡를 써요. 평은 생활 단위로 참고만 하세요.']],
    rel: ['unit', 'percent', 'interest'], extra: pyTable,
  },
  age: {
    name: '만 나이 계산기', icon: '🎂', kw: '만나이계산기',
    title: '만 나이 계산기 - 생년월일로 만 나이·띠·생일 | 오늘 계산기',
    desc: '생년월일을 넣으면 오늘 기준 만 나이와 연 나이, 띠, 다음 생일까지 남은 날수를 알려 줘요. 2월 29일생은 민법 관행에 맞춰 계산하고 가입 없이 무료로 써요.',
    lead: '기준일은 오늘(한국 시간)이에요. 다른 날 기준으로도 바꿀 수 있어요.',
    form: () => dateV('b', '생년월일', '2000-01-01', '') + dateF('r', '기준일', ''),
    how: ['만 나이 = 기준 연도 - 출생 연도. 올해 생일이 아직 안 지났으면 1을 빼요.', '연 나이 = 기준 연도 - 출생 연도 (생일과 상관없이).', '2월 29일생은 평년에는 3월 1일에 한 살 더 먹는 것으로 봐요.'],
    ex: [`2000년 2월 29일생은 ${KO_D(asOf)} 기준 만 ${A1.man}세예요.`, `1990년 12월 1일생은 ${KO_D(asOf)} 기준 만 ${A2.man}세, 연 나이 ${A2.year}세, ${A2.zodiac}띠예요.`, `같은 사람의 다음 생일은 ${A2.toNext}일 뒤예요.`],
    faq: [['요즘 나이는 어떤 걸 쓰나요?', '2023년 6월부터 법과 행정에서는 만 나이를 기본으로 써요.'], ['띠는 양력 기준인가요?', '여기서는 출생 연도(양력) 기준으로 보여 줘요. 설 이전 출생이면 음력 기준 띠와 다를 수 있어요.'], ['2월 29일생은 생일이 언제인가요?', '평년에는 2월 28일이 지나고 3월 1일이 되는 때 나이가 늘어난다고 보는 것이 민법 관행이에요.']],
    extra: ageExtra,
    rel: ['date', 'dday', 'wage'],
  },
  wage: {
    name: '시급 계산기', icon: '💰', kw: '시급계산기',
    title: '시급 계산기 - 시급을 월급·연봉으로 (주휴 포함) | 오늘 계산기',
    desc: `시급과 주 근로시간을 넣으면 주휴수당을 포함한 월급과 연봉을 계산해요. 2026년 최저시급 ${RATES.minWage.hourly.toLocaleString('ko-KR')}원과 주 40시간 월 209시간 기준을 바로 확인하고 설치 없이 써요.`,
    lead: `기본값은 ${RATES.minWage.year}년 최저시급이에요. 세전 금액이고 4대 보험·세금은 빼지 않았어요.`,
    form: () => numF('h', '시급', String(RATES.minWage.hourly), '', '원') + numF('w', '주 근로시간', '40', '', '시간') + chk('j', '주휴수당 포함 (주 15시간 이상)', true, ''),
    how: ['주휴시간 = 주 근로시간 ÷ 40 × 8 (주 15시간 이상, 최대 8시간)', '월 환산 시간 = (주 근로시간 + 주휴시간) × 365 ÷ 7 ÷ 12, 반올림 → 주 40시간이면 209시간', '월급 = 시급 × 월 환산 시간, 연봉 = 월급 × 12'],
    ex: [`시급 10,320원, 주 40시간이면 월 209시간 × 10,320원 = 2,156,880원이에요.`, '주휴를 빼면 월 174시간 기준이에요.', '주 10시간이면 15시간 미만이라 주휴수당이 없어요.'],
    faq: [['209시간은 어디서 나오나요?', '주 40시간 + 주휴 8시간 = 48시간에 한 달 평균 주 수(365÷7÷12 ≈ 4.345)를 곱해 반올림한 값이에요.'], ['실수령액인가요?', '아니요. 세전 금액이에요. 4대 보험과 소득세는 빼지 않았어요.'], ['최저시급은 언제 바뀌나요?', `매년 8월쯤 다음 해 금액이 고시돼요. 이 페이지는 ${RATES.minWage.year}년 값(${RATES.minWage.hourly.toLocaleString('ko-KR')}원)을 써요.`]],
    extra: wageExtra,
    rel: ['percent', 'vat', 'date'], rate: `최저시급 ${RATES.minWage.hourly.toLocaleString('ko-KR')}원: ${RATES.minWage.source} (${RATES.minWage.year}년 적용)`,
  },
  vat: {
    name: '부가세 계산기', icon: '🧾', kw: '부가세계산기',
    title: '부가세 계산기 - 공급가액·부가세 10% 역산 | 오늘 계산기',
    desc: '합계금액에서 공급가액과 부가세를 거꾸로 나누거나, 공급가액에 부가세 10%를 더한 합계를 바로 구해요. 원 단위 처리 규칙도 같이 보여 줘서 세금계산서 확인에 편해요.',
    lead: '견적서·영수증 금액을 넣어 보세요.',
    form: () => seg('total', [['total', '합계 → 공급가·부가세'], ['supply', '공급가 → 합계']]) + numF('x', '금액', '11000', '', '원'),
    how: ['공급가 → 부가세 = 공급가 × 10%, 원 미만은 버려요.', '합계 → 공급가 = 합계 ÷ 1.1을 반올림, 부가세 = 합계 - 공급가', '그래서 공급가 + 부가세는 언제나 합계와 같아요.'],
    ex: ['합계 11,000원은 공급가 10,000원 + 부가세 1,000원이에요.', '합계 10,000원은 공급가 9,091원 + 부가세 909원이에요.', '공급가 12,345원이면 부가세 1,234원, 합계 13,579원이에요.'],
    faq: [['부가세율은 몇 %인가요?', '일반과세자는 10%예요. 간이과세자는 업종별 부가가치율을 곱해서 실제 부담이 더 낮아요.'], ['원 단위는 반올림인가요?', '공급가에서 부가세를 구할 때는 원 미만을 버리고, 합계에서 나눌 때는 공급가를 반올림해요. 세금계산서 발행 프로그램마다 다를 수 있어요.'], ['면세 품목도 계산되나요?', '면세 품목은 부가세가 없어서 이 계산이 필요 없어요.']],
    rel: ['discount', 'percent', 'wage'], rate: `부가세율 10%: ${RATES.vat.source}`,
  },
  discount: {
    name: '할인율 계산기', icon: '🏷️', kw: '할인율계산기',
    title: '할인율 계산기 - 할인가·중복 할인·할인율 역산 | 오늘 계산기',
    desc: '정가와 할인율로 판매가를 구하고, 20%에 10%를 더 깎는 중복 할인이 실제 몇 %인지 계산해요. 정가와 판매가만 알면 할인율을 거꾸로 구하는 것도 무료로 바로 돼요.',
    lead: '쇼핑할 때 쿠폰을 겹쳐 쓰면 얼마가 되는지 바로 확인하세요.',
    form: () => seg('rate', [['rate', '할인가 구하기'], ['sale', '할인율 구하기']]) + numF('p', '정가', '10000', '', '원') + numF('r', '할인율', '20', 'rate', '%') + numF('r2', '추가 할인율 (선택)', '10', 'rate', '%') + numF('s', '판매가', '7500', 'sale', '원'),
    how: ['판매가 = 정가 × (1 - 할인율), 원 단위 반올림', '중복 할인은 곱해요: (1 - 20%) × (1 - 10%) = 0.72 → 28% 할인', '할인율 = (정가 - 판매가) ÷ 정가 × 100'],
    ex: ['정가 10,000원에 20% + 10% 중복 할인이면 7,200원이에요(28% 할인).', '39,900원 30% 할인이면 27,930원이에요.', '10,000원짜리를 7,500원에 사면 25% 할인이에요.'],
    faq: [['20% + 10%는 30% 할인인가요?', '아니요. 두 번째 할인은 이미 깎인 금액에 적용돼서 실제로는 28% 할인이에요.'], ['원 단위는 어떻게 처리하나요?', '판매가는 원 단위로 반올림해요. 매장마다 버림을 쓰기도 해요.'], ['적립금도 넣을 수 있나요?', '적립은 다음 구매 때 쓰는 돈이라 할인과 달라요. 할인율 칸에는 즉시 할인만 넣으세요.']],
    rel: ['percent', 'vat', 'unit'],
  },
  unit: {
    name: '단위 변환기', icon: '📏', kw: '단위변환',
    title: '단위 변환기 - 인치·파운드·화씨·평 바로 변환 | 오늘 계산기',
    desc: '길이·무게·넓이·온도·부피를 한 화면에서 바꿔요. 인치와 센티미터, 파운드와 킬로그램, 화씨와 섭씨, 갤런과 리터 같은 생활 단위를 설치 없이 바로 확인해요.',
    lead: '분류를 고르고 값을 넣으면 다른 단위 값도 아래에 한꺼번에 보여 줘요.',
    form: () => sel('c', '분류', Object.entries(UNITS).map(([k, x]) => [k, x.name]), 'length', '') + numF('x', '값', '1', '') + sel('f', '바꿀 단위', unitOpts('length'), 'm', '') + sel('t', '결과 단위', unitOpts('length'), 'in', ''),
    how: ['모든 단위를 기준 단위(미터·킬로그램·제곱미터·리터)로 바꾼 뒤 결과 단위로 다시 바꿔요.', '온도는 비율이 아니라 식으로 바꿔요: ℉ = ℃ × 9/5 + 32, K = ℃ + 273.15', '1인치 = 2.54cm, 1파운드 = 0.45359237kg, 1미국갤런 = 3.785411784L'],
    ex: ['1인치는 2.54cm예요.', '화씨 212도는 섭씨 100도예요.', '1파운드는 약 0.4536kg이에요.'],
    faq: [['갤런은 미국 기준인가요?', '네. 미국 갤런(3.785L)이에요. 영국 갤런(4.546L)과는 달라요.'], ['근은 몇 그램인가요?', '고기 기준 1근 = 600g으로 계산해요. 채소 1근(375g)과 다를 수 있어요.'], ['소수점은 몇 자리까지 나오나요?', '소수 넷째 자리까지 보여 주고 반올림해요.']],
    rel: ['pyeong', 'percent', 'date'],
  },
  interest: {
    name: '이자 계산기', icon: '🏦', kw: '적금이자계산기',
    title: '이자 계산기 - 적금·예금 이자, 세후 수령액 | 오늘 계산기',
    desc: '적금(매달 납입)과 예금(한 번에 맡김)의 세전 이자를 구하고, 이자 과세 15.4%를 뺀 세후 수령액을 단리·월복리로 계산해요. 비과세 선택도 가능하고 가입은 필요 없어요.',
    lead: '은행 상품 설명서의 연이율과 기간을 넣어 보세요. 우대금리는 더해서 넣으면 돼요.',
    form: () => sel('k', '상품', [['savings', '적금 (매달 납입)'], ['deposit', '예금 (한 번에)']], 'savings', '') + numF('p', '월 납입액 / 원금', '300000', '', '원') + numF('n', '기간', '12', '', '개월') + numF('r', '연이율', '3.5', '', '%') + sel('q', '이자 방식', [['simple', '단리'], ['monthly', '월복리']], 'simple', '') + sel('t', '과세', [['normal', '일반과세 15.4%'], ['none', '비과세']], 'normal', ''),
    how: ['적금 단리 이자 = 월납입액 × n(n+1)/2 × 연이율 ÷ 12 (n = 개월 수)', '예금 단리 이자 = 원금 × 연이율 × 개월 ÷ 12', '세금 = 세전 이자 × 15.4%, 원 미만은 버려요. 실제 은행은 소득세·지방세를 따로 10원 단위로 끊어 몇 원 다를 수 있어요.'],
    ex: ['월 10만 원, 12개월, 연 3% 단리 적금이면 세전 이자 19,500원, 세후 16,497원이에요.', '1,000만 원을 연 3.5%로 1년 예금하면 세전 350,000원, 세금 53,900원이에요.', '같은 1,000만 원을 연 3% 월복리로 1년 두면 세전 이자 304,159원이에요.'],
    faq: [['적금 이자가 생각보다 적은 이유는?', '적금은 매달 넣은 돈마다 맡긴 기간이 달라서, 첫 달 돈만 12개월 이자를 받아요. 그래서 같은 연이율 예금보다 이자가 약 절반이에요.'], ['15.4%는 무엇인가요?', '이자소득세 14%와 지방소득세 1.4%를 합친 일반 과세율이에요.'], ['세금우대는 계산되나요?', '이번 버전은 일반과세와 비과세만 있어요. 세금우대(9.5%)는 다음에 추가할게요.']],
    rel: ['percent', 'wage', 'date'], rate: `이자 과세 15.4%: ${RATES.interestTax.source}`,
  },
};
export const CALC = C;

// ---------- 공통 CSS (dark-glass) ----------
const CSS = `:root{--bg:#07080c;--fg:#eef0f6;--muted:#9aa3b8;--edge:rgba(255,255,255,.14);--panel:rgba(255,255,255,.05);--glass:rgba(24,26,38,.72);--cyan:#22d3ee;--bad:#f87171}
*{box-sizing:border-box}html,body{margin:0;background:radial-gradient(1100px 650px at 50% -10%,rgba(79,70,229,.24),transparent),var(--bg);color:var(--fg);font:15px/1.6 system-ui,-apple-system,"Segoe UI","Noto Sans KR",sans-serif;-webkit-tap-highlight-color:transparent;overflow-x:hidden}
a{color:var(--cyan)}.top,.wrap,footer{max-width:960px;margin:0 auto;padding-left:16px;padding-right:16px}.top{display:flex;justify-content:space-between;align-items:center;padding-top:8px;padding-bottom:8px}.logo{display:inline-flex;gap:8px;align-items:center;min-height:44px;color:var(--fg);text-decoration:none;font-weight:800}.logo i{width:10px;height:10px;border-radius:50%;background:var(--cyan);box-shadow:0 0 12px var(--cyan)}
.wrap{padding-bottom:28px}h1{font-size:26px;line-height:1.25;margin:10px 0 6px}h2{font-size:19px;margin:28px 0 8px}h3{font-size:16px;margin:16px 0 4px}p{margin:8px 0}.muted{color:var(--muted)}
.card{background:var(--glass);border:1px solid var(--edge);border-radius:20px;padding:16px;backdrop-filter:blur(24px) saturate(140%);-webkit-backdrop-filter:blur(24px) saturate(140%);min-width:0}
.calc{display:grid;grid-template-columns:1fr;gap:12px;margin:14px 0}@media(min-width:860px){.calc{grid-template-columns:1fr 1fr;align-items:start}.calc #calc-result{position:sticky;top:12px}}
.btn{min-height:44px;padding:0 14px;border-radius:14px;border:1px solid var(--edge);background:linear-gradient(rgba(255,255,255,.12),rgba(255,255,255,.04));color:var(--fg);font:700 14px/1.2 inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.btn.pri{background:linear-gradient(135deg,#4f46e5,#06b6d4);border-color:transparent}.btn[aria-pressed=true]{background:rgba(34,211,238,.18);border-color:var(--cyan)}
.seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin:0 0 10px}.fld{display:block;margin:10px 0}.fld>span:first-child{display:block;font-size:13px;color:var(--muted);margin-bottom:4px}.fld[hidden],.chk[hidden]{display:none}
.in{display:flex;align-items:center;background:var(--panel);border:1px solid var(--edge);border-radius:12px;padding:0 12px}.in:focus-within{border-color:var(--cyan)}.in input,.in select{flex:1;min-width:0;min-height:46px;background:transparent;border:0;color:var(--fg);font:600 17px/1 inherit;outline:0;color-scheme:dark}.in select option{background:#141622}.in i{font-style:normal;color:var(--muted);margin-left:6px}
.chk{display:flex;gap:8px;align-items:center;min-height:44px}.chk input{width:20px;height:20px;accent-color:#22d3ee}
#calc-main{font-size:clamp(28px,8vw,40px);font-weight:800;line-height:1.15;margin:4px 0;word-break:break-all;font-variant-numeric:tabular-nums}#calc-result.bad #calc-main{color:var(--bad);font-size:20px}#calc-formula{color:var(--muted);font-size:14px;margin:4px 0 8px;word-break:break-all}
#calc-lines{margin:0}#calc-lines div{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--edge)}#calc-lines dt{color:var(--muted)}#calc-lines dd{margin:0;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.acts{display:flex;gap:8px;margin-top:12px}.acts .btn{flex:1}
.tbl{width:100%;border-collapse:collapse;margin:8px 0;font-variant-numeric:tabular-nums}.tbl caption{text-align:left;color:var(--muted);font-size:13px;margin-bottom:4px}.tbl th,.tbl td{border-bottom:1px solid var(--edge);padding:6px 4px;text-align:right}.tbl th{color:var(--muted);font-weight:600}
ul.how{padding-left:18px}ul.how li{margin:4px 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.grid a.card{text-decoration:none;color:inherit;display:block}.grid b{font-size:17px}.grid p{margin:4px 0 0;font-size:14px}
.note{font-size:13px;color:var(--muted)}.more{display:flex;flex-wrap:wrap;gap:6px 16px;margin:22px 0 0;font-size:14px}footer{color:var(--muted);font-size:13px;padding-bottom:40px}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;

const url = (slug) => `${SITE}/calc/${slug ? `${slug}/` : ''}`;
const FAQ_LD = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const NAV = `<nav class="more" aria-label="오늘 계산기">${SLUGS.map((s) => `<a href="/calc/${s}/">${C[s].name}</a>`).join('')}<a href="/calc/">전체 계산기</a><a href="/ko/">매일웹겜 홈</a></nav>`;

function injectNav(nav, lang) { if (!EXTRA_NAV[lang]) return nav; const add = EXTRA_NAV[lang].filter(([h]) => !nav.includes(`href="${h}"`)).map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join(''); const home = `<a href="/${lang}/">`, i = nav.lastIndexOf(home); return add && i >= 0 ? nav.slice(0, i) + add + nav.slice(i) : nav; }
function doc({ title, desc, canon, ld, body, page, script = '', lang = 'ko', og = 'ko_KR', alts = '', brand = BRAND, top = '<a href="/ko/" class="muted">매일웹겜 →</a>', nav = NAV, foot = '© 매일웹겜 · playtoday.cloud · <a href="/ko/about/">소개</a> · <a href="/ko/privacy/">개인정보</a> · 참고용 계산이에요. 실제 금액은 기관·회사 기준을 따르세요.', siteImg = 'ko' }) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07080c">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${canon}">${alts}
<meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/og/site-${siteImg}.png"><meta property="og:url" content="${canon}"><meta property="og:locale" content="${og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg"><link rel="modulepreload" href="/js/calc-core.js"><style>${CSS}</style><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head>
<body data-page="calc" data-calc="${page}" data-lang="${lang}"><header class="top"><a class="logo" href="${lang === 'ja' ? '/ja/' : '/calc/'}"><i></i>${brand}</a>${top}</header>
<main class="wrap">${body}${injectNav(nav, lang)}</main><footer>${foot}</footer>
<script src="/js/gev.js" defer></script>${script}</body></html>`;
}

function calcPage(slug) {
  const t = C[slug];
  const r = compute(slug, {}, asOf); // 서버 렌더 기본 결과 (날짜 종목은 화면에서 오늘 기준으로 바로 다시 계산)
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">결과</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">결과 복사</button><button type="button" class="btn pri" id="calc-share">결과 공유</button></div><p class="note" style="margin:8px 0 0">공유는 선택이에요. 링크에는 입력한 숫자만 들어가요.</p>${slug === 'dday' ? `<p class="note" style="margin:8px 0 0" data-xmas-calc-link hidden><a href="/ko/christmas/">크리스마스까지 며칠 남았는지 보기 →</a></p><script>try{var n=Date.now();if(n>=1796050800000&&n<1798210800000)document.querySelector("[data-xmas-calc-link]").hidden=false}catch(e){}</script>` : ''}</section>`;
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${t.form()}</form>${res}</div>
${t.extra ? t.extra() : ''}<h2>계산 방법</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>예시</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>자주 묻는 질문</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">기준일 ${asOf}${t.rate ? ` · 출처 ${esc(t.rate)}` : ''} · 참고용 계산이에요. 실제 금액은 기관·회사 기준을 따르세요.</p>
<h2>관련 계산기</h2><div class="grid">${t.rel.map((s) => `<a class="card" href="/calc/${s}/"><b>${C[s].icon} ${C[s].name}</b><p class="muted">${esc(C[s].lead)}</p></a>`).join('')}</div>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.name, url: url(slug), description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: 'ko', browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: BRAND, item: url('') }, { '@type': 'ListItem', position: 2, name: t.name, item: url(slug) }] },
    FAQ_LD(t.faq)] };
  return doc({ title: t.title, desc: t.desc, canon: url(slug), ld, body, page: slug, alts: slug === 'unit' ? UNIT_ALTS : slug === 'interest' ? INTEREST_ALTS : slug === 'discount' ? DISCOUNT_ALTS : slug === 'percent' ? PERCENT_ALTS : slug === 'vat' ? VAT_ALTS : slug === 'dday' ? DDAY_ALTS : slug === 'age' ? AGE_ALTS : slug === 'date' ? DATE_ALTS : '', script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1204-09: D-day 계산기 en·ja (dday 1종만, 계산은 ko 와 같은 calc-core·calc-ui) ----------
const DDAY_URL = { ko: url('dday'), en: `${SITE}/en/calc/dday/`, ja: `${SITE}/ja/calc/dday/` };
const DDAY_ALTS = `\n<link rel="alternate" hreflang="ko" href="${DDAY_URL.ko}"><link rel="alternate" hreflang="en" href="${DDAY_URL.en}"><link rel="alternate" hreflang="ja" href="${DDAY_URL.ja}"><link rel="alternate" hreflang="x-default" href="${DDAY_URL.ko}">`;
export const DDAY_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'D-day calculator',
    title: 'D-day Calculator – Days Until & 100-Day Anniversary | Daily Web Game',
    desc: 'See how many days are left until a date, or how long ago it was. Enter the day you started dating to get your 100th, 200th and 1000th day.',
    lead: 'See how many days are left until a date, or how long ago it was. Enter the day you started dating to get your 100th, 200th and 1000th day.',
    leadNote: 'The default target date is Christmas this year.',
    modes: [['dday', 'D-day'], ['anniv', 'Anniversaries (100th, 1000th day)']], modeLabel: 'Calculation mode', start: 'Start date / day you began', target: 'Target date',
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the dates you entered.',
    xmasLink: 'See how many days are left until Christmas →',
    how: ['D-N = target date minus start date. After the target date it shows D+N.', 'Anniversaries count the start date as day 1, so day 100 = start date + 99 days.', 'The 1st anniversary is the same date one year later.'],
    ex: [`On ${asOf}, Christmas (Dec 25) is ${XLBL}.`, 'If you started dating on 2026-01-01, your 100th day is April 10.', 'Starting the same day, your 1000th day is 2028-09-26.'],
    faq: [['Does day 100 include the start date?', 'Yes. The start date counts as day 1, the way anniversaries are usually counted in Korea.'], ['What is shown on the day itself?', 'If the target date is today, it shows D-day.'], ['Can I save the result?', 'The dates are kept in the page address, so bookmarking or sending the link shows the same result.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'Calculated in Korea time (KST). For reference only.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/dday/', '한국어 (ko)'], ['/ja/calc/dday/', '日本語 (ja)'], ['/en/calc/age/', 'Korean age calculator'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/discount/', 'Discount calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'D-day calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: 'D-day計算機',
    title: 'D-dayカウントダウン計算機 – 何日前・何日後・100日記念日 | 毎日ウェブゲーム',
    desc: '目標日まであと何日か、過ぎて何日かをすぐ表示。付き合った日を入れると100日・200日・1000日の記念日と曜日も分かります。',
    lead: '目標日まであと何日か、過ぎて何日かをすぐ表示。付き合った日を入れると100日・200日・1000日の記念日と曜日も分かります。',
    leadNote: '目標日の初期値は今年のクリスマスです。',
    modes: [['dday', 'D-day'], ['anniv', '記念日（100日・1000日）']], modeLabel: '計算方法', start: '基準日 / 始めた日', target: '目標日',
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した日付だけが入ります。',
    xmasLink: 'クリスマスまであと何日か見る →',
    how: ['D-N = 目標日 − 基準日。目標日を過ぎるとD+Nと表示します。', '記念日は始めた日を1日目として数えます。100日目 = 始めた日 + 99日です。', '1周年は翌年の同じ日付です。'],
    ex: [`${JA_D(asOf)}時点で、クリスマス（12月25日）は${XLBL}です。`, '2026年1月1日に付き合い始めたなら、100日目は4月10日です。', '同じ日に始めた場合、1000日目は2028年9月26日です。'],
    faq: [['100日目は始めた日を含みますか？', 'はい。韓国で一般的な数え方に合わせ、始めた日を1日目として数えます。'], ['当日はどう表示されますか？', '目標日が今日ならD-dayと表示します。'], ['結果を保存できますか？', '日付がページのアドレスに入るので、ブックマークやリンク送信で同じ結果を見られます。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '韓国時間（KST）の日付で計算します。参考用です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/dday/', '한국어 (ko)'], ['/en/calc/dday/', 'English (en)'], ['/ja/calc/age/', '満年齢計算機'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/discount/', '割引計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: 'D-day計算機',
  },
};
function ddayLocPage(lang) {
  const t = DDAY_LOC[lang], canon = DDAY_URL[lang];
  const r = compute('dday', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p><p class="note" style="margin:8px 0 0" data-xmas-calc-link hidden><a href="/${lang}/christmas/">${esc(t.xmasLink)}</a></p><script>try{var n=Date.now();if(n>=1796050800000&&n<1798210800000)document.querySelector("[data-xmas-calc-link]").hidden=false}catch(e){}</script></section>`;
  const form = seg('dday', t.modes).replace('aria-label="계산 방식"', `aria-label="${esc(t.modeLabel)}"`) + dateF('s', t.start, '') + dateF('e', t.target, 'dday', 'xmas');
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(asOf)} · ${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'dday', lang, og: t.og, alts: DDAY_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1204-21: 만 나이 계산기 en·ja (age 1종만, 계산은 ko 와 같은 calc-core·calc-ui) ----------
const AGE_URL = { ko: url('age'), en: `${SITE}/en/calc/age/`, ja: `${SITE}/ja/calc/age/` };
const AGE_ALTS = `\n<link rel="alternate" hreflang="ko" href="${AGE_URL.ko}"><link rel="alternate" hreflang="en" href="${AGE_URL.en}"><link rel="alternate" hreflang="ja" href="${AGE_URL.ja}"><link rel="alternate" hreflang="x-default" href="${AGE_URL.ko}">`;
export const AGE_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'Korean age calculator',
    title: 'Korean Age Calculator – International Age, Korean Age & Next Birthday | Daily Web Game',
    desc: 'Enter your birth date to see your international (man) age, the traditional Korean year-age, your zodiac animal and days until your next birthday. Free, no sign-up.',
    lead: 'Enter your birth date to see your international (man) age, the traditional Korean year-age, your zodiac animal and days until your next birthday. Free, no sign-up.',
    leadNote: 'The reference date is today in Korea time. You can change it.',
    birth: 'Birth date', ref: 'Reference date',
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the dates you entered.',
    how: ['International (man) age = reference year minus birth year, minus 1 if your birthday has not come yet this year.', 'Korean year-age = reference year minus birth year, regardless of birthday.', 'People born on Feb 29 are treated as having their birthday on Mar 1 in non-leap years.'],
    ex: [`Born on 2000-02-29, on ${asOf} you are ${A1.man} in international age.`, `Born on 1990-12-01, on ${asOf} you are ${A2.man} (international), ${A2.year} (Korean year-age) and the Year of the ${A2.zodiac === '말' ? 'Horse' : '?'}.`, `The next birthday of that person is ${A2.toNext} days away.`],
    faq: [['Which age does Korea use now?', 'Since June 2023, Korean law and administration use the international (man) age by default.'], ['Is the zodiac animal based on the solar calendar?', 'Here it is based on the birth year in the solar calendar. If you were born before Lunar New Year, your lunar zodiac animal can differ.'], ['When is the birthday for someone born on Feb 29?', 'In non-leap years the age increases on Mar 1, following the usual Korean civil-law practice.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'Calculated in Korea time (KST). For reference only.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/age/', '한국어 (ko)'], ['/ja/calc/age/', '日本語 (ja)'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/discount/', 'Discount calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'Korean age calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: '満年齢計算機',
    title: '韓国の満年齢計算機 – 生年月日から満年齢・数え年・干支 | 毎日ウェブゲーム',
    desc: '生年月日を入れると、今日時点の満年齢と韓国式の数え年、干支、次の誕生日までの日数が分かります。登録不要で無料です。',
    lead: '生年月日を入れると、今日時点の満年齢と韓国式の数え年、干支、次の誕生日までの日数が分かります。登録不要で無料です。',
    leadNote: '基準日は韓国時間の今日です。変更もできます。',
    birth: '生年月日', ref: '基準日',
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した日付だけが入ります。',
    how: ['満年齢 = 基準年 − 生まれた年。今年の誕生日がまだなら1を引きます。', '数え年（韓国の年齢）= 基準年 − 生まれた年。誕生日とは関係ありません。', '2月29日生まれは、平年には3月1日に年を取るものとして扱います。'],
    ex: [`2000年2月29日生まれは、${JA_D(asOf)}時点で満${A1.man}歳です。`, `1990年12月1日生まれは、${JA_D(asOf)}時点で満${A2.man}歳、数え年${A2.year}歳、${A2.zodiac === '말' ? '午' : '?'}年です。`, `その人の次の誕生日は${A2.toNext}日後です。`],
    faq: [['韓国では今どちらの年齢を使いますか？', '2023年6月から、韓国の法律と行政では満年齢が基本です。'], ['干支は西暦の年で決まりますか？', 'ここでは西暦の生まれ年で表示します。旧正月より前の生まれだと、旧暦の干支と違うことがあります。'], ['2月29日生まれの誕生日はいつですか？', '平年には3月1日に年を取るとみなすのが、韓国民法の慣行です。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '韓国時間（KST）の日付で計算します。参考用です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/age/', '한국어 (ko)'], ['/en/calc/age/', 'English (en)'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/discount/', '割引計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: '満年齢計算機',
  },
};
function ageLocPage(lang) {
  const t = AGE_LOC[lang], canon = AGE_URL[lang];
  const r = compute('age', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const form = dateV('b', t.birth, '2000-01-01', '') + dateF('r', t.ref, '');
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(asOf)} · ${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'age', lang, og: t.og, alts: AGE_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1205-09: 날짜 계산기 en·ja (date 1종만, 계산은 ko 와 같은 calc-core·calc-ui) ----------
const DATE_URL = { ko: url('date'), en: `${SITE}/en/calc/date/`, ja: `${SITE}/ja/calc/date/`, es: `${SITE}/es/calc/date/`, 'pt-br': `${SITE}/pt-br/calc/date/` };
function alts6(u) { return `\n<link rel="alternate" hreflang="ko" href="${u.ko}"><link rel="alternate" hreflang="en" href="${u.en}"><link rel="alternate" hreflang="ja" href="${u.ja}"><link rel="alternate" hreflang="es" href="${u.es}"><link rel="alternate" hreflang="pt-br" href="${u['pt-br']}"><link rel="alternate" hreflang="x-default" href="${u.ko}">`; }
const DATE_ALTS = alts6(DATE_URL);
const NAV_DATE_ES = [['/calc/date/', '한국어 (ko)'], ['/en/calc/date/', 'English (en)'], ['/ja/calc/date/', '日本語 (ja)'], ['/pt-br/calc/date/', 'Português (pt-br)'], ['/es/calc/percent/', 'Calculadora de porcentaje'], ['/es/calc/discount/', 'Calculadora de descuento'], ['/es/calc/vat/', 'Calculadora de IVA'], ['/es/', 'Inicio de Juego Web Diario']], NAV_DATE_PT = [['/calc/date/', '한국어 (ko)'], ['/en/calc/date/', 'English (en)'], ['/ja/calc/date/', '日本語 (ja)'], ['/es/calc/date/', 'Español (es)'], ['/pt-br/calc/percent/', 'Calculadora de porcentagem'], ['/pt-br/calc/discount/', 'Calculadora de desconto'], ['/pt-br/calc/vat/', 'Calculadora de IVA/imposto'], ['/pt-br/', 'Início do Jogo Web Diário']], NAV_VAT_ES = [['/calc/vat/', '한국어 (ko)'], ['/en/calc/vat/', 'English (en)'], ['/ja/calc/vat/', '日本語 (ja)'], ['/pt-br/calc/vat/', 'Português (pt-br)'], ['/es/calc/percent/', 'Calculadora de porcentaje'], ['/es/calc/discount/', 'Calculadora de descuento'], ['/es/calc/date/', 'Calculadora de fechas'], ['/es/', 'Inicio de Juego Web Diario']], NAV_VAT_PT = [['/calc/vat/', '한국어 (ko)'], ['/en/calc/vat/', 'English (en)'], ['/ja/calc/vat/', '日本語 (ja)'], ['/es/calc/vat/', 'Español (es)'], ['/pt-br/calc/percent/', 'Calculadora de porcentagem'], ['/pt-br/calc/discount/', 'Calculadora de desconto'], ['/pt-br/calc/date/', 'Calculadora de datas'], ['/pt-br/', 'Início do Jogo Web Diário']];
export const DATE_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'Date calculator',
    title: 'Days Between Dates Calculator – Date Difference & Add/Subtract Days | Daily Web Game',
    desc: 'Count the days, weeks and months between two dates, or add and subtract days from any date. Free, no sign-up.',
    lead: 'Count the days, weeks and months between two dates, or add and subtract days from any date. Free, no sign-up.',
    leadNote: 'The default date is today in Korea time. Change a date and it recalculates at once.',
    modes: [['diff', 'Days between dates'], ['add', 'Add / subtract days']], modeLabel: 'Calculation mode',
    start: 'Start date (base date)', end: 'End date', inc: 'Include the first day (+1 day)', num: 'Amount to add (negative to subtract)', unit: 'Unit', units: [['day', 'days'], ['week', 'weeks'], ['month', 'months'], ['year', 'years']],
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the dates you entered.',
    how: ['Days = end date minus start date. With ‘Include the first day’ on, one day is added.', 'Leap years (Feb 29) are handled.', 'Adding months keeps the day when possible and uses the last day of a short month. Jan 31 + 1 month = Feb 28 (Feb 29 in a leap year).'],
    ex: ['Jan 1 to Dec 31, 2026 is 365 days when the first day is counted.', `100 days after ${asOf} is ${P100.date} (${EN_WD[wdi(P100.date)]}).`, 'Jan 15 to Mar 20 is 2 months 5 days.'],
    faq: [['When should I include the first day?', 'Turn it on when the day you start also counts as a day, for example working days or medication days. Turn it off to see only the gap between two dates.'], ['How do I find the date 100 days from now?', 'Choose ‘Add / subtract days’, enter 100 with the unit set to days, and the date and weekday appear. Use a negative number to go back.'], ['How are months counted?', 'Months are whole calendar months from the start date, and the days left over are shown after them. A short month uses its last day, so Jan 31 + 1 month is Feb 28.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'Calculated in Korea time (KST). For reference only.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/date/', '한국어 (ko)'], ['/ja/calc/date/', '日本語 (ja)'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/age/', 'Korean age calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/discount/', 'Discount calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'Date calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: '日付計算機',
    title: '日付計算機 – 日数の差・○日後の日付を計算 | 毎日ウェブゲーム',
    desc: '2つの日付の間の日数・週数・月数や、○日後・○日前の日付をすぐ計算できます。登録不要で無料です。',
    lead: '2つの日付の間の日数・週数・月数や、○日後・○日前の日付をすぐ計算できます。登録不要で無料です。',
    leadNote: '初期値は韓国時間の今日です。日付を変えるとすぐ再計算します。',
    modes: [['diff', '日付の間の日数'], ['add', '○日後・○日前']], modeLabel: '計算方法',
    start: '開始日（基準日）', end: '終了日', inc: '初日を含む（+1日）', num: '足す数（引くときはマイナス）', unit: '単位', units: [['day', '日'], ['week', '週間'], ['month', 'か月'], ['year', '年']],
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した日付だけが入ります。',
    how: ['日数 = 終了日 − 開始日。「初日を含む」をオンにすると1日を足します。', 'うるう年（2月29日）に対応しています。', 'か月の加算は、日付をそのまま使い、月末が足りない月は末日に合わせます。1月31日＋1か月＝2月28日（うるう年は29日）です。'],
    ex: ['2026年1月1日から12月31日までは、初日を含めて365日です。', `${JA_D(asOf)}の100日後は${JA_D(P100.date)}（${JA_WD[wdi(P100.date)]}）です。`, '1月15日から3月20日までは2か月5日です。'],
    faq: [['初日を含めるのはどんなときですか？', '勤務日や服薬日のように、始めた日も1日と数えるときはオンにします。2つの日付の間隔だけを見るならオフのままにします。'], ['100日後の日付はどう調べますか？', '「○日後・○日前」を選び、数に100、単位を日にすると日付と曜日が出ます。過去にさかのぼるときはマイナスの数を入れます。'], ['か月はどう数えますか？', '開始日からの暦の上のか月数を数え、余った日数をその後ろに表示します。月末が足りない月は末日に合わせるので、1月31日＋1か月は2月28日です。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '韓国時間（KST）の日付で計算します。参考用です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/date/', '한국어 (ko)'], ['/en/calc/date/', 'English (en)'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/age/', '満年齢計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/discount/', '割引計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: '日付計算機',
  },
  es: {
    og: 'es_ES', brand: 'Calculadoras diarias', name: 'Calculadora de fechas',
    title: 'Calculadora de fechas – Días entre dos fechas y sumar días | Juego Web Diario',
    desc: 'Calcula los días entre dos fechas o suma y resta días a una fecha. Gratis, sin registro.',
    lead: 'Calcula los días entre dos fechas o suma y resta días a una fecha. Gratis, sin registro.',
    leadNote: 'La fecha por defecto es hoy en hora de Corea. Cambia una fecha y se recalcula al instante.',
    modes: [['diff', 'Días entre fechas'], ['add', 'Sumar o restar días']], modeLabel: 'Modo de cálculo',
    start: 'Fecha de inicio (fecha base)', end: 'Fecha final', inc: 'Incluir el primer día (+1 día)', num: 'Cantidad a sumar (negativa para restar)', unit: 'Unidad', units: [['day', 'días'], ['week', 'semanas'], ['month', 'meses'], ['year', 'años']],
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene las fechas que escribiste.',
    how: ['Días = fecha final menos fecha de inicio. Con «Incluir el primer día» activado se suma un día.', 'Se tienen en cuenta los años bisiestos (29 de febrero).', 'Al sumar meses se conserva el día si es posible y, en un mes más corto, se usa su último día. 31 de enero + 1 mes = 28 de febrero (29 en año bisiesto).'],
    ex: ['Del 1 de enero al 31 de diciembre de 2026 hay 365 días contando el primer día.', `100 días después de ${asOf} es ${P100.date} (${ES_WD[wdi(P100.date)]}).`, 'Del 15 de enero al 20 de marzo hay 2 meses y 5 días.'],
    faq: [['¿Cuándo debo incluir el primer día?', 'Actívalo cuando el día de inicio también cuenta, por ejemplo en días laborables o de medicación. Desactívalo para ver solo la distancia entre dos fechas.'], ['¿Cómo averiguo la fecha dentro de 100 días?', 'Elige «Sumar o restar días», escribe 100 con la unidad en días y verás la fecha y el día de la semana. Usa un número negativo para ir hacia atrás.'], ['¿Cómo se cuentan los meses?', 'Los meses son meses naturales completos desde la fecha de inicio y los días sobrantes se muestran después. Un mes corto usa su último día, así que 31 de enero + 1 mes es 28 de febrero.']],
    h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Calculado en hora de Corea (KST). Solo como referencia.',
    topHome: '/es/', topText: 'Juego Web Diario →', nav: NAV_DATE_ES, navLabel: 'Idiomas e inicio',
    foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    app: 'Calculadora de fechas',
  },
  'pt-br': {
    og: 'pt_BR', brand: 'Calculadoras diárias', name: 'Calculadora de datas',
    title: 'Calculadora de datas – Dias entre duas datas e somar dias | Jogo Web Diário',
    desc: 'Calcule os dias entre duas datas ou some e subtraia dias de uma data. Grátis, sem cadastro.',
    lead: 'Calcule os dias entre duas datas ou some e subtraia dias de uma data. Grátis, sem cadastro.',
    leadNote: 'A data padrão é hoje no horário da Coreia. Mude uma data e o cálculo é refeito na hora.',
    modes: [['diff', 'Dias entre datas'], ['add', 'Somar ou subtrair dias']], modeLabel: 'Modo de cálculo',
    start: 'Data inicial (data base)', end: 'Data final', inc: 'Incluir o primeiro dia (+1 dia)', num: 'Quantidade a somar (negativa para subtrair)', unit: 'Unidade', units: [['day', 'dias'], ['week', 'semanas'], ['month', 'meses'], ['year', 'anos']],
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas as datas que você digitou.',
    how: ['Dias = data final menos data inicial. Com «Incluir o primeiro dia» ativado, soma-se um dia.', 'Anos bissextos (29 de fevereiro) são considerados.', 'Ao somar meses, o dia é mantido quando possível e, em um mês mais curto, usa-se o último dia. 31 de janeiro + 1 mês = 28 de fevereiro (29 em ano bissexto).'],
    ex: ['De 1º de janeiro a 31 de dezembro de 2026 são 365 dias contando o primeiro dia.', `100 dias depois de ${asOf} é ${P100.date} (${PT_WD[wdi(P100.date)]}).`, 'De 15 de janeiro a 20 de março são 2 meses e 5 dias.'],
    faq: [['Quando devo incluir o primeiro dia?', 'Ative quando o dia de início também conta, por exemplo em dias de trabalho ou de medicação. Desative para ver apenas o intervalo entre duas datas.'], ['Como descubro a data daqui a 100 dias?', 'Escolha «Somar ou subtrair dias», digite 100 com a unidade em dias e a data e o dia da semana aparecem. Use um número negativo para voltar no tempo.'], ['Como os meses são contados?', 'Os meses são meses corridos completos a partir da data inicial e os dias restantes aparecem depois. Um mês curto usa o último dia, então 31 de janeiro + 1 mês é 28 de fevereiro.']],
    h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Calculado no horário da Coreia (KST). Apenas para referência.',
    topHome: '/pt-br/', topText: 'Jogo Web Diário →', nav: NAV_DATE_PT, navLabel: 'Idiomas e início',
    foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    app: 'Calculadora de datas',
  },
};
function dateLocPage(lang) {
  const t = DATE_LOC[lang], canon = DATE_URL[lang];
  const r = compute('date', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const form = seg('diff', t.modes).replace('aria-label="계산 방식"', `aria-label="${esc(t.modeLabel)}"`) + dateF('s', t.start, '') + dateF('e', t.end, 'diff', 'xmas') + chk('i', t.inc, false, 'diff') + numF('n', t.num, '100', 'add') + sel('u', t.unit, t.units, 'day', 'add');
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(asOf)} · ${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'date', lang, og: t.og, alts: DATE_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1205-21: 부가세 계산기 en·ja (vat 1종, 계산은 ko 와 같은 calc-core vat()·calc-ui) ----------
const VAT_URL = { ko: url('vat'), en: `${SITE}/en/calc/vat/`, ja: `${SITE}/ja/calc/vat/`, es: `${SITE}/es/calc/vat/`, 'pt-br': `${SITE}/pt-br/calc/vat/` };
const VAT_ALTS = alts6(VAT_URL);
export const VAT_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'VAT calculator',
    title: 'VAT Calculator – Add or Remove VAT from a Price | Daily Web Game',
    desc: 'Add VAT to a net price or remove it from a gross price. Free, no sign-up.',
    lead: 'Add VAT to a net price or remove it from a gross price. Free, no sign-up.',
    leadNote: 'The default rate is 10%. Type any rate from 0 to 100 and it recalculates at once.',
    modes: [['total', 'Gross → net + VAT'], ['supply', 'Net → gross']], modeLabel: 'Calculation mode',
    amount: 'Amount', rate: 'VAT rate (%)',
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the numbers you entered.',
    how: ['Net → VAT = net × rate, rounded down to the cent. Gross = net + VAT.', 'Gross → net = gross ÷ (1 + rate), rounded to the cent. VAT = gross − net.', 'So net + VAT always equals the gross price.'],
    ex: ['Gross 110.00 at 10% is net 100.00 + VAT 10.00.', 'Gross 100.00 at 10% is net 90.91 + VAT 9.09.', 'Net 123.45 at 10% is VAT 12.34, gross 135.79.'],
    faq: [['What VAT rate does the calculator use by default?', 'It starts at 10%. Change the rate field to any figure from 0 to 100 to match your country or product.'], ['How do I take VAT out of a price that already includes it?', 'Choose ‘Gross → net + VAT’, enter the price you paid, and the net amount and the VAT inside it are shown. The calculator divides by 1 plus the rate.'], ['How are the amounts rounded?', 'VAT added to a net price is rounded down to the cent. When you work backwards from a gross price, the net amount is rounded to the nearest cent. Invoicing software may round differently, so check your own rules.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'For reference only. Check your local tax rules.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/vat/', '한국어 (ko)'], ['/ja/calc/vat/', '日本語 (ja)'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/age/', 'Korean age calculator'], ['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/discount/', 'Discount calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'VAT calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: '消費税計算機',
    title: '消費税計算機｜税込・税抜を10%・8%で即計算（1300円の税込など）',
    desc: '税込・税抜を10%・8%ですぐ計算。例：1,300円の税込は10%で1,430円。登録不要・無料。',
    lead: '税込・税抜の金額を10%・8%ですぐ計算できます。登録不要で無料です。',
    leadNote: '初期値は標準税率の10%です。軽減税率の8%にも切り替えられます。',
    modes: [['total', '税込 → 税抜＋消費税'], ['supply', '税抜 → 税込']], modeLabel: '計算方法',
    amount: '金額', rate: '税率',
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した数字だけが入ります。',
    how: ['税抜 → 消費税 = 税抜金額 × 税率、1円未満は切り捨てます。税込 = 税抜 + 消費税です。', '税込 → 税抜 = 税込金額 ÷ (1 + 税率) を四捨五入します。消費税 = 税込 − 税抜です。', 'そのため、税抜と消費税の合計は必ず税込金額と一致します。'],
    ex: ['税込1,100円は、税抜1,000円＋消費税100円です（10%）。', '税込1,000円は、税抜909円＋消費税91円です（10%）。', '税抜12,345円なら、消費税1,234円、税込13,579円です（10%）。'],
    faq: [['税率は10%と8%のどちらを選びますか？', '標準税率は10%です。飲食料品（外食・酒類を除く）などの軽減税率は8%です。税率の欄で切り替えられます。'], ['税込金額から税抜金額を出すには？', '「税込 → 税抜＋消費税」を選び、支払った金額を入れると、税抜金額と中に含まれる消費税が出ます。税込金額を(1＋税率)で割って計算します。'], ['端数はどう処理しますか？', '税抜金額に掛ける消費税は1円未満を切り捨て、税込から逆算する税抜金額は四捨五入します。請求書の発行方法により端数処理が異なる場合があります。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '参考用の計算です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/vat/', '한국어 (ko)'], ['/en/calc/vat/', 'English (en)'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/age/', '満年齢計算機'], ['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/discount/', '割引計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: '消費税計算機',
  },
  es: {
    og: 'es_ES', brand: 'Calculadoras diarias', name: 'Calculadora de IVA',
    title: 'Calculadora de IVA – Añadir o quitar IVA de un precio | Juego Web Diario',
    desc: 'Añade el IVA a un precio sin impuestos o quítalo de un precio final. Gratis, sin registro.',
    lead: 'Añade el IVA a un precio sin impuestos o quítalo de un precio final. Gratis, sin registro.',
    leadNote: 'La tasa por defecto es 10 %. Escribe cualquier tasa de 0 a 100 y se recalcula al instante.',
    modes: [['total', 'Final → base + IVA'], ['supply', 'Base → final']], modeLabel: 'Modo de cálculo',
    amount: 'Importe', rate: 'Tasa de IVA (%)',
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene los números que escribiste.',
    how: ['Base → IVA = base × tasa, redondeado hacia abajo al céntimo. Final = base + IVA.', 'Final → base = final ÷ (1 + tasa), redondeado al céntimo. IVA = final − base.', 'Así, base + IVA siempre es igual al precio final.'],
    ex: ['Un precio final de 110,00 al 10 % es base 100,00 + IVA 10,00.', 'Un precio final de 100,00 al 10 % es base 90,91 + IVA 9,09.', 'Una base de 123,45 al 10 % da IVA 12,34 y precio final 135,79.'],
    faq: [['¿Qué tasa de IVA usa la calculadora por defecto?', 'Empieza en 10 %. Cambia el campo de tasa a cualquier cifra de 0 a 100 para adaptarla a tu país o a tu producto.'], ['¿Cómo quito el IVA de un precio que ya lo incluye?', 'Elige «Final → base + IVA», escribe el precio pagado y verás la base y el IVA incluido. La calculadora divide entre 1 más la tasa.'], ['¿Cómo se redondean los importes?', 'El IVA que se añade a una base se redondea hacia abajo al céntimo. Al calcular desde el precio final, la base se redondea al céntimo más cercano. Tu programa de facturación puede redondear distinto, así que revisa tus propias normas.']],
    h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Solo como referencia. Consulta las normas fiscales de tu país.',
    topHome: '/es/', topText: 'Juego Web Diario →', nav: NAV_VAT_ES, navLabel: 'Idiomas e inicio',
    foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    app: 'Calculadora de IVA',
  },
  'pt-br': {
    og: 'pt_BR', brand: 'Calculadoras diárias', name: 'Calculadora de imposto sobre o valor (IVA)',
    title: 'Calculadora de IVA/imposto – Somar ou retirar imposto do preço | Jogo Web Diário',
    desc: 'Some o imposto a um preço líquido ou retire-o de um preço final. Grátis, sem cadastro.',
    lead: 'Some o imposto a um preço líquido ou retire-o de um preço final. Grátis, sem cadastro.',
    leadNote: 'A alíquota padrão é 10%. Digite qualquer alíquota de 0 a 100 e o cálculo é refeito na hora.',
    modes: [['total', 'Final → líquido + imposto'], ['supply', 'Líquido → final']], modeLabel: 'Modo de cálculo',
    amount: 'Valor', rate: 'Alíquota (%)',
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas os números que você digitou.',
    how: ['Líquido → imposto = líquido × alíquota, arredondado para baixo ao centavo. Final = líquido + imposto.', 'Final → líquido = final ÷ (1 + alíquota), arredondado ao centavo. Imposto = final − líquido.', 'Assim, líquido + imposto é sempre igual ao preço final.'],
    ex: ['Um preço final de 110,00 a 10% é líquido 100,00 + imposto 10,00.', 'Um preço final de 100,00 a 10% é líquido 90,91 + imposto 9,09.', 'Um líquido de 123,45 a 10% dá imposto 12,34 e preço final 135,79.'],
    faq: [['Qual alíquota a calculadora usa por padrão?', 'Começa em 10%. Mude o campo de alíquota para qualquer valor de 0 a 100 conforme o seu país ou produto.'], ['Como retiro o imposto de um preço que já o inclui?', 'Escolha «Final → líquido + imposto», digite o preço pago e aparecem o valor líquido e o imposto embutido. A calculadora divide por 1 mais a alíquota.'], ['Como os valores são arredondados?', 'O imposto somado a um valor líquido é arredondado para baixo ao centavo. No cálculo a partir do preço final, o líquido é arredondado ao centavo mais próximo. Seu sistema de notas pode arredondar diferente, então confira suas próprias regras.']],
    h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Apenas para referência. Consulte as regras fiscais do seu país.',
    topHome: '/pt-br/', topText: 'Jogo Web Diário →', nav: NAV_VAT_PT, navLabel: 'Idiomas e início',
    foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    app: 'Calculadora de imposto sobre o valor (IVA)',
  },
};
function vatLocPage(lang) {
  const t = VAT_LOC[lang], canon = VAT_URL[lang], X = VAT_TX[lang];
  const r = compute('vat', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const rateF = lang === 'ja' ? sel('r', t.rate, [['10', '10%（標準）'], ['8', '8%（軽減）']], '10', '') : numF('r', t.rate, '10', '', '%');
  const form = seg('total', t.modes).replace('aria-label="계산 방식"', `aria-label="${esc(t.modeLabel)}"`) + numF('x', t.amount, X.defX, '', '') + rateF;
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'vat', lang, og: t.og, alts: VAT_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1206-09: 퍼센트 계산기 en·ja (percent 1종, 계산은 ko 와 같은 calc-core percent()·calc-ui) ----------
const PERCENT_URL = { ko: url('percent'), en: `${SITE}/en/calc/percent/`, ja: `${SITE}/ja/calc/percent/`, es: `${SITE}/es/calc/percent/`, 'pt-br': `${SITE}/pt-br/calc/percent/` };
const PERCENT_ALTS = `\n<link rel="alternate" hreflang="ko" href="${PERCENT_URL.ko}"><link rel="alternate" hreflang="en" href="${PERCENT_URL.en}"><link rel="alternate" hreflang="ja" href="${PERCENT_URL.ja}"><link rel="alternate" hreflang="es" href="${PERCENT_URL.es}"><link rel="alternate" hreflang="pt-br" href="${PERCENT_URL['pt-br']}"><link rel="alternate" hreflang="x-default" href="${PERCENT_URL.ko}">`;
export const PERCENT_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'Percentage calculator',
    title: 'Percentage Calculator – % of, Increase, Decrease | Daily Web Game',
    desc: 'Find a percentage of a number, or the percent change between two values. Free, no sign-up.',
    lead: 'Find a percentage of a number, or the percent change between two values. Free, no sign-up.',
    leadNote: 'Pick a mode, type two numbers, and the result updates at once.',
    modes: [['of', 'B% of A'], ['ratio', 'A is what % of B'], ['change', 'Percent change A → B'], ['apply', 'Increase / decrease A by B%']], modeLabel: 'Calculation mode',
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the numbers you entered.',
    how: ['B% of A = A × B ÷ 100.', 'A is what % of B = A ÷ B × 100.', 'Percent change = (B − A) ÷ |A| × 100, where A is the old value and B the new one.', 'A increased by B% = A × (1 + B ÷ 100); decreased = A × (1 − B ÷ 100).'],
    ex: ['15% of 200 is 30.', 'Going from 80 to 100 is +25%. Going back from 100 to 80 is −20%.', 'A 3,000 salary raised by 5% becomes 3,150.'],
    faq: [['How do I find X% of Y?', 'Choose ‘B% of A’, enter Y as A and X as B. The result is A × B ÷ 100, so 15% of 200 is 30.'], ['What is the formula for percent increase or decrease?', 'Percent change = (new − old) ÷ old × 100. A positive result is an increase and a negative one is a decrease. Use the ‘Percent change’ mode with the old value as A.'], ['How are decimals rounded?', 'Results are shown to four decimal places and rounded after that. Round the figure again yourself if you need fewer digits.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'For reference only. Check important figures yourself.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/percent/', '한국어 (ko)'], ['/ja/calc/percent/', '日本語 (ja)'], ['/en/calc/discount/', 'Discount calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/age/', 'Korean age calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'Percentage calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: 'パーセント計算機', h1: '○兆円の1パーセントはいくら？ パーセント計算機', hook: '例：20兆円の1パーセント ＝ 2,000億円（A=20兆円なら 20,000,000,000,000 × 1 ÷ 100）',
    title: '兆円の1パーセントはいくら？ 割合を無料で即計算｜まいにちアーケード',
    desc: '20兆円の1パーセント＝2,000億円。「○兆円の△パーセント」は数字を入れるだけ、登録不要で即答。増減率もOK。',
    lead: '割合・増減率・何％かをすぐ計算できます。登録不要で無料です。',
    leadNote: '計算方法を選んで数字を2つ入れると、すぐに結果が出ます。',
    modes: [['of', 'AのB％'], ['ratio', 'AはBの何％'], ['change', '増減率 A → B'], ['apply', 'AをB％増やす・減らす']], modeLabel: '計算方法',
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した数字だけが入ります。',
    how: ['AのB％ = A × B ÷ 100 です。', 'AはBの何％ = A ÷ B × 100 です。', '増減率 = (B − A) ÷ |A| × 100 です（Aが元の値、Bが変化後の値）。', 'AをB％増やす = A × (1 + B ÷ 100)、減らす = A × (1 − B ÷ 100) です。'],
    ex: ['20兆円の1パーセントは2,000億円です。', '200の15％は30です。', '80から100への増減率は+25％、100から80に戻ると−20％です。', '月給30万円が5％上がると31万5,000円です。'],
    faq: [['AのB％の求め方は？', '「AのB％」を選び、Aに元の数、Bにパーセントを入れます。A × B ÷ 100 で、200の15％は30です。'], ['増減率の公式は？', '増減率 = (変化後 − 元の値) ÷ 元の値 × 100 です。プラスなら増加、マイナスなら減少です。「増減率」を選び、Aに元の値を入れてください。'], ['小数点の扱いは？', '結果は小数第4位まで表示し、それ以下は四捨五入します。桁数を減らしたいときは、ご自身で丸めてください。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '参考用の計算です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/percent/', '한국어 (ko)'], ['/en/calc/percent/', 'English (en)'], ['/ja/calc/discount/', '割引計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/age/', '満年齢計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: 'パーセント計算機',
  },
  es: {
    og: 'es_ES', brand: 'Calculadoras diarias', name: 'Calculadora de porcentaje',
    title: 'Calculadora de porcentaje – Cuánto es el X% | Juego Web Diario',
    desc: 'Calcula porcentajes al instante: el X% de un número, qué porcentaje es y variación. Gratis, sin registro.',
    lead: 'Calcula porcentajes al instante: el X% de un número, qué porcentaje es y variación. Gratis, sin registro.',
    leadNote: 'Elige un modo, escribe dos números y el resultado se actualiza al momento.',
    modes: [['of', 'B% de A'], ['ratio', 'A es qué % de B'], ['change', 'Variación % de A a B'], ['apply', 'Aumentar o reducir A un B%']], modeLabel: 'Modo de cálculo',
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene los números que escribiste.',
    how: ['B% de A = A × B ÷ 100.', 'A es qué % de B = A ÷ B × 100.', 'Variación % = (B − A) ÷ |A| × 100, donde A es el valor anterior y B el nuevo.', 'A aumentado un B% = A × (1 + B ÷ 100); reducido = A × (1 − B ÷ 100).'],
    ex: ['El 15% de 200 es 30.', 'Pasar de 80 a 100 es +25%. Volver de 100 a 80 es −20%.', 'Un sueldo de 3.000 con un aumento del 5% pasa a 3.150.'],
    faq: [['¿Cómo calculo el X% de Y?', 'Elige «B% de A», escribe Y como A y X como B. El resultado es A × B ÷ 100, así que el 15% de 200 es 30.'], ['¿Cómo se redondean los decimales?', 'Los resultados se muestran con hasta cuatro decimales y se redondean a partir de ahí. Si necesitas menos cifras, redondea tú el resultado.'], ['¿Qué pasa con los números de otros países?', 'Escribe los números con punto como separador decimal (por ejemplo 12.5). El cálculo es el mismo en cualquier país; solo cambia cómo se escribe cada región.']],
    h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Solo como referencia. Comprueba tú las cifras importantes.',
    topHome: '/es/', topText: 'Juego Web Diario →', nav: [['/calc/percent/', '한국어 (ko)'], ['/en/calc/percent/', 'English (en)'], ['/ja/calc/percent/', '日本語 (ja)'], ['/pt-br/calc/percent/', 'Português (pt-br)'], ['/es/calc/unit/', 'Conversor de unidades'], ['/es/', 'Inicio de Juego Web Diario']], navLabel: 'Idiomas e inicio',
    foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    app: 'Calculadora de porcentaje',
  },
  'pt-br': {
    og: 'pt_BR', brand: 'Calculadoras diárias', name: 'Calculadora de porcentagem',
    title: 'Calculadora de porcentagem – Quanto é X% | Jogo Web Diário',
    desc: 'Calcule porcentagens na hora: X% de um número, qual porcentagem é e variação. Grátis, sem cadastro.',
    lead: 'Calcule porcentagens na hora: X% de um número, qual porcentagem é e variação. Grátis, sem cadastro.',
    leadNote: 'Escolha um modo, digite dois números e o resultado aparece na hora.',
    modes: [['of', 'B% de A'], ['ratio', 'A é quantos % de B'], ['change', 'Variação % de A para B'], ['apply', 'Aumentar ou reduzir A em B%']], modeLabel: 'Modo de cálculo',
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas os números que você digitou.',
    how: ['B% de A = A × B ÷ 100.', 'A é quantos % de B = A ÷ B × 100.', 'Variação % = (B − A) ÷ |A| × 100, em que A é o valor antigo e B o novo.', 'A aumentado em B% = A × (1 + B ÷ 100); reduzido = A × (1 − B ÷ 100).'],
    ex: ['15% de 200 é 30.', 'Ir de 80 para 100 é +25%. Voltar de 100 para 80 é −20%.', 'Um salário de 3.000 com aumento de 5% passa a 3.150.'],
    faq: [['Como calculo X% de Y?', 'Escolha «B% de A», digite Y como A e X como B. O resultado é A × B ÷ 100, então 15% de 200 é 30.'], ['Como os decimais são arredondados?', 'Os resultados mostram até quatro casas decimais e são arredondados a partir daí. Se precisar de menos casas, arredonde você mesmo.'], ['E os números de outros países?', 'Digite os números com ponto como separador decimal (por exemplo 12.5). O cálculo é o mesmo em qualquer país; só muda a forma de escrever em cada região.']],
    h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Apenas para referência. Confira você mesmo os valores importantes.',
    topHome: '/pt-br/', topText: 'Jogo Web Diário →', nav: [['/calc/percent/', '한국어 (ko)'], ['/en/calc/percent/', 'English (en)'], ['/ja/calc/percent/', '日本語 (ja)'], ['/es/calc/percent/', 'Español (es)'], ['/pt-br/calc/unit/', 'Conversor de unidades'], ['/pt-br/', 'Início do Jogo Web Diário']], navLabel: 'Idiomas e início',
    foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    app: 'Calculadora de porcentagem',
  },
};
function percentLocPage(lang) {
  const t = PERCENT_LOC[lang], canon = PERCENT_URL[lang];
  const r = compute('percent', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const form = seg('of', t.modes).replace('aria-label="계산 방식"', `aria-label="${esc(t.modeLabel)}"`) + numF('a', 'A', '200', '', '') + numF('b', 'B', '15', '');
  const body = `<h1>${esc(t.h1 || t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>${t.hook ? `<p class="note" id="calc-hook">${esc(t.hook)}</p>` : ''}
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'percent', lang, og: t.og, alts: PERCENT_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1206-21: 할인 계산기 en·ja (discount 1종, 계산은 ko 와 같은 calc-core discount()·calc-ui) ----------
const DISCOUNT_URL = { ko: url('discount'), en: `${SITE}/en/calc/discount/`, ja: `${SITE}/ja/calc/discount/`, es: `${SITE}/es/calc/discount/`, 'pt-br': `${SITE}/pt-br/calc/discount/` };
var DISCOUNT_ALTS = `\n<link rel="alternate" hreflang="ko" href="${DISCOUNT_URL.ko}"><link rel="alternate" hreflang="en" href="${DISCOUNT_URL.en}"><link rel="alternate" hreflang="ja" href="${DISCOUNT_URL.ja}"><link rel="alternate" hreflang="es" href="${DISCOUNT_URL.es}"><link rel="alternate" hreflang="pt-br" href="${DISCOUNT_URL['pt-br']}"><link rel="alternate" hreflang="x-default" href="${DISCOUNT_URL.ko}">`;
export const DISCOUNT_LOC = {
  en: {
    og: 'en_US', brand: 'Daily Calculators', name: 'Discount calculator',
    title: 'Discount Calculator – Sale Price & Savings | Daily Web Game',
    desc: 'Enter the original price and discount to see the sale price and how much you save. Free, no sign-up.',
    lead: 'Enter the original price and discount to see the sale price and how much you save. Free, no sign-up.',
    leadNote: 'Add a second discount to see the real combined rate.',
    modes: [['rate', 'Find sale price'], ['sale', 'Find discount %']], modeLabel: 'Calculation mode',
    labels: { p: 'Original price', r: 'Discount (%)', r2: 'Extra discount (%, optional)', s: 'Sale price' },
    result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the numbers you entered.',
    how: ['Sale price = original price × (1 − discount), rounded to a whole number.', 'Stacked discounts multiply: (1 − 20%) × (1 − 10%) = 0.72, so 28% off in total.', 'Discount % = (original − sale price) ÷ original × 100.'],
    ex: ['A price of 100 with 20% off then 10% off is 72 (28% off in total).', '39.90 with 30% off is 27.93, shown as 28 when rounded to a whole number.', 'Buying something listed at 100 for 75 is 25% off.'],
    faq: [['How do I work out the sale price after a discount?', 'Multiply the original price by (1 − discount ÷ 100). For example, 20% off 100 is 100 × 0.8 = 80, so you save 20.'], ['How do I calculate two discounts in a row?', 'Enter the first discount and the optional extra discount. The second one applies to the already reduced price, so 20% then 10% is 28% off, not 30%.'], ['How is the result rounded?', 'The sale price is rounded to a whole number. Stores may round down instead, so check the price at checkout.']],
    h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'For reference only. Check important figures yourself.',
    topHome: '/en/', topText: 'Daily Web Game →', nav: [['/calc/discount/', '한국어 (ko)'], ['/ja/calc/discount/', '日本語 (ja)'], ['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/age/', 'Korean age calculator'], ['/en/', 'Daily Web Game home']], navLabel: 'Languages and home',
    foot: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.',
    app: 'Discount calculator',
  },
  ja: {
    og: 'ja_JP', brand: '今日の計算機', name: '割引計算機',
    title: '割引計算機 – セール価格と割引額をすぐ計算 | 毎日ウェブゲーム',
    desc: '元の価格と割引率から、セール価格と割引額をすぐ計算できます。登録不要で無料です。',
    lead: '元の価格と割引率から、セール価格と割引額をすぐ計算できます。登録不要で無料です。',
    leadNote: '割引を重ねるときは、2つ目の割引率も入れてください。',
    modes: [['rate', 'セール価格を求める'], ['sale', '割引率を求める']], modeLabel: '計算方法',
    labels: { p: '元の価格', r: '割引率', r2: '追加の割引率（任意）', s: 'セール価格' },
    result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した数字だけが入ります。',
    how: ['セール価格 = 元の価格 × (1 − 割引率)、小数点以下は四捨五入します。', '割引を重ねると掛け算になります：(1 − 20％) × (1 − 10％) = 0.72 で、合計28％引きです。', '割引率 = (元の価格 − セール価格) ÷ 元の価格 × 100 です。'],
    ex: ['10,000円を20％引きにさらに10％引きすると7,200円（合計28％引き）です。', '39,900円の30％引きは27,930円です。', '10,000円の品を7,500円で買うと25％引きです。'],
    faq: [['割引後の価格の求め方は？', '元の価格に (1 − 割引率 ÷ 100) を掛けます。10,000円の20％引きは 10,000 × 0.8 = 8,000円で、2,000円お得です。'], ['割引を2回重ねたときの計算は？', '1つ目の割引率と、任意の追加割引率を入力してください。2つ目は割引後の金額にかかるので、20％と10％は合計30％ではなく28％引きです。'], ['端数はどう処理しますか？', 'セール価格は円単位で四捨五入します。お店によっては切り捨てのこともあるので、会計時の金額を確認してください。']],
    h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '参考用の計算です。',
    topHome: '/ja/', topText: '毎日ウェブゲーム →', nav: [['/calc/discount/', '한국어 (ko)'], ['/en/calc/discount/', 'English (en)'], ['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/age/', '満年齢計算機'], ['/ja/', '毎日ウェブゲーム ホーム']], navLabel: '言語とホーム',
    foot: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。',
    app: '割引計算機',
  },
  es: {
    og: 'es_ES', brand: 'Calculadoras diarias', name: 'Calculadora de descuento',
    title: 'Calculadora de descuento – Precio final con X% | Juego Web Diario',
    desc: 'Calcula el precio final y cuánto ahorras con un descuento. Gratis, sin registro.',
    lead: 'Calcula el precio final y cuánto ahorras con un descuento. Gratis, sin registro.',
    leadNote: 'Si hay un segundo descuento, añádelo para ver la tasa real combinada.',
    modes: [['rate', 'Calcular el precio final'], ['sale', 'Calcular el % de descuento']], modeLabel: 'Modo de cálculo',
    labels: { p: 'Precio original', r: 'Descuento (%)', r2: 'Descuento extra (%, opcional)', s: 'Precio final' },
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene los números que escribiste.',
    how: ['Precio final = precio original × (1 − descuento), redondeado a un número entero.', 'Los descuentos sucesivos se multiplican: (1 − 20%) × (1 − 10%) = 0,72, es decir, un 28% en total.', '% de descuento = (precio original − precio final) ÷ precio original × 100.'],
    ex: ['Un precio de 100 con 20% de descuento y luego otro 10% queda en 72 (28% en total).', '39,90 con 30% de descuento son 27,93, que se muestra como 28 al redondear.', 'Comprar por 75 algo que cuesta 100 es un 25% de descuento.'],
    faq: [['¿Cómo calculo el precio final con descuento?', 'Multiplica el precio original por (1 − descuento ÷ 100). Por ejemplo, 100 con 20% de descuento es 100 × 0,8 = 80, así que ahorras 20.'], ['¿Cómo se redondea el resultado?', 'El precio final se redondea a un número entero. Algunas tiendas redondean hacia abajo, así que comprueba el precio al pagar.'], ['¿Incluye impuestos o comisiones?', 'No. El cálculo no incluye impuestos, envío ni comisiones. Súmalos aparte si los necesitas.']],
    h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Solo como referencia. Comprueba tú las cifras importantes.',
    topHome: '/es/', topText: 'Juego Web Diario →', nav: [['/calc/discount/', '한국어 (ko)'], ['/en/calc/discount/', 'English (en)'], ['/ja/calc/discount/', '日本語 (ja)'], ['/pt-br/calc/discount/', 'Português (pt-br)'], ['/es/calc/percent/', 'Calculadora de porcentaje'], ['/es/calc/unit/', 'Conversor de unidades'], ['/es/calc/interest/', 'Calculadora de interés compuesto'], ['/es/', 'Inicio de Juego Web Diario']], navLabel: 'Idiomas e inicio',
    foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    app: 'Calculadora de descuento',
  },
  'pt-br': {
    og: 'pt_BR', brand: 'Calculadoras diárias', name: 'Calculadora de desconto',
    title: 'Calculadora de desconto – Preço final com X% | Jogo Web Diário',
    desc: 'Calcule o preço final e quanto você economiza com um desconto. Grátis, sem cadastro.',
    lead: 'Calcule o preço final e quanto você economiza com um desconto. Grátis, sem cadastro.',
    leadNote: 'Se houver um segundo desconto, adicione-o para ver a taxa real combinada.',
    modes: [['rate', 'Calcular o preço final'], ['sale', 'Calcular o % de desconto']], modeLabel: 'Modo de cálculo',
    labels: { p: 'Preço original', r: 'Desconto (%)', r2: 'Desconto extra (%, opcional)', s: 'Preço final' },
    result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas os números que você digitou.',
    how: ['Preço final = preço original × (1 − desconto), arredondado para um número inteiro.', 'Descontos em sequência se multiplicam: (1 − 20%) × (1 − 10%) = 0,72, ou seja, 28% no total.', '% de desconto = (preço original − preço final) ÷ preço original × 100.'],
    ex: ['Um preço de 100 com 20% de desconto e depois mais 10% fica em 72 (28% no total).', '39,90 com 30% de desconto dá 27,93, exibido como 28 ao arredondar.', 'Comprar por 75 algo que custa 100 é 25% de desconto.'],
    faq: [['Como calculo o preço final com desconto?', 'Multiplique o preço original por (1 − desconto ÷ 100). Por exemplo, 100 com 20% de desconto é 100 × 0,8 = 80, então você economiza 20.'], ['Como o resultado é arredondado?', 'O preço final é arredondado para um número inteiro. Algumas lojas arredondam para baixo, então confira o valor no pagamento.'], ['Inclui impostos ou taxas?', 'Não. O cálculo não inclui impostos, frete nem taxas. Some-os à parte se precisar.']],
    h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Apenas para referência. Confira você mesmo os valores importantes.',
    topHome: '/pt-br/', topText: 'Jogo Web Diário →', nav: [['/calc/discount/', '한국어 (ko)'], ['/en/calc/discount/', 'English (en)'], ['/ja/calc/discount/', '日本語 (ja)'], ['/es/calc/discount/', 'Español (es)'], ['/pt-br/calc/percent/', 'Calculadora de porcentagem'], ['/pt-br/calc/unit/', 'Conversor de unidades'], ['/pt-br/calc/interest/', 'Calculadora de juros compostos'], ['/pt-br/', 'Início do Jogo Web Diário']], navLabel: 'Idiomas e início',
    foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    app: 'Calculadora de desconto',
  },
};
function discountLocPage(lang) {
  const t = DISCOUNT_LOC[lang], canon = DISCOUNT_URL[lang], D = DISC_TX[lang];
  const r = compute('discount', {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const L = t.labels, form = seg('rate', t.modes).replace('aria-label="계산 방식"', `aria-label="${esc(t.modeLabel)}"`) + numF('p', L.p, D.defP, '') + numF('r', L.r, '20', 'rate', '%') + numF('r2', L.r2, '10', 'rate', '%') + numF('s', L.s, D.defS, 'sale');
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${form}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${t.nav.map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: 'discount', lang, og: t.og, alts: DISCOUNT_ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}

// ---------- 1207-09: 단위 변환기·이자 계산기 en·ja (unit·interest 2종, 계산은 ko 와 같은 convert()·interest()·calc-ui) ----------
const U2 = (slug) => ({ ko: url(slug), en: `${SITE}/en/calc/${slug}/`, ja: `${SITE}/ja/calc/${slug}/`, es: `${SITE}/es/calc/${slug}/`, 'pt-br': `${SITE}/pt-br/calc/${slug}/` });
const UNIT_URL = U2('unit'), INTEREST_URL = U2('interest');
const ALTS_OF = (u) => `\n<link rel="alternate" hreflang="ko" href="${u.ko}"><link rel="alternate" hreflang="en" href="${u.en}"><link rel="alternate" hreflang="ja" href="${u.ja}"><link rel="alternate" hreflang="es" href="${u.es}"><link rel="alternate" hreflang="pt-br" href="${u['pt-br']}"><link rel="alternate" hreflang="x-default" href="${u.ko}">`;
const UNIT_ALTS = ALTS_OF(UNIT_URL), INTEREST_ALTS = ALTS_OF(INTEREST_URL);
const NAV_EN = [['/en/calc/percent/', 'Percentage calculator'], ['/en/calc/discount/', 'Discount calculator'], ['/en/calc/vat/', 'VAT calculator'], ['/en/calc/date/', 'Date calculator'], ['/en/calc/dday/', 'D-day calculator'], ['/en/calc/age/', 'Korean age calculator']];
const NAV_JA = [['/ja/calc/percent/', 'パーセント計算機'], ['/ja/calc/discount/', '割引計算機'], ['/ja/calc/vat/', '消費税計算機'], ['/ja/calc/date/', '日付計算機'], ['/ja/calc/dday/', 'D-day計算機'], ['/ja/calc/age/', '満年齢計算機']];
const EXTRA_NAV = { es: [['/es/calc/percent/', 'Calculadora de porcentaje'], ['/es/calc/unit/', 'Conversor de unidades'], ['/es/calc/discount/', 'Calculadora de descuento'], ['/es/calc/interest/', 'Calculadora de interés compuesto'], ['/es/calc/date/', 'Calculadora de fechas'], ['/es/calc/vat/', 'Calculadora de IVA']], 'pt-br': [['/pt-br/calc/percent/', 'Calculadora de porcentagem'], ['/pt-br/calc/unit/', 'Conversor de unidades'], ['/pt-br/calc/discount/', 'Calculadora de desconto'], ['/pt-br/calc/interest/', 'Calculadora de juros compostos'], ['/pt-br/calc/date/', 'Calculadora de datas'], ['/pt-br/calc/vat/', 'Calculadora de IVA/imposto']], en: [['/en/calc/unit/', 'Unit converter'], ['/en/calc/interest/', 'Compound interest calculator']], ja: [['/ja/calc/unit/', '単位変換'], ['/ja/calc/interest/', '複利計算機']] };
const LOCFOOT = { en: '© Daily Web Game · playtoday.cloud · <a href="/en/about/">About</a> · <a href="/en/privacy/">Privacy</a> · For reference only.', ja: '© 毎日ウェブゲーム · playtoday.cloud · <a href="/ja/about/">概要</a> · <a href="/ja/privacy/">プライバシー</a> · 参考用の計算です。' };
const COMMON_EN = { og: 'en_US', brand: 'Daily Calculators', result: 'Result', copy: 'Copy result', share: 'Share result', shareNote: 'Sharing is optional. The link only contains the numbers you entered.', h2: { how: 'How it is calculated', ex: 'Examples', faq: 'FAQ' }, note: 'For reference only. Check important figures yourself.', topHome: '/en/', topText: 'Daily Web Game →', navLabel: 'Languages and home', foot: LOCFOOT.en };
const COMMON_JA = { og: 'ja_JP', brand: '今日の計算機', result: '結果', copy: '結果をコピー', share: '結果を共有', shareNote: '共有は任意です。リンクには入力した数字だけが入ります。', h2: { how: '計算方法', ex: '例', faq: 'よくある質問' }, note: '参考用の計算です。', topHome: '/ja/', topText: '毎日ウェブゲーム →', navLabel: '言語とホーム', foot: LOCFOOT.ja };
const navFor = (slug, lang) => (lang === 'es' || lang === 'pt-br') ? [[`/calc/${slug}/`, '한국어 (ko)'], ...['en', 'ja', 'es', 'pt-br'].filter((l) => l !== lang).map((l) => [`/${l}/calc/${slug}/`, { en: 'English (en)', ja: '日本語 (ja)', es: 'Español (es)', 'pt-br': 'Português (pt-br)' }[l]]), ...EXTRA_NAV[lang].filter(([h]) => !h.endsWith(`/${slug}/`)), [`/${lang}/`, lang === 'es' ? 'Inicio de Juego Web Diario' : 'Início do Jogo Web Diário']] : [[`/calc/${slug}/`, '한국어 (ko)'], [`/${lang === 'en' ? 'ja' : 'en'}/calc/${slug}/`, lang === 'en' ? '日本語 (ja)' : 'English (en)'], ...(lang === 'en' ? NAV_EN : NAV_JA), ...EXTRA_NAV[lang].filter(([h]) => !h.endsWith(`/${slug}/`)), [`/${lang}/`, lang === 'en' ? 'Daily Web Game home' : '毎日ウェブゲーム ホーム']];
export const UNIT_LOC = {
  en: { ...COMMON_EN, name: 'Unit converter',
    title: 'Unit Converter – Length, Weight, Area & More | Daily Web Game',
    desc: 'Pick a category, enter a value and convert between units instantly. Free, no sign-up.',
    lead: 'Pick a category, enter a value and convert between units instantly. Free, no sign-up.', leadNote: 'Length, weight, area, temperature and volume, with the other units shown below.',
    labels: { c: 'Category', x: 'Value', f: 'From unit', t: 'To unit' },
    how: ['Every unit is converted to a base unit (meter, kilogram, square meter, liter) and then to the unit you chose.', 'Temperature uses formulas, not ratios: °F = °C × 9/5 + 32, K = °C + 273.15.', '1 inch = 2.54 cm, 1 pound = 0.45359237 kg, 1 US gallon = 3.785411784 L.'],
    ex: ['1 inch is 2.54 cm.', '212 °F is 100 °C.', '1 pound is about 0.4536 kg.'],
    faq: [['How many centimeters are in an inch?', 'One inch is exactly 2.54 centimeters. Choose Length, enter 1 with From unit set to Inch and To unit set to Centimeter.'], ['How many decimal places are shown?', 'Results are shown to four decimal places and rounded after that. Round again yourself if you need fewer digits.'], ['What are Pyeong, Geun, Don and Doe?', 'They are traditional Korean units: 1 pyeong is about 3.31 m², 1 geun is 600 g of meat, 1 don is 3.75 g and 1 doe is 1.8 L. They are included because Korean sources still use them.']],
    app: 'Unit converter' },
  ja: { ...COMMON_JA, name: '単位変換',
    title: '単位変換 – 長さ・重さ・面積をすぐ換算 | 毎日ウェブゲーム',
    desc: '分類を選んで数値を入力すると、単位をすぐ換算できます。登録不要で無料です。',
    lead: '分類を選んで数値を入力すると、単位をすぐ換算できます。登録不要で無料です。', leadNote: '長さ・重さ・面積・温度・体積に対応し、他の単位の値も下に表示します。',
    labels: { c: '分類', x: '値', f: '換算前の単位', t: '換算後の単位' },
    how: ['すべての単位をいったん基準単位（メートル・キログラム・平方メートル・リットル）に直してから、選んだ単位に換算します。', '温度は比率ではなく式で換算します：℉ = ℃ × 9/5 + 32、K = ℃ + 273.15。', '1インチ = 2.54cm、1ポンド = 0.45359237kg、1米ガロン = 3.785411784L です。'],
    ex: ['1インチは2.54cmです。', '華氏212度は摂氏100度です。', '1ポンドは約0.4536kgです。'],
    faq: [['1インチは何cmですか？', '1インチはちょうど2.54cmです。「長さ」を選び、値に1、換算前をインチ、換算後をセンチメートルにしてください。'], ['小数点は何桁まで表示しますか？', '結果は小数第4位まで表示し、それ以下は四捨五入します。桁数を減らしたいときは、ご自身で丸めてください。'], ['坪・斤・ドン・ドエとは何ですか？', '韓国で使われる伝統的な単位です。1坪は約3.31㎡、1斤は肉の場合600g、1ドンは3.75g、1ドエは1.8Lです。韓国の資料でいまも使われるため含めています。']],
    app: '単位変換' },
  es: { og: 'es_ES', brand: 'Calculadoras diarias', result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene los números que escribiste.', h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Solo como referencia. Comprueba tú las cifras importantes.', topHome: '/es/', topText: 'Juego Web Diario →', navLabel: 'Idiomas e inicio', foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    name: 'Conversor de unidades',
    title: 'Conversor de unidades – Longitud, peso y área | Juego Web Diario',
    desc: 'Elige una categoría, escribe un valor y convierte entre unidades al instante. Gratis, sin registro.',
    lead: 'Elige una categoría, escribe un valor y convierte entre unidades al instante. Gratis, sin registro.', leadNote: 'Longitud, peso, área, temperatura y volumen, con las demás unidades debajo.',
    labels: { c: 'Categoría', x: 'Valor', f: 'De la unidad', t: 'A la unidad' },
    how: ['Cada unidad se convierte primero a una unidad base (metro, kilogramo, metro cuadrado, litro) y después a la que elegiste.', 'La temperatura usa fórmulas, no proporciones: °F = °C × 9/5 + 32, K = °C + 273,15.', '1 pulgada = 2,54 cm, 1 libra = 0,45359237 kg, 1 galón estadounidense = 3,785411784 L.'],
    ex: ['1 pulgada son 2,54 cm.', '212 °F son 100 °C.', '1 libra son unos 0,4536 kg.'],
    faq: [['¿Cuántos centímetros tiene una pulgada?', 'Una pulgada son exactamente 2,54 centímetros. Elige Longitud, escribe 1 con la unidad de origen en Pulgada y la de destino en Centímetro.'], ['¿Cuántos decimales se muestran?', 'Los resultados muestran hasta cuatro decimales y se redondean a partir de ahí. Si necesitas menos, redondea tú el resultado.'], ['¿Qué son pyeong, geun, don y doe?', 'Son unidades tradicionales coreanas: 1 pyeong son unos 3,31 m², 1 geun son 600 g de carne, 1 don son 3,75 g y 1 doe son 1,8 L. Se incluyen porque las fuentes coreanas aún las usan.']],
    app: 'Conversor de unidades' },
  'pt-br': { og: 'pt_BR', brand: 'Calculadoras diárias', result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas os números que você digitou.', h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Apenas para referência. Confira você mesmo os valores importantes.', topHome: '/pt-br/', topText: 'Jogo Web Diário →', navLabel: 'Idiomas e início', foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    name: 'Conversor de unidades',
    title: 'Conversor de unidades – Comprimento, peso e área | Jogo Web Diário',
    desc: 'Escolha uma categoria, digite um valor e converta entre unidades na hora. Grátis, sem cadastro.',
    lead: 'Escolha uma categoria, digite um valor e converta entre unidades na hora. Grátis, sem cadastro.', leadNote: 'Comprimento, peso, área, temperatura e volume, com as outras unidades logo abaixo.',
    labels: { c: 'Categoria', x: 'Valor', f: 'Da unidade', t: 'Para a unidade' },
    how: ['Cada unidade é convertida primeiro para uma unidade base (metro, quilograma, metro quadrado, litro) e depois para a que você escolheu.', 'A temperatura usa fórmulas, não proporções: °F = °C × 9/5 + 32, K = °C + 273,15.', '1 polegada = 2,54 cm, 1 libra = 0,45359237 kg, 1 galão americano = 3,785411784 L.'],
    ex: ['1 polegada tem 2,54 cm.', '212 °F são 100 °C.', '1 libra tem cerca de 0,4536 kg.'],
    faq: [['Quantos centímetros tem uma polegada?', 'Uma polegada tem exatamente 2,54 centímetros. Escolha Comprimento, digite 1 com a unidade de origem em Polegada e a de destino em Centímetro.'], ['Quantas casas decimais são mostradas?', 'Os resultados mostram até quatro casas decimais e são arredondados a partir daí. Se precisar de menos, arredonde você mesmo.'], ['O que são pyeong, geun, don e doe?', 'São unidades tradicionais coreanas: 1 pyeong tem cerca de 3,31 m², 1 geun são 600 g de carne, 1 don são 3,75 g e 1 doe são 1,8 L. Estão incluídas porque fontes coreanas ainda as usam.']],
    app: 'Conversor de unidades' },
};
export const INTEREST_LOC = {
  en: { ...COMMON_EN, name: 'Compound interest calculator',
    title: 'Compound Interest Calculator – Savings Growth | Daily Web Game',
    desc: 'Enter principal, rate and years to see your balance and total interest. Free, no sign-up.',
    lead: 'Enter principal, rate and years to see your balance and total interest. Free, no sign-up.', leadNote: 'Choose simple interest or monthly compounding. Results are before tax.',
    how: ['Savings, simple interest = monthly deposit × n(n+1)/2 × annual rate ÷ 12 (n = number of months).', 'Deposit, simple interest = principal × annual rate × months ÷ 12.', 'Monthly compounding grows each month by annual rate ÷ 12: principal × ((1 + rate ÷ 12)^months − 1). Interest is rounded down to a whole unit.'],
    ex: ['Depositing 100,000 a month for 12 months at 3% simple interest earns 19,500 in interest.', 'A lump-sum deposit of 10,000,000 for 1 year at 3.5% simple interest earns 350,000.', 'The same 10,000,000 at 3% with monthly compounding for 1 year earns 304,159.'],
    faq: [['What is the difference between simple and compound interest?', 'Simple interest is paid only on the original principal. Compound interest is paid on the principal plus the interest already earned, so the balance grows faster the longer you keep it.'], ['Should I pick annual or monthly compounding?', 'This calculator offers simple interest and monthly compounding. Monthly compounding adds interest every month, so it ends slightly higher than the same annual rate with simple interest.'], ['Are taxes included?', 'No. All results are before tax. Tax rules differ by country and account type, so check the rules that apply to you.']],
    app: 'Compound interest calculator' },
  ja: { ...COMMON_JA, name: '複利計算機',
    title: '複利計算機 – 預金の増え方をすぐ計算 | 毎日ウェブゲーム',
    desc: '元本・利率・期間から、満期の金額と利息の合計を計算できます。登録不要で無料です。',
    lead: '元本・利率・期間から、満期の金額と利息の合計を計算できます。登録不要で無料です。', leadNote: '単利と月複利を選べます。結果は税引前です。',
    how: ['積立の単利 = 毎月の入金額 × n(n+1)/2 × 年利 ÷ 12（nは月数）。', '預金の単利 = 元本 × 年利 × 月数 ÷ 12。', '月複利は毎月、年利 ÷ 12 ずつ増えます：元本 × ((1 + 年利 ÷ 12)^月数 − 1)。利息は1円未満を切り捨てます。'],
    ex: ['毎月10万円を12か月、年利3％の単利で積み立てると、利息は19,500円です。', '1,000万円を年利3.5％の単利で1年間預けると、利息は35万円です。', '同じ1,000万円を年利3％の月複利で1年間預けると、利息は304,159円です。'],
    faq: [['単利と複利の違いは？', '単利は元本にだけ利息がつきます。複利は元本に、すでについた利息を足した金額に利息がつくので、預ける期間が長いほど増え方が大きくなります。'], ['年複利と月複利はどちらを選べばよいですか？', 'この計算機では単利と月複利を選べます。月複利は毎月利息が元本に加わるため、同じ年利の単利より満期の金額がわずかに大きくなります。'], ['税金は含まれますか？', 'いいえ。結果はすべて税引前です。税制は国や口座の種類によって異なるので、ご自身の条件を確認してください。']],
    app: '複利計算機' },
  es: { og: 'es_ES', brand: 'Calculadoras diarias', result: 'Resultado', copy: 'Copiar resultado', share: 'Compartir resultado', shareNote: 'Compartir es opcional. El enlace solo contiene los números que escribiste.', h2: { how: 'Cómo se calcula', ex: 'Ejemplos', faq: 'Preguntas frecuentes' }, note: 'Solo como referencia. Comprueba tú las cifras importantes.', topHome: '/es/', topText: 'Juego Web Diario →', navLabel: 'Idiomas e inicio', foot: '© Juego Web Diario · playtoday.cloud · <a href="/es/about/">Acerca de</a> · <a href="/es/privacy/">Privacidad</a> · Solo como referencia.',
    name: 'Calculadora de interés compuesto',
    title: 'Calculadora de interés compuesto – Capital e intereses | Juego Web Diario',
    desc: 'Calcula el capital final y los intereses según tasa y plazo. Gratis, sin registro.',
    lead: 'Calcula el capital final y los intereses según tasa y plazo. Gratis, sin registro.', leadNote: 'Elige interés simple o capitalización mensual. Los resultados son antes de impuestos.',
    how: ['Ahorro con interés simple = cuota mensual × n(n+1)/2 × tasa anual ÷ 12 (n = número de meses).', 'Depósito con interés simple = capital × tasa anual × meses ÷ 12.', 'La capitalización mensual suma cada mes la tasa anual ÷ 12: capital × ((1 + tasa ÷ 12)^meses − 1). El interés se redondea hacia abajo a una unidad entera.'],
    ex: ['Ahorrar 100.000 al mes durante 12 meses al 3% de interés simple genera 19.500 de intereses.', 'Un depósito único de 10.000.000 durante 1 año al 3,5% de interés simple genera 350.000.', 'Los mismos 10.000.000 al 3% con capitalización mensual durante 1 año generan 304.159.'],
    faq: [['¿Cómo se calcula el interés compuesto?', 'Cada mes se suma al capital el interés ganado (tasa anual ÷ 12), y el mes siguiente el interés se calcula sobre el nuevo total. Por eso crece más rápido que el interés simple.'], ['¿Cómo se redondean los resultados?', 'El interés se redondea hacia abajo a una unidad entera y los importes se muestran sin decimales. Tu banco puede redondear de otra forma.'], ['¿Se incluyen impuestos y comisiones?', 'No. Todos los resultados son antes de impuestos y no incluyen comisiones. Las normas varían según el país y el tipo de cuenta, así que consulta las que te apliquen.']],
    app: 'Calculadora de interés compuesto' },
  'pt-br': { og: 'pt_BR', brand: 'Calculadoras diárias', result: 'Resultado', copy: 'Copiar resultado', share: 'Compartilhar resultado', shareNote: 'Compartilhar é opcional. O link contém apenas os números que você digitou.', h2: { how: 'Como é calculado', ex: 'Exemplos', faq: 'Perguntas frequentes' }, note: 'Apenas para referência. Confira você mesmo os valores importantes.', topHome: '/pt-br/', topText: 'Jogo Web Diário →', navLabel: 'Idiomas e início', foot: '© Jogo Web Diário · playtoday.cloud · <a href="/pt-br/about/">Sobre</a> · <a href="/pt-br/privacy/">Privacidade</a> · Apenas para referência.',
    name: 'Calculadora de juros compostos',
    title: 'Calculadora de juros compostos – Montante e juros | Jogo Web Diário',
    desc: 'Calcule o montante final e os juros por taxa e prazo. Grátis, sem cadastro.',
    lead: 'Calcule o montante final e os juros por taxa e prazo. Grátis, sem cadastro.', leadNote: 'Escolha juros simples ou capitalização mensal. Os resultados são antes de impostos.',
    how: ['Poupança com juros simples = aporte mensal × n(n+1)/2 × taxa anual ÷ 12 (n = número de meses).', 'Depósito com juros simples = capital × taxa anual × meses ÷ 12.', 'A capitalização mensal soma a cada mês a taxa anual ÷ 12: capital × ((1 + taxa ÷ 12)^meses − 1). Os juros são arredondados para baixo para uma unidade inteira.'],
    ex: ['Poupar 100.000 por mês durante 12 meses a 3% de juros simples rende 19.500 de juros.', 'Um depósito único de 10.000.000 por 1 ano a 3,5% de juros simples rende 350.000.', 'Os mesmos 10.000.000 a 3% com capitalização mensal por 1 ano rendem 304.159.'],
    faq: [['Como são calculados os juros compostos?', 'A cada mês os juros ganhos (taxa anual ÷ 12) são somados ao capital, e no mês seguinte os juros são calculados sobre o novo total. Por isso cresce mais rápido que os juros simples.'], ['Como os resultados são arredondados?', 'Os juros são arredondados para baixo para uma unidade inteira e os valores aparecem sem casas decimais. Seu banco pode arredondar de outra forma.'], ['Impostos e taxas estão incluídos?', 'Não. Todos os resultados são antes de impostos e não incluem taxas. As regras variam por país e tipo de conta, então confira as que se aplicam a você.']],
    app: 'Calculadora de juros compostos' },
};
function locCalc(slug, lang, T, URLS, ALTS, formFn) {
  const t = T[lang], canon = URLS[lang];
  const r = compute(slug, {}, asOf, lang);
  const res = `<section class="card" id="calc-result" aria-live="polite"><span class="muted" style="font-size:13px">${esc(t.result)}</span><div id="calc-main">${esc(r?.main ?? '')}</div><p id="calc-formula">${esc(r?.formula ?? '')}</p><dl id="calc-lines">${(r?.lines ?? []).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<div class="acts"><button type="button" class="btn" id="calc-copy">${esc(t.copy)}</button><button type="button" class="btn pri" id="calc-share">${esc(t.share)}</button></div><p class="note" style="margin:8px 0 0">${esc(t.shareNote)}</p></section>`;
  const body = `<h1>${esc(t.name)}</h1><p class="muted">${esc(t.lead)} ${esc(t.leadNote)}</p>
<div class="calc"><form class="card" id="calc-form" autocomplete="off" novalidate>${formFn(lang, t)}</form>${res}</div>
<h2>${esc(t.h2.how)}</h2><ul class="how">${t.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(t.h2.ex)}</h2><ul class="how">${t.ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<section class="faq"><h2>${esc(t.h2.faq)}</h2>${t.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<p class="note">${esc(t.note)}</p>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebApplication', name: t.app, url: canon, description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, browserRequirements: 'JavaScript', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t.brand, item: canon }, { '@type': 'ListItem', position: 2, name: t.name, item: canon }] },
    FAQ_LD(t.faq)] };
  const nav = `<nav class="more" aria-label="${esc(t.navLabel)}">${navFor(slug, lang).map(([h, x]) => `<a href="${h}">${esc(x)}</a>`).join('')}</nav>`;
  return doc({ title: t.title, desc: t.desc, canon, ld, body, page: slug, lang, og: t.og, alts: ALTS, brand: t.brand, top: `<a href="${t.topHome}" class="muted">${esc(t.topText)}</a>`, nav, foot: t.foot, siteImg: lang, script: '<script type="module" src="/js/calc-ui.js"></script>' });
}
const unitForm = (lang, t) => { const X = UNIT_TX[lang], L = t.labels, opts = Object.keys(UNITS.length.u).map((k) => [k, unitName('length', k, lang)]); return sel('c', L.c, Object.keys(UNITS).map((k) => [k, unitCat(k, lang)]), 'length', '') + numF('x', L.x, X.defX, '') + sel('f', L.f, opts, 'm', '') + sel('t', L.t, opts, 'in', ''); };
const interestForm = (lang) => { const X = INT_TX[lang], L = X.lab; return sel('k', L.k, X.kind, 'savings', '') + numF('p', L.p, '300000', '') + numF('n', L.n, '12', '', X.units.n) + numF('r', L.r, '3.5', '', X.units.r) + sel('q', L.q, X.meth, 'simple', ''); };
const unitLocPage = (lang) => locCalc('unit', lang, UNIT_LOC, UNIT_URL, UNIT_ALTS, unitForm);
const interestLocPage = (lang) => locCalc('interest', lang, INTEREST_LOC, INTEREST_URL, INTEREST_ALTS, interestForm);

const HUB = {
  title: '오늘 계산기 - 퍼센트·날짜·D-day·만 나이 등 10종 | 오늘 계산기',
  desc: '퍼센트·날짜·D-day·평수·만 나이·시급·부가세·할인율·단위·이자까지 자주 쓰는 계산기 10종을 설치와 가입 없이 바로 써요. 오늘 날짜가 기본값이라 입력도 간단해요.',
  faq: [['무료인가요?', '네. 설치·가입 없이 무료로 써요. 입력한 숫자는 서버에 저장하지 않아요.'], ['계산 결과를 믿어도 되나요?', '공식과 시험값으로 확인했지만 참고용이에요. 세금·급여처럼 중요한 금액은 기관·회사 기준을 따르세요.'], ['결과를 다른 사람에게 보낼 수 있나요?', '결과 공유 버튼을 누르면 입력값이 담긴 링크가 만들어져요. 공유는 선택이에요.']],
};
function hubPage() {
  const body = `<h1>오늘 계산기 10종</h1><p class="muted">자주 찾는 생활 계산기를 한곳에 모았어요. 숫자를 넣으면 버튼 없이 바로 결과가 나와요.</p>
<p id="calc-today" class="muted" style="font-size:14px"></p>
<div class="grid">${SLUGS.map((s) => `<a class="card" href="/calc/${s}/"><b>${C[s].icon} ${C[s].name}</b><p class="muted">${esc(C[s].lead)}</p></a>`).join('')}</div>
<section class="faq"><h2>자주 묻는 질문</h2>${HUB.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', name: '오늘 계산기', url: url(''), description: HUB.desc, inLanguage: 'ko', hasPart: SLUGS.map((s) => ({ '@type': 'WebApplication', name: C[s].name, url: url(s), applicationCategory: 'UtilitiesApplication', offers: { '@type': 'Offer', price: 0, priceCurrency: 'KRW' } })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '매일웹겜', item: `${SITE}/ko/` }, { '@type': 'ListItem', position: 2, name: BRAND, item: url('') }] },
    FAQ_LD(HUB.faq)] };
  return doc({ title: HUB.title, desc: HUB.desc, canon: url(''), ld, body, page: 'hub', script: '<script type="module">import{kstToday,withWd}from"/js/calc-core.js";document.getElementById("calc-today").textContent="오늘은 "+withWd(kstToday())+" (한국 시간)";</script>' });
}

export function buildCalc() {
  const out = [];
  mkdirSync(`${ROOT}public/calc`, { recursive: true });
  writeFileSync(`${ROOT}public/calc/index.html`, hubPage()); out.push(url(''));
  for (const s of SLUGS) { mkdirSync(`${ROOT}public/calc/${s}`, { recursive: true }); writeFileSync(`${ROOT}public/calc/${s}/index.html`, calcPage(s)); out.push(url(s)); }
  writeFileSync(`${ROOT}public/calc/rates.json`, JSON.stringify(RATES, null, 2) + '\n');
  for (const l of ['en', 'ja']) { mkdirSync(`${ROOT}public/${l}/calc/dday`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/dday/index.html`, ddayLocPage(l)); out.push(DDAY_URL[l]); mkdirSync(`${ROOT}public/${l}/calc/age`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/age/index.html`, ageLocPage(l)); out.push(AGE_URL[l]); mkdirSync(`${ROOT}public/${l}/calc/date`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/date/index.html`, dateLocPage(l)); out.push(DATE_URL[l]); mkdirSync(`${ROOT}public/${l}/calc/vat`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/vat/index.html`, vatLocPage(l)); out.push(VAT_URL[l]); mkdirSync(`${ROOT}public/${l}/calc/percent`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/percent/index.html`, percentLocPage(l)); out.push(PERCENT_URL[l]); mkdirSync(`${ROOT}public/${l}/calc/discount`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/discount/index.html`, discountLocPage(l)); out.push(DISCOUNT_URL[l]); for (const [sl, fn, U] of [['unit', unitLocPage, UNIT_URL], ['interest', interestLocPage, INTEREST_URL]]) { mkdirSync(`${ROOT}public/${l}/calc/${sl}`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/${sl}/index.html`, fn(l)); out.push(U[l]); } }
  for (const l of ['es', 'pt-br']) { for (const [sl, fn, U] of [['percent', percentLocPage, PERCENT_URL], ['unit', unitLocPage, UNIT_URL], ['discount', discountLocPage, DISCOUNT_URL], ['interest', interestLocPage, INTEREST_URL], ['date', dateLocPage, DATE_URL], ['vat', vatLocPage, VAT_URL]]) { mkdirSync(`${ROOT}public/${l}/calc/${sl}`, { recursive: true }); writeFileSync(`${ROOT}public/${l}/calc/${sl}/index.html`, fn(l)); out.push(U[l]); } }
  return out;
}

// 홈(ko) '오늘 계산기' 섹션: 카드 6개 + 전체 10종 링크. 오늘 값 미리보기 줄은 calc-home 인라인 모듈이 KST 로 채운다.
const HOME6 = ['percent', 'date', 'dday', 'age', 'pyeong', 'wage'];
export const CALC_HOME = `<section class="calc-home" aria-label="오늘 계산기"><h2 style="margin:14px 0 8px;font-size:20px">오늘 계산기 <span class="muted" style="font-size:13px;font-weight:400">숫자만 넣으면 바로</span></h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px">${HOME6.map((s) => `<a class="card" data-calc-card="${s}" href="/calc/${s}/" style="text-decoration:none;color:inherit;padding:14px"><b style="font-size:16px">${C[s].icon} ${C[s].name}</b><p class="muted" style="margin:4px 0 0;font-size:13px" data-calc-prev>${esc(C[s].kw)}</p></a>`).join('')}</div>
<p style="margin:10px 0 14px;font-size:14px"><a href="/calc/">전체 10종 보기 →</a> <span class="muted">부가세 · 할인율 · 단위 · 이자</span></p>
<script type="module">import{todayPreview}from"/js/calc-core.js";const p=todayPreview();for(const a of document.querySelectorAll("[data-calc-card]")){const e=a.querySelector("[data-calc-prev]");if(p[a.dataset.calcCard])e.textContent=p[a.dataset.calcCard];}</script></section>`;
export const CALC_FOOTER_LINKS = `<a href="/calc/">오늘 계산기</a>`;

if (import.meta.url === `file://${process.argv[1]}`) console.log(buildCalc().join('\n'));
