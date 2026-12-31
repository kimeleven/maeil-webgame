// Anonymous game events (t_287677ef): contract, validation, per-instance rate limit, store, aggregation.
// Stored row = event_id (random per event, retry de-dup only) + allowlisted enums + server receive time (UTC).
// Never stored: IP, user agent, full URL, referrer, names, answers, score, seed, any persistent user id.
import { createHash, randomBytes } from 'node:crypto';
import { LANGS } from './reboot.js';

// share_fail is outside the v1 allowlist: diagnostic only (stays in window.__trackLog / Vercel va), never sent or stored.
export const EVENT_NAMES = ['play_start', 'play_again', 'play_end', 'share_click', 'share_done', 'challenge_land', 'share_result', 'share_cta_click', 'calc_use', 'landing_view', 'landing_cta_click'];
// 1024-21: rush/quiz share funnel reuses the same anonymous table (no schema change). Per game the allowed names:
// rush → play_start(from c|direct), share_click, share_result(via=RESULTS, k=challenge optional), challenge_land; quiz → share_click, share_result.
export const FUNNEL_GAMES = { rush: ['play_start', 'result_land', 'share_click', 'share_result', 'challenge_land', 'share_cta_click'], quiz: ['share_click', 'share_result', 'share_cta_click', 'quiz_start', 'quiz_done', 'result_land'], // 1209-21: 도달 계측(집계 카운트만)
 
  // t_9242a69d: 오늘의 퍼즐(스도쿠·지뢰찾기·단어묶음·2048·솔리테어·노노그램) 공용. 이전엔 퍼즐 페이지가 gev를 안 불러 전송이 0건이었다.
  puzzle: ['play_start', 'share_click'],
  // t_61344aaa: 오늘 계산기. k = slug, via = calc_use 면 계산 방식(mode), share_click 이면 share|copy. 입력값은 보내지 않는다.
  calc: ['calc_use', 'share_click'],
  // t_755c384e: 검색 랜딩 카드. src = SEO_FROMS (landing_view 페이지 로드 1회, landing_cta_click 카드 버튼 1회). ID·쿠키 없음.
  landing: ['landing_view', 'landing_cta_click'],
  // 1219-09: 친구 케미 초대 진입(invite_land)·가입 완료(chem_done). 집계 카운트만.
  chem: ['invite_land', 'chem_done'] };
const QUIZ_FUNNEL = ['quiz_start', 'quiz_done', 'result_land', 'invite_land', 'chem_done'];
export const CALC_SLUGS = ['percent', 'date', 'dday', 'pyeong', 'age', 'wage', 'vat', 'discount', 'unit', 'interest'];
export const CALC_MODES = ['of', 'ratio', 'change', 'apply', 'diff', 'add', 'dday', 'anniv', 'py', 'm2', 'age', 'holiday', 'plain', 'total', 'supply', 'rate', 'sale', 'length', 'weight', 'area', 'temp', 'volume', 'deposit', 'savings'];
export const CALC_SHARE = ['share', 'copy', 'xmas', 'newyear']; // newyear = 신년 랜딩 공유 (1231-09); xmas = christmas 랜딩 공유 버튼 (1203-21)
export const RESULTS = ['shared', 'copied', 'failed', 'cancel'];
// game id → allowed play_end reasons. 'time' = completed (timer ran out / survived); others = early end.
export const GAMES = { magnet: ['time', 'lives'], orbit: ['time', 'hit'], echo: ['time'] };
export const FROMS = ['c', 'direct', 'xmas', 'ny']; // xmas = 시즌 랜딩 CTA ?from=xmas (1214-09)
// magnet inflow source (t_05b366b3): stored in src only. Values outside the list (or empty) are coerced to 'unknown', not rejected.
// t_755c384e: 검색 랜딩 → 게임 카드 앵커(고정 allowlist). 이 밖의 값은 magnet 은 unknown, rush 는 거절(기존과 동일).
export const SEO_FROMS = ['seo-ja-home', 'seo-ja-chem', 'seo-ko-words', 'seo-en-break', 'seo-zh-break', 'seo-ja-break', 'seo-ja-webgame', 'seo-ko-webgame', 'seo-ko-break', 'seo-ko-30sec', 'seo-en-30sec', 'seo-ko-home', 'seo-es-home', 'seo-en-home', 'seo-zh-home', 'seo-pt-home'];
// 1228-21: 홈 30초 링크 클릭 출처(landing 전용). SEO_FROMS 에 넣지 않아 magnet/rush from 허용·집계는 그대로.
export const LANDING_FROMS = [...SEO_FROMS, 'home-30sec'];
export const MAGNET_FROMS = ['reddit-webgames', 'itch', 'direct', 'unknown', 'c', 'xmas', ...SEO_FROMS];
export const METHODS = ['native', 'text', 'link', 'png'];
export const MAX_EVENTS = 20, MAX_BYTES = 16 * 1024, RATE_PER_MIN = 60, MIN_ENDS = 30;

