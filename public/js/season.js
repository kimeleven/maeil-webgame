import { fixOne } from './calc-core.js';
// Season copy windows (KST). Home hero shows spans whose [from, until) contains now.
export const SEASON1_END = Date.parse('2026-11-13T00:00:00+09:00'); // 1794495600000, after the exam
export const SEASON2_END = Date.parse('2026-12-01T00:00:00+09:00'); // 1796050800000
export const SEASON3_END = Date.parse('2027-01-01T00:00:00+09:00'); // 1798729200000, December window
export const inWindow = (now, from, until) => now >= from && now < until;
export function applySeason(root = document, now = Date.now()) {
  root.querySelectorAll('[data-from][data-until]').forEach((el) => { el.hidden = !inWindow(now, +el.dataset.from, +el.dataset.until); });
}
// 공유 텍스트 시즌 문구 (1127-09): 12/1~12/25(KST)에만 D-{n} 문구를 뒤에 덧붙인다. 기간 밖은 ''.
export const XMAS_SHARE_UNTIL = Date.parse('2026-12-26T00:00:00+09:00');
export const NEWYEAR2_UNTIL = Date.parse('2027-01-08T00:00:00+09:00');
export function seasonShareSuffix(D, now = Date.now()) {
  // 1226-09: 1/1 00:00~1/8 00:00(KST) 연초 꼬리(share.newyear2, 치환 없음, ja는 키 없음 → '').
  if (inWindow(now, SEASON3_END, NEWYEAR2_UNTIL)) { const n2 = D && D.share && D.share.newyear2; return n2 ? ' ' + fixOne(n2) : ''; }
  // 1225-21: 12/26 00:00~12/31 24:00(KST)은 새해 꼬리(share.newyear, ja는 키 없음 → ''). 12/1~12/25는 기존 그대로.
  if (inWindow(now, XMAS_SHARE_UNTIL, SEASON3_END)) {
    const ny = D && D.share && D.share.newyear;
    return ny ? ' ' + fixOne(ny.replace('{n}', newYearDays(now))) : '';
  }
  const s = D && D.share && D.share.season;
  if (!s || !inWindow(now, SEASON2_END, XMAS_SHARE_UNTIL)) return '';
  const kstDay = Math.floor((now + 9 * 3600e3) / 86400e3), xmas = Math.floor(Date.parse('2026-12-25T00:00:00Z') / 86400e3);
  return ' ' + fixOne(s.replace('{n}', xmas - kstDay));
}
// 1214-21: 12/25 00:00~12/31 24:00(KST) christmas 랜딩의 h1 아래 한 줄·CTA를 새해 문안으로 치환. 밖은 null(정적 문구 유지).
export const NEWYEAR_FROM = Date.parse('2026-12-25T00:00:00+09:00');
export function newYearDays(now = Date.now()) {
  if (!inWindow(now, NEWYEAR_FROM, SEASON3_END)) return null;
  const kstDay = Math.floor((now + 9 * 3600e3) / 86400e3), ny = Math.floor(Date.parse('2027-01-01T00:00:00Z') / 86400e3);
  return ny - kstDay;
}
export function applySeasonAfter(root = document, now = Date.now()) {
  const n = newYearDays(now);
  if (n == null) return;
  root.querySelectorAll('[data-season-after]').forEach((el) => { el.textContent = fixOne(el.dataset.seasonAfter.replace('{n}', n)); });
}
if (typeof document !== 'undefined') { applySeason(document, Date.now()); applySeasonAfter(document, Date.now()); }
// /r/ 도착 화면 시즌 한 줄 (1127-21): 12/1~12/25(KST)에만 D-{n}, 밖은 ''.
export function seasonArrivalLine(D, now = Date.now()) {
  const s = D && D.r && D.r.season;
  if (!s || !inWindow(now, SEASON2_END, XMAS_SHARE_UNTIL)) return '';
  const kstDay = Math.floor((now + 9 * 3600e3) / 86400e3), xmas = Math.floor(Date.parse('2026-12-25T00:00:00Z') / 86400e3);
  return fixOne(s.replace('{n}', xmas - kstDay));
}

// 1128-09: /r/ CTA 클릭 이벤트의 시즌 구분 필드 ('1' = 12/1~12/25 KST 안, '0' = 밖). 개인정보 없음.
export const seasonFlag = (now = Date.now()) => (inWindow(now, SEASON2_END, XMAS_SHARE_UNTIL) ? '1' : '0');