export const EVENTS_SCHEMA = `
CREATE TABLE IF NOT EXISTS game_events (
  event_id     TEXT PRIMARY KEY,
  g            TEXT NOT NULL,
  name         TEXT NOT NULL,
  lang         TEXT NOT NULL,
  src          TEXT NOT NULL,
  reason       TEXT,
  method       TEXT,
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS game_events_received_at ON game_events (received_at)`;

let ready = null;
export function ensureEventsSchema(sql) {
  // App role is DML only (42501 on CREATE) → the table is created once by the owner (db/game_events.sql).
  const run = async (s) => { try { await sql.query(s); } catch (e) { if (e?.code !== '42501') throw e; } };
  if (!ready) ready = (async () => { for (const s of EVENTS_SCHEMA.split(';').map((x) => x.trim()).filter(Boolean)) await run(s); })().catch((e) => { ready = null; throw e; });
  return ready;
}
export function __resetEventsSchema() { ready = null; }

const ID = /^[A-Za-z0-9_-]{16,32}$/;
const ALLOWED_KEYS = new Set(['id', 'name', 'g', 'lang', 'from', 'end', 'via', 'k', 'qa', 'season']);

// → { rows, qa } or { error }. Any field outside the contract rejects the whole batch.
export function validateBatch(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'bad body' };
  if (Object.keys(body).some((k) => k !== 'v' && k !== 'events') || body.v !== 1) return { error: 'bad version' };
  const list = body.events;
  if (!Array.isArray(list) || list.length < 1) return { error: 'no events' };
  if (list.length > MAX_EVENTS) return { error: 'too many events' };
  const rows = [], seen = new Set(); let qa = 0;
  for (const e of list) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return { error: 'bad event' };
    for (const k of Object.keys(e)) if (!ALLOWED_KEYS.has(k)) return { error: 'unknown field' };
    const { id, name, g, lang, end, via } = e;
    let from = e.from ?? (g === 'magnet' ? 'unknown' : 'direct');
    if (g === 'magnet' && !MAGNET_FROMS.includes(from)) from = 'unknown';
    if (typeof id !== 'string' || !ID.test(id)) return { error: 'bad id' };
    if (!EVENT_NAMES.includes(name) && !QUIZ_FUNNEL.includes(name)) return { error: 'bad name' };
    const funnel = Object.hasOwn(FUNNEL_GAMES, g);
    if (!funnel && !Object.hasOwn(GAMES, g)) return { error: 'bad game' };
    if (funnel ? !FUNNEL_GAMES[g].includes(name) : (name === 'challenge_land' || name === 'share_result' || name === 'landing_view' || name === 'landing_cta_click' || QUIZ_FUNNEL.includes(name))) return { error: 'bad name' };
    if (g === 'calc') { if (!CALC_SLUGS.includes(e.k)) return { error: 'bad k' }; if (!(name === 'calc_use' ? CALC_MODES : CALC_SHARE).includes(via)) return { error: 'bad via' }; }
    else if (e.k !== undefined && !(funnel && (name === 'share_result' || (name === 'share_click' && g === 'rush')) && e.k === 'challenge')) return { error: 'bad k' };
    if (!LANGS.includes(lang)) return { error: 'bad lang' };
    if (name === 'share_cta_click' || ((name === 'share_click' || name === 'share_result') && e.from === 'r')) { if ((g !== 'quiz' && g !== 'rush') || e.from !== 'r') return { error: 'bad from' }; }
    else if (g === 'landing') { if (e.from === undefined || !LANDING_FROMS.includes(from)) return { error: 'bad from' }; }
    else if (g !== 'magnet' && !FROMS.includes(from) && !(g === 'rush' && name === 'play_start' && SEO_FROMS.includes(from))) return { error: 'bad from' };
    if (e.qa !== undefined && e.qa !== '1') return { error: 'bad qa' };
    if (e.season !== undefined && (name !== 'share_cta_click' || (e.season !== '0' && e.season !== '1'))) return { error: 'bad season' };
    if (name === 'play_end') { if (!GAMES[g].includes(end) || via !== undefined) return { error: 'bad end' }; }
    else if (end !== undefined) return { error: 'bad end' };
    if (name === 'share_result') { if (!RESULTS.includes(via)) return { error: 'bad via' }; }
    else if (g === 'calc') { /* checked above */ }
    else if (funnel) { if (via !== undefined) return { error: 'bad via' }; }
    else if (name.startsWith('share_')) { if (!METHODS.includes(via)) return { error: 'bad via' }; }
    else if (via !== undefined) return { error: 'bad via' };
    if (e.qa === '1') { qa++; continue; } // QA traffic is dropped, never stored
    if (seen.has(id)) continue;
    seen.add(id);
    rows.push({ id, name, g, lang, src: from, reason: end ?? e.k ?? null, method: via ?? (e.season !== undefined ? 's' + e.season : null) });
  }
  return { rows, qa };
}

const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|puppeteer|playwright|phantom|selenium|python|curl|wget|httpclient|go-http|okhttp|axios|node-fetch|undici/i;
export const isBotUA = (ua) => !ua || BOT_UA.test(String(ua));

// Origin must match this deployment's own host, or EVENTS_ORIGINS (comma list), or localhost in dev.
export function originOk(req, extra = process.env.EVENTS_ORIGINS || '') {
  const origin = String(req.headers?.origin || '');
  if (!origin) return false;
  let o; try { o = new URL(origin); } catch { return false; }
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '').split(',')[0].trim().toLowerCase();
  if (o.host.toLowerCase() === host && (o.protocol === 'https:' || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))) return true;
  const allow = ['https://www.playtoday.cloud', 'https://playtoday.cloud', ...extra.split(',').map((s) => s.trim()).filter(Boolean)];
  return allow.includes(o.origin);
}

// Per-instance sliding window keyed by a salted IP hash (salt is random per instance, rotated hourly,
// never stored; the hash itself only lives in memory for ≤60 s). Serverless instances do not share this
// map, so the effective global limit is 60 × (warm instances) — documented limitation, not a guarantee.
const hits = new Map(); let salt = randomBytes(16).toString('hex'), saltAt = Date.now();
export function rateLimited(req, now = Date.now()) {
  if (now - saltAt > 3_600_000) { salt = randomBytes(16).toString('hex'); saltAt = now; hits.clear(); }
  const ip = String(req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  const key = createHash('sha256').update(salt + ip).digest('hex').slice(0, 20);
  const arr = (hits.get(key) || []).filter((t) => now - t < 60_000);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v.at(-1) > 60_000) hits.delete(k);
  return arr.length > RATE_PER_MIN;
}
export function __resetEventsLimiter() { hits.clear(); }

export async function insertEvents(sql, rows) {
  if (!rows.length) return 0;
  const vals = [], ph = rows.map((r, i) => {
    vals.push(r.id, r.g, r.name, r.lang, r.src, r.reason, r.method);
    const b = i * 7; return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7})`;
  });
  const out = await sql.query(`INSERT INTO game_events (event_id, g, name, lang, src, reason, method) VALUES ${ph.join(',')} ON CONFLICT (event_id) DO NOTHING RETURNING event_id`, vals);
  return out.length;
}

const rate = (num, den) => (den > 0 ? Math.round((num / den) * 10000) / 10000 : 'N/A');

// Aggregate for GET /api/stats → games. Window [start, end) in UTC. Never fills unobserved time with 0.
export async function gameStats(sql, { start, end } = {}) {
  const [m] = await sql`SELECT min(received_at) AS since FROM game_events`;
  const availableSince = m?.since ? new Date(m.since).toISOString() : null;
  const endAt = end ? new Date(end) : new Date();
  const startAt = start ? new Date(start) : new Date(endAt.getTime() - 24 * 3600_000);
  const base = {
    window: { startUtc: startAt.toISOString(), endUtc: endAt.toISOString() },
    availableSince,
    unit: 'events (not users)',
    notes: ['rates are event ratios over play_end, not user ratios', 'share_done = native sheet/clipboard/png save finished, not a confirmed SNS post', 'qa=1 and automation/bot traffic excluded on client and server (best effort, not complete bot detection)'],
  };
  if (!availableSince) return { ...base, observed: false, unobserved: { startUtc: startAt.toISOString(), endUtc: endAt.toISOString(), reason: 'collection not started' }, byGame: null };
  const since = new Date(availableSince);
  const unobserved = startAt < since ? { startUtc: startAt.toISOString(), endUtc: (since < endAt ? since : endAt).toISOString(), reason: 'before collection start (not recoverable, not zero)' } : null;
  if (since >= endAt) return { ...base, observed: false, unobserved, byGame: null };
  const rows = await sql`SELECT g, name, reason, method, src, count(*) AS c FROM game_events
      WHERE received_at >= ${startAt.toISOString()} AND received_at < ${endAt.toISOString()} GROUP BY 1,2,3,4,5`;
  const byGame = {};
  for (const g of Object.keys(GAMES)) byGame[g] = {
    counts: Object.fromEntries(EVENT_NAMES.filter((n) => n !== 'landing_view' && n !== 'landing_cta_click' && n !== 'challenge_land' && n !== 'share_result' && n !== 'share_cta_click' && n !== 'calc_use').map((n) => [n, 0])),
    endReasons: Object.fromEntries(GAMES[g].map((r) => [r, 0])),
    shareMethods: Object.fromEntries(METHODS.map((v) => [v, { click: 0, done: 0 }])),
    ...(g === 'magnet' || g === 'orbit' ? { playStartByFrom: Object.fromEntries(MAGNET_FROMS.map((f) => [f, 0])) } : {}),
  };
  for (const r of rows) {
    const x = byGame[r.g]; if (!x) continue; const c = Number(r.c);
    if (x.counts[r.name] !== undefined) x.counts[r.name] += c;
    if (x.playStartByFrom && r.name === 'play_start') x.playStartByFrom[MAGNET_FROMS.includes(r.src) ? r.src : 'unknown'] += c;
    if (r.name === 'play_end' && x.endReasons[r.reason] !== undefined) x.endReasons[r.reason] += c;
    if (r.method && x.shareMethods[r.method]) x.shareMethods[r.method][r.name === 'share_done' ? 'done' : 'click'] += c;
  }
  for (const [g, x] of Object.entries(byGame)) {
    const ends = x.counts.play_end;
    x.rates = { completion: rate(x.endReasons.time, ends), again: rate(x.counts.play_again, ends), shareClick: rate(x.counts.share_click, ends), shareDone: rate(x.counts.share_done, x.counts.share_click) };
    x.sample = { ends, enough: ends >= MIN_ENDS, label: ends >= MIN_ENDS ? 'ok' : `표본부족(n=${ends})` };
    x.completionRule = g === 'echo' ? 'time only (echo has no early end)' : `time vs ${GAMES[g].filter((r) => r !== 'time').join('|')} (early end)`;
    x.plays = x.counts.play_start;
    x.playsRule = 'play_start (one per run; a restart sends play_again 1 + play_start 1 in every game)';
    if (x.playStartByFrom) x.playStartByFromRule = '?from= allowlist (reddit-webgames|itch|direct|c), else unknown (orbit sends only c|direct); rows before 2026-10-29 deploy were stored as direct|c';
  }
  return { ...base, observed: true, unobserved, byGame };
}

// Rush/quiz share funnel aggregate (1024-21) for GET /api/stats → funnel. Counts events in the window; never fills pre-collection time with 0.
export async function funnelStats(sql, { start, end } = {}) {
  const [m] = await sql`SELECT min(received_at) AS since FROM game_events`;
  const availableSince = m?.since ? new Date(m.since).toISOString() : null;
  const endAt = end ? new Date(end) : new Date();
  const startAt = start ? new Date(start) : new Date(endAt.getTime() - 24 * 3600_000);
  if (!availableSince || new Date(availableSince) >= endAt) return { observed: false, availableSince };
  const rows = await sql`SELECT g, name, src, reason, method, lang, count(*) AS c FROM game_events
      WHERE g IN ('rush','quiz','puzzle','calc','landing','chem') AND received_at >= ${startAt.toISOString()} AND received_at < ${endAt.toISOString()} GROUP BY 1,2,3,4,5,6`;
  const c = { rush: { shareClick: 0, shareResult: Object.fromEntries(RESULTS.map((r) => [r, 0])), challengeShareResult: Object.fromEntries(RESULTS.map((r) => [r, 0])), challengeLand: 0, resultLand: 0, playStart: 0, playStartFromChallenge: 0, playStartByFrom: { c: 0, direct: 0, xmas: 0, ny: 0, ...Object.fromEntries(SEO_FROMS.map((f) => [f, 0])), unknown: 0 }, shareCtaClick: 0, shareCtaClickByLang: {}, shareCtaClickBySeason: { in: 0, out: 0, unknown: 0 }, reshareResult: Object.fromEntries(RESULTS.map((r) => [r, 0])) }, quiz: { quizStart: 0, quizDone: 0, resultLand: 0, shareClick: 0, reshareResult: Object.fromEntries(RESULTS.map((r) => [r, 0])), shareCtaClick: 0, shareCtaClickByLang: {}, shareCtaClickBySeason: { in: 0, out: 0, unknown: 0 }, shareResult: Object.fromEntries(RESULTS.map((r) => [r, 0])) } };
  const chem = { inviteLand: 0, chemDone: 0 };
  const puzzle = { playStart: 0, shareClick: 0 };
  const calc = { calcUse: 0, shareClick: 0, bySlug: Object.fromEntries(CALC_SLUGS.map((k) => [k, { calcUse: 0, shareClick: 0 }])), shareByMethod: { share: 0, copy: 0, xmas: 0, newyear: 0 } };
  const landing = { landingView: 0, ctaClick: 0, playStart: 0, by: Object.fromEntries(LANDING_FROMS.map((f) => [f, { landingView: 0, ctaClick: 0, playStart: 0 }])) };
  for (const r of rows) {
    if (r.g === 'landing') { const b = landing.by[r.src]; if (!b) continue; const n = Number(r.c); if (r.name === 'landing_view') { landing.landingView += n; b.landingView += n; } else if (r.name === 'landing_cta_click') { landing.ctaClick += n; b.ctaClick += n; } continue; }
    if (r.g === 'rush' && r.name === 'play_start' && landing.by[r.src]) { const n = Number(r.c); landing.playStart += n; landing.by[r.src].playStart += n; }
    if (r.g === 'calc') { const n = Number(r.c), b = calc.bySlug[r.reason]; if (r.name === 'calc_use') { calc.calcUse += n; if (b) b.calcUse += n; } else if (r.name === 'share_click') { calc.shareClick += n; if (b) b.shareClick += n; if (r.method in calc.shareByMethod) calc.shareByMethod[r.method] += n; } continue; }
    if (r.g === 'chem') { if (r.name === 'invite_land') chem.inviteLand += Number(r.c); else if (r.name === 'chem_done') chem.chemDone += Number(r.c); continue; }
    if (r.g === 'puzzle') { if (r.name === 'play_start') puzzle.playStart += Number(r.c); else if (r.name === 'share_click') puzzle.shareClick += Number(r.c); continue; }
    const x = c[r.g]; if (!x) continue; const n = Number(r.c);
    if (r.name === 'share_cta_click') { x.shareCtaClick += n; x.shareCtaClickByLang[r.lang] = (x.shareCtaClickByLang[r.lang] || 0) + n; if (x.shareCtaClickBySeason) x.shareCtaClickBySeason[r.method === 's1' ? 'in' : r.method === 's0' ? 'out' : 'unknown'] += n; }
    else if (r.name === 'quiz_start') x.quizStart += n;
    else if (r.name === 'quiz_done') x.quizDone += n;
    else if (r.name === 'result_land') x.resultLand += n;
    else if (r.name === 'share_click') x.shareClick += n;
    else if (r.name === 'share_result' && r.src === 'r' && RESULTS.includes(r.method)) x.reshareResult[r.method] += n;
    else if (r.name === 'share_result' && RESULTS.includes(r.method)) (r.reason === 'challenge' ? x.challengeShareResult : x.shareResult)[r.method] += n;
    else if (r.name === 'challenge_land') x.challengeLand += n;
    else if (r.name === 'play_start') { x.playStart += n; if (r.src === 'c') x.playStartFromChallenge += n; if (x.playStartByFrom) x.playStartByFrom[r.src in x.playStartByFrom ? r.src : 'unknown'] += n; }
  }
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const ratio = (a, b) => (b > 0 ? Math.round((a / b) * 10000) / 10000 : 'N/A');
  const R = c.rush, Q = c.quiz, rs = sum(R.shareResult);
  const label = (n) => (n >= MIN_ENDS ? 'ok' : `표본부족(n=${n})`);
  // 산식: ctaRate = ctaClick/landingView, playRate = playStart(from=seo-*)/landingView. 분모 30 미만은 '표본부족', 숫자 보정 없음.
  const lrate = (o) => ({ ...o, ctaRate: ratio(o.ctaClick, o.landingView), playRate: ratio(o.playStart, o.landingView), sample: label(o.landingView) });
  const landingOut = { ...lrate(landing), by: Object.fromEntries(Object.entries(landing.by).map(([k, v]) => [k, lrate(v)])), rule: 'ctaRate=ctaClick/landingView, playRate=play_start(rush, from=seo-*)/landingView; sample = landingView(<30 표본부족)' };
  return {
    observed: true, availableSince, landing: landingOut,
    window: { startUtc: startAt.toISOString(), endUtc: endAt.toISOString() },
    unobserved: startAt < new Date(availableSince) ? { startUtc: startAt.toISOString(), endUtc: availableSince, reason: 'before collection start (not recoverable, not zero)' } : null,
    rush: { ...R, shareLoopTotal: R.shareClick + sum(R.challengeShareResult), shareResultTotal: rs, shareResultPerClick: ratio(rs, R.shareClick), sample: label(R.shareClick) },
    quiz: { ...Q, shareLoopTotal: Q.shareClick + sum(Q.challengeShareResult || {}), shareResultTotal: sum(Q.shareResult), shareResultPerClick: ratio(sum(Q.shareResult), Q.shareClick), sample: label(Q.shareClick) },
    chem: { ...chem, sample: label(chem.inviteLand) },
    puzzle: { ...puzzle, sample: label(puzzle.playStart) },
    calc: { ...calc, sample: label(calc.calcUse) },
    challenge: { challengeLand: R.challengeLand, playStartFromChallenge: R.playStartFromChallenge, playStartPerLand: ratio(R.playStartFromChallenge, R.challengeLand), sample: label(R.challengeLand) },
  };
}

export function parseWindow(q) {
  const p = (v) => { if (v == null || v === '') return undefined; const d = new Date(String(v)); return Number.isNaN(d.getTime()) ? null : d; };
  const start = p(q.start), end = p(q.end);
  if (start === null || end === null) return { error: 'bad start/end (ISO 8601 UTC)' };
  if (start && end && start >= end) return { error: 'start must be before end' };
  if (start && end && end - start > 92 * 86400_000) return { error: 'window too long (max 92 days)' };
  return { start, end };
}
