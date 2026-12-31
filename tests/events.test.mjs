// t_287677ef: anonymous game events — POST /api/events + GET /api/stats games, real Postgres (PGlite).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../scripts/dev.mjs';
import { __resetEventsLimiter, EVENTS_SCHEMA, validateBatch } from '../lib/events.js';
import eventsHandler, { storeFor } from '../api/events.js';

process.env.STATS_TOKEN = 'test-token-t287';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1';
let srv, U;
before(async () => { srv = await startServer(0); U = srv.url; });
after(() => srv.server.close());

let n = 0;
const id = () => ('t287ev' + String(++n).padStart(6, '0') + 'xxxxxxxxxx').slice(0, 22);
const ev = (name, extra = {}) => ({ id: id(), name, g: 'orbit', lang: 'ko', from: 'direct', ...extra });
const post = async (body, { origin = U, ua = UA, raw } = {}) => {
  const headers = { 'content-type': 'text/plain', 'user-agent': ua }; if (origin) headers.origin = origin;
  const r = await fetch(U + '/api/events', { method: 'POST', headers, body: raw ?? JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const stats = async (qs = '', token = 'test-token-t287') => {
  const r = await fetch(U + '/api/stats' + qs, { headers: { 'x-stats-token': token } });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const rows = async () => (await srv.sql`SELECT count(*)::int AS c FROM game_events`)[0].c;

test('schema: additive only, no PII columns', () => {
  assert.ok(!/\b(ALTER|DROP|TRUNCATE|DELETE)\b/i.test(EVENTS_SCHEMA));
  assert.ok(!/\b(ip|user_agent|ua|url|referrer|referer|seed|score|nick|name_text|user_id|anon_id)\b/i.test(EVENTS_SCHEMA.replace(/\bname\b/, '')));
});

test('stats before any collection: games observed=false, byGame null (not 0), existing fields kept', async () => {
  const s = await stats();
  assert.equal(s.status, 200);
  assert.ok(s.body.shares && s.body.invites && s.body.inviteMembers, 'existing fields');
  assert.equal(s.body.games.observed, false);
  assert.equal(s.body.games.byGame, null);
  assert.equal(s.body.games.availableSince, null);
  assert.equal(s.body.games.unobserved.reason, 'collection not started');
  const f = s.body.funnel;
  assert.equal(f.rush.shareClick.observed, false); assert.equal(f.rush.shareResult.observed, false);
  assert.equal(f.challenge.challengeLand.observed, false); assert.equal(f.games.observed, false);
  assert.ok(!/ip|agent|referrer/i.test(JSON.stringify(Object.keys(f))));
  assert.equal((await stats('', 'wrong-token')).status, 401);
  assert.equal((await stats('?start=nope')).status, 400);
  assert.equal((await stats('?start=2026-10-24T00:00:00Z&end=2026-10-23T00:00:00Z')).status, 400);
});

test('schema validation: unknown field / name / game / reason / lang / via → 400, nothing stored', async () => {
  __resetEventsLimiter();
  const bad = [
    { v: 1, events: [ev('play_start', { score: 10 })] },
    { v: 1, events: [ev('play_start', { seed: '2026-10-23' })] },
    { v: 1, events: [ev('share_fail', { via: 'link' })] },
    { v: 1, events: [ev('play_start', { g: 'zzz' })] },
    { v: 1, events: [ev('play_end', { end: 'lives' })] }, // orbit allows time|hit only
    { v: 1, events: [ev('play_end', { g: 'echo', end: 'hit' })] }, // echo allows time only
    { v: 1, events: [ev('play_end')] },
    { v: 1, events: [ev('play_start', { lang: 'fr' })] },
    { v: 1, events: [ev('play_start', { from: 'tw' })] },
    { v: 1, events: [ev('share_click', { via: 'kakao' })] },
    { v: 1, events: [ev('play_start', { via: 'link' })] },
    { v: 1, events: [ev('play_start', { id: 'short' })] },
    { v: 1, events: [ev('play_start')], url: 'https://x' },
    { v: 2, events: [ev('play_start')] },
    { v: 1, events: [] },
  ];
  for (const b of bad) assert.equal((await post(b)).status, 400, JSON.stringify(b));
  assert.equal((await post(null, { raw: '{not json' })).status, 400);
  assert.equal(await rows().catch(() => 0), 0);
});

test('size: 21 events → 400, >16KB → 413', async () => {
  __resetEventsLimiter();
  assert.equal((await post({ v: 1, events: Array.from({ length: 21 }, () => ev('play_start')) })).status, 400);
  assert.equal((await post(null, { raw: JSON.stringify({ v: 1, events: [ev('play_start')], pad: 'x'.repeat(17000) }) })).status, 413);
});

test('content-type: form → 415', async () => {
  __resetEventsLimiter();
  const r = await fetch(U + '/api/events', { method: 'POST', headers: { origin: U, 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=1' });
  assert.equal(r.status, 415);
});

test('origin: missing / forged → 403', async () => {
  __resetEventsLimiter();
  assert.equal((await post({ v: 1, events: [ev('play_start')] }, { origin: null })).status, 403);
  assert.equal((await post({ v: 1, events: [ev('play_start')] }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ v: 1, events: [ev('play_start')] }, { origin: 'https://www.playtoday.cloud.evil.example' })).status, 403);
});

test('qa=1 and bot/automation UA are dropped server side', async () => {
  __resetEventsLimiter();
  let r = await post({ v: 1, events: [ev('play_start', { qa: '1' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 0); assert.equal(r.body.dropped, 'qa');
  for (const ua of ['Mozilla/5.0 (compatible; Googlebot/2.1)', 'Mozilla/5.0 HeadlessChrome/131.0', 'curl/8.4', '']) {
    r = await post({ v: 1, events: [ev('play_start')] }, { ua });
    assert.equal(r.status, 202, ua); assert.equal(r.body.stored, 0, ua);
  }
  assert.equal(await rows().catch(() => 0), 0);
});

test('store → aggregate: start/end/again/share incl. cancel, resend de-dup, numbers match', async () => {
  __resetEventsLimiter();
  const before = new Date(Date.now() - 3600_000).toISOString();
  // orbit: 2 runs. run1 start → end:time → share native click+done → share native click (cancelled, no done)
  //        → again → start → end:hit
  const batch1 = [ev('play_start'), ev('play_end', { end: 'time' }), ev('share_click', { via: 'native' }), ev('share_done', { via: 'native' }), ev('share_click', { via: 'native' })];
  const batch2 = [ev('play_again'), ev('play_start'), ev('play_end', { end: 'hit' }), ev('share_click', { via: 'link', from: 'c' }), ev('share_done', { via: 'link', from: 'c' })];
  let r = await post({ v: 1, events: batch1 });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 5); assert.equal(r.body.sink, 'isolated');
  r = await post({ v: 1, events: batch1 }); // network retry: same ids
  assert.equal(r.body.stored, 0); assert.equal(r.body.duplicate, 5);
  r = await post({ v: 1, events: [...batch2, batch2[0]] }); // in-batch duplicate too
  assert.equal(r.body.stored, 5);
  // magnet: restart = play_again + play_start (unified, t_287677ef); echo: time only
  r = await post({ v: 1, events: [
    { ...ev('play_start'), g: 'magnet', lang: 'en' }, { ...ev('play_end', { end: 'lives' }), g: 'magnet', lang: 'en' },
    { ...ev('play_again'), g: 'magnet', lang: 'en' }, { ...ev('play_start'), g: 'magnet', lang: 'en' }, { ...ev('play_end', { end: 'time' }), g: 'magnet', lang: 'en' },
    { ...ev('share_click', { via: 'png' }), g: 'magnet', lang: 'ja' }, { ...ev('share_done', { via: 'png' }), g: 'magnet', lang: 'ja' },
    { ...ev('play_start'), g: 'echo', lang: 'pt-br' }, { ...ev('play_end', { end: 'time' }), g: 'echo', lang: 'zh-hans' },
  ] });
  assert.equal(r.body.stored, 9);
  assert.equal(await rows(), 19);
  // stored row has only contract columns
  const cols = (await srv.sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'game_events' ORDER BY ordinal_position`).map((c) => c.column_name);
  assert.deepEqual(cols, ['event_id', 'g', 'name', 'lang', 'src', 'reason', 'method', 'received_at']);

  const s = await stats('?start=' + before);
  assert.equal(s.status, 200);
  const G = s.body.games;
  assert.equal(G.observed, true);
  assert.ok(G.availableSince && new Date(G.availableSince) > new Date(before));
  assert.equal(G.unobserved.startUtc, new Date(before).toISOString()); // before collection: reported as unobserved
  assert.equal(G.unobserved.endUtc, G.availableSince);
  const o = G.byGame.orbit;
  assert.deepEqual(o.counts, { play_start: 2, play_again: 1, play_end: 2, share_click: 3, share_done: 2 });
  assert.deepEqual(o.endReasons, { time: 1, hit: 1 });
  assert.deepEqual(o.shareMethods.native, { click: 2, done: 1 });
  assert.deepEqual(o.shareMethods.link, { click: 1, done: 1 });
  assert.equal(o.rates.completion, 0.5); assert.equal(o.rates.again, 0.5); assert.equal(o.rates.shareClick, 1.5);
  assert.equal(o.plays, 2); assert.equal(o.sample.enough, false); assert.equal(o.sample.label, '표본부족(n=2)');
  const m = G.byGame.magnet;
  assert.equal(m.plays, 2); assert.deepEqual(m.endReasons, { time: 1, lives: 1 });
  const e = G.byGame.echo;
  assert.deepEqual(e.endReasons, { time: 1 }); assert.equal(e.rates.completion, 1); assert.equal(e.rates.shareDone, 'N/A');
  // window entirely before collection → not observed, no zeros
  const s2 = await stats('?start=2026-01-01T00:00:00Z&end=2026-01-02T00:00:00Z');
  assert.equal(s2.body.games.observed, false); assert.equal(s2.body.games.byGame, null);
  // existing API unaffected
  assert.ok(Number.isInteger(s.body.shares.total));
});

test('rate limit: 61st request in a minute → 429', async () => {
  __resetEventsLimiter();
  let last;
  for (let i = 0; i < 61; i++) last = await post({ v: 1, events: [ev('share_click', { via: 'text' })] }, { origin: null });
  assert.equal(last.status, 429);
  __resetEventsLimiter();
});

test('non-production without isolated store never writes (preview/local with prod DATABASE_URL)', async () => {
  assert.equal(storeFor({}, { VERCEL_ENV: 'preview', DATABASE_URL: 'postgres://x' }).sql, null);
  assert.equal(storeFor({}, {}).sink, 'disabled-nonprod');
  const prevEnv = process.env.VERCEL_ENV; process.env.VERCEL_ENV = 'preview';
  const out = {}; const res = { setHeader() {}, end(b) { out.body = JSON.parse(b); }, set statusCode(v) { out.status = v; } };
  await eventsHandler({ method: 'POST', headers: { origin: 'https://www.playtoday.cloud', host: 'www.playtoday.cloud', 'user-agent': UA }, body: JSON.stringify({ v: 1, events: [ev('play_start')] }) }, res);
  process.env.VERCEL_ENV = prevEnv;
  assert.equal(out.status, 202); assert.equal(out.body.stored, 0); assert.equal(out.body.sink, 'disabled-nonprod');
});

test('validateBatch drops qa and in-batch duplicates without touching others', () => {
  const a = ev('play_start');
  const v = validateBatch({ v: 1, events: [a, a, ev('play_start', { qa: '1' })] });
  assert.equal(v.rows.length, 1); assert.equal(v.qa, 1);
});

test('1024-21 rush/quiz funnel: contract + aggregate in /api/stats', async () => {
  __resetEventsLimiter();
  const ok = [
    ev('share_click', { g: 'rush', via: undefined }), ev('share_result', { g: 'rush', via: 'copied' }),
    ev('share_result', { g: 'rush', via: 'shared', k: 'challenge' }), ev('challenge_land', { g: 'rush' }),
    ev('play_start', { g: 'rush', from: 'c' }), ev('share_click', { g: 'rush', via: undefined, k: 'challenge' }), ev('share_click', { g: 'quiz', via: undefined }), ev('share_result', { g: 'quiz', via: 'cancel' }),
  ];
  const bad = [
    [ev('challenge_land', { g: 'magnet' })], [ev('share_result', { g: 'magnet', via: 'copied' })],
    [ev('share_result', { g: 'rush', via: 'link' })], [ev('share_click', { g: 'rush', via: 'link' })],
    [ev('challenge_land', { g: 'quiz' })], [ev('share_result', { g: 'quiz', via: 'copied', k: 'x' })],
    [ev('share_click', { g: 'quiz', via: undefined, k: 'challenge' })], [ev('play_end', { g: 'rush', end: 'time' })],
  ];
  for (const b of bad) assert.equal((await post({ v: 1, events: b })).status, 400, JSON.stringify(b));
  assert.equal((await post({ v: 1, events: ok })).status, 202);
  const f = (await stats()).body.funnel;
  assert.equal(f.rush.observed, true);
  assert.equal(f.rush.shareClick, 2); // 1220-09: 도전장 버튼 share_click(k=challenge) 포함
  assert.equal(f.rush.shareResult.copied, 1); assert.equal(f.rush.challengeShareResult.shared, 1);
  assert.equal(f.rush.shareLoopTotal, f.rush.shareClick + 1); // 1226-21: shareClick + sum(challengeShareResult)
  assert.equal(f.quiz.shareLoopTotal, 1);
  assert.equal(f.challenge.challengeLand, 1); assert.equal(f.challenge.playStartFromChallenge, 1);
  assert.equal(f.quiz.shareClick, 1); assert.equal(f.quiz.shareResult.cancel, 1);
  assert.ok(/표본부족/.test(f.rush.sample));
  assert.ok(!/ip|agent|referrer/i.test(JSON.stringify(f)));
});

test('1026-21 funnel baseline: qa=1 challenge_land/play_start/share_result are dropped, never stored', () => {
  const f = (name, extra = {}) => ({ id: id(), name, g: 'rush', lang: 'ko', from: name === 'play_start' ? 'c' : 'direct', ...(name === 'share_result' ? { via: 'copied', k: 'challenge' } : {}), ...extra });
  const v = validateBatch({ v: 1, events: [f('challenge_land', { qa: '1' }), f('play_start', { qa: '1' }), f('share_result', { qa: '1' }), f('challenge_land')] });
  assert.equal(v.qa, 3); assert.equal(v.rows.length, 1); assert.equal(v.rows[0].name, 'challenge_land');
});

// t_05b366b3: magnet inflow source — ?from= allowlist on play_start, aggregated per source, no IP/URL stored.
test('magnet from: reddit-webgames counted, missing/outside → unknown, qa dropped, no IP in response', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const m = (extra) => { const e = { ...ev('play_start'), g: 'magnet', lang: 'en', ...extra }; if (e.from === undefined) delete e.from; return e; };
  const r = await post({ v: 1, events: [m({ from: 'reddit-webgames' }), m({ from: undefined }), m({ from: 'evil.example/?x=1' }), m({ from: '' }), m({ from: 'itch' }), m({ from: 'reddit-webgames', qa: '1' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 5); assert.equal(r.body.qa, 1);
  const srcs = (await srv.sql`SELECT src FROM game_events WHERE g = 'magnet' AND received_at >= ${t0} ORDER BY src`).map((x) => x.src);
  assert.deepEqual(srcs, ['itch', 'reddit-webgames', 'unknown', 'unknown', 'unknown']);
  const s = await stats('?start=' + t0);
  const mg = s.body.games.byGame.magnet;
  assert.deepEqual(mg.playStartByFrom, { 'reddit-webgames': 1, itch: 1, direct: 0, unknown: 3, c: 0, xmas: 0, 'seo-ja-home': 0, 'seo-ja-chem': 0, 'seo-ko-words': 0, 'seo-en-break': 0, 'seo-zh-break': 0, 'seo-ja-break': 0, 'seo-ja-webgame': 0, 'seo-ko-webgame': 0, 'seo-ko-break': 0, 'seo-ko-30sec': 0, 'seo-en-30sec': 0, 'seo-ko-home': 0, 'seo-es-home': 0, 'seo-en-home': 0, 'seo-zh-home': 0, 'seo-pt-home': 0 });
  assert.equal(mg.plays, 5);
  assert.ok('playStartByFrom' in s.body.games.byGame.orbit); // 1119-09: orbit exposes from too
  assert.ok(!('playStartByFrom' in s.body.games.byGame.echo));
  assert.ok(!/127\.0\.0\.1|::1|x-forwarded|evil\.example/.test(JSON.stringify(s.body)));
  // non-magnet games keep strict from validation
  assert.equal((await post({ v: 1, events: [ev('play_start', { from: 'reddit-webgames' })] })).status, 400);
});

// 1031-09 t_9055a715: share_cta_click (quiz result page CTA) accepted server-side, nothing else.
test('share_cta_click: quiz+from r accepted, others rejected', () => {
  const ok = (e) => validateBatch({ v: 1, events: [{ id: id(), lang: 'ko', ...e }] });
  assert.equal(ok({ name: 'share_cta_click', g: 'quiz', from: 'r' }).rows.length, 1);
  for (const bad of [{ g: 'quiz' }, { g: 'quiz', from: 'direct' }, { g: 'rush' }, { g: 'rush', from: 'direct' }, { g: 'magnet', from: 'r' }, { g: 'quiz', from: 'r', via: 'shared' }, { g: 'quiz', from: 'r', end: 'time' }])
    assert.ok(ok({ name: 'share_cta_click', ...bad }).error, JSON.stringify(bad));
  assert.equal(ok({ name: 'share_cta_click', g: 'rush', from: 'r' }).rows.length, 1);
  assert.ok(ok({ name: 'share_click', g: 'quiz', from: 'r', via: 'link' }).error);
});
test('share_cta_click: POST 202 stored, funnel.quiz.shareCtaClick by lang', async () => {
  const before = await rows();
  const r = await post({ v: 1, events: [{ id: id(), name: 'share_cta_click', g: 'quiz', lang: 'ja', from: 'r' }] });
  assert.equal(r.status, 202); assert.equal(await rows(), before + 1);
  const s = await stats();
  assert.ok(s.body.funnel.quiz.shareCtaClick >= 1);
  assert.ok(s.body.funnel.quiz.shareCtaClickByLang.ja >= 1);
});

// 1209-21: quiz 시작·완료·결과 도달 서버 계측 → funnel.quiz.quizStart·quizDone·resultLand (qa=1은 저장 안 됨).
test('1209-21 quiz reach events: POST 202 stored, funnel.quiz counts +1 each, qa=1 not counted', async () => {
  const b = (await stats()).body.funnel.quiz;
  const r = await post({ v: 1, events: ['quiz_start', 'quiz_done', 'result_land'].map((name) => ({ id: id(), name, g: 'quiz', lang: 'ja' })).concat([{ id: id(), name: 'quiz_start', g: 'quiz', lang: 'ja', qa: '1' }]) });
  assert.equal(r.status, 202);
  const q = (await stats()).body.funnel.quiz;
  assert.equal(q.quizStart - (b.quizStart || 0), 1); assert.equal(q.quizDone - (b.quizDone || 0), 1); assert.equal(q.resultLand - (b.resultLand || 0), 1);
});

// 1219-09: 초대 진입·케미 완료 → funnel.chem.inviteLand·chemDone (qa=1 제외, 다른 게임엔 거절).
test('1219-09 chem events: invite_land/chem_done counted in funnel.chem, qa=1 dropped, bad game rejected', async () => {
  const b = (await stats()).body.funnel.chem || {};
  const r = await post({ v: 1, events: ['invite_land', 'chem_done'].map((name) => ({ id: id(), name, g: 'chem', lang: 'es' })).concat([{ id: id(), name: 'invite_land', g: 'chem', lang: 'es', qa: '1' }]) });
  assert.equal(r.status, 202);
  const c = (await stats()).body.funnel.chem;
  assert.equal(c.inviteLand - (b.inviteLand || 0), 1); assert.equal(c.chemDone - (b.chemDone || 0), 1);
  assert.ok(validateBatch({ v: 1, events: [{ id: 'abcdefghijklmnop1', name: 'invite_land', g: 'rush', lang: 'ko', from: 'direct' }] }).error);
  assert.ok(validateBatch({ v: 1, events: [{ id: 'abcdefghijklmnop2', name: 'play_start', g: 'chem', lang: 'ko', from: 'direct' }] }).error);
});

test('t_9242a69d puzzle events: g=puzzle play_start/share_click accepted, others rejected', () => {
  const ev = (name, extra = {}) => ({ id: 'abcdefghijklmnop' + name.length, name, g: 'puzzle', lang: 'ko', from: 'direct', ...extra });
  assert.equal(validateBatch({ v: 1, events: [ev('play_start'), ev('share_click')] }).rows?.length, 2);
  assert.ok(validateBatch({ v: 1, events: [ev('play_end', { end: 'time' })] }).error);
});

// t_61344aaa: 오늘 계산기 calc_use(k=slug, via=mode) · share_click(via=share|copy) 수용, 그 밖은 거절, /api/stats funnel.calc 집계.
test('t_61344aaa calc events: validate + POST 202 + funnel.calc', async () => {
  const ok = (e) => validateBatch({ v: 1, events: [{ id: id(), lang: 'ko', g: 'calc', ...e }] });
  assert.equal(ok({ name: 'calc_use', k: 'percent', via: 'of' }).rows.length, 1);
  assert.equal(ok({ name: 'share_click', k: 'vat', via: 'copy' }).rows.length, 1);
  assert.equal(ok({ name: 'share_click', k: 'dday', via: 'xmas' }).rows.length, 1); // 1203-21
  assert.ok(ok({ name: 'calc_use', k: 'dday', via: 'xmas' }).error);
  for (const bad of [{ name: 'calc_use', k: 'nope', via: 'of' }, { name: 'calc_use', k: 'percent' }, { name: 'calc_use', k: 'percent', via: '200' }, { name: 'share_click', k: 'vat', via: 'png' }, { name: 'play_start', k: 'vat' }, { name: 'calc_use', g: 'quiz', k: 'percent', via: 'of' }])
    assert.ok(ok(bad).error, JSON.stringify(bad));
  const r = await post({ v: 1, events: [{ id: id(), name: 'calc_use', g: 'calc', lang: 'ko', k: 'dday', via: 'anniv' }, { id: id(), name: 'share_click', g: 'calc', lang: 'ko', k: 'dday', via: 'share' }] });
  assert.equal(r.status, 202);
  const s = await stats();
  assert.ok(s.body.funnel.calc.calcUse >= 1); assert.ok(s.body.funnel.calc.bySlug.dday.shareClick >= 1); assert.ok(s.body.funnel.calc.shareByMethod.share >= 1);
});

test('share_click from=r accepted only for quiz/rush (t_8ef0959e)', () => {
  const ok = (g, from) => !validateBatch({ v: 1, events: [ev('share_click', { g, from })] }).error;
  assert.equal(ok('rush', 'r'), true);
  assert.equal(ok('quiz', 'r'), true);
  assert.equal(ok('orbit', 'r'), false);
  assert.equal(ok('rush', 'zzz'), false);
});

test('share_result from=r accepted for quiz/rush only, stored with src=r (t_ff207dc5)', () => {
  const ok = (g, from, via = 'shared') => !validateBatch({ v: 1, events: [ev('share_result', { g, from, via })] }).error;
  assert.equal(ok('rush', 'r'), true);
  assert.equal(ok('quiz', 'r', 'copied'), true);
  assert.equal(ok('orbit', 'r'), false);
  assert.equal(ok('rush', 'zzz'), false);
  assert.equal(ok('rush', 'r', 'bogus'), false);
  const b = validateBatch({ v: 1, events: [ev('share_result', { g: 'quiz', from: 'r', via: 'cancel' })] });
  assert.equal(b.rows[0].src, 'r'); assert.equal(b.rows[0].method, 'cancel');
});

// 1129-21: /r/ 시즌 CTA 서버측 readback — 로컬 DB(PGlite)에 in/out 각 1건을 넣고 /api/stats 로 읽어 일치 확인. 운영 DB 무관.
test('1129-21 shareCtaClickBySeason: in/out 각 1건 readback 일치, unknown 증가 없음', async () => {
  const read = async () => (await stats()).body.funnel.rush.shareCtaClickBySeason;
  const b = await read();
  const r1 = await post({ v: 1, events: [{ id: id(), name: 'share_cta_click', g: 'rush', lang: 'ko', from: 'r', season: '1' }, { id: id(), name: 'share_cta_click', g: 'rush', lang: 'en', from: 'r', season: '0' }] });
  assert.equal(r1.status, 202);
  const a = await read();
  assert.equal(a.in - b.in, 1); assert.equal(a.out - b.out, 1); assert.equal(a.unknown - b.unknown, 0);
});

// 1214-09: 시즌 랜딩 ?from=xmas — rush play_start 허용·집계, 허용 밖 from 은 거절, magnet 은 xmas 집계.
test('1214-09 xmas from: rush playStartByFrom.xmas counted, outside value rejected, qa dropped', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const r = await post({ v: 1, events: [ev('play_start', { g: 'rush', from: 'xmas' }), ev('play_start', { g: 'rush', from: 'direct' }), ev('play_start', { g: 'rush', from: 'xmas', qa: '1' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 2); assert.equal(r.body.qa, 1);
  assert.equal((await post({ v: 1, events: [ev('play_start', { g: 'rush', from: 'evil' })] })).status, 400);
  const m = await post({ v: 1, events: [{ ...ev('play_start'), g: 'magnet', lang: 'en', from: 'xmas' }] });
  assert.equal(m.status, 202);
  const s = await stats('?start=' + t0);
  assert.deepEqual(s.body.funnel.rush.playStartByFrom, { c: 0, direct: 1, xmas: 1, ny: 0, 'seo-ja-home': 0, 'seo-ja-chem': 0, 'seo-ko-words': 0, 'seo-en-break': 0, 'seo-zh-break': 0, 'seo-ja-break': 0, 'seo-ja-webgame': 0, 'seo-ko-webgame': 0, 'seo-ko-break': 0, 'seo-ko-30sec': 0, 'seo-en-30sec': 0, 'seo-ko-home': 0, 'seo-es-home': 0, 'seo-en-home': 0, 'seo-zh-home': 0, 'seo-pt-home': 0, unknown: 0 });
  assert.equal(s.body.games.byGame.magnet.playStartByFrom.xmas, 1);
});

// t_755c384e: 검색 랜딩 카드 — from allowlist, landing_view/landing_cta_click, stats.landing.
test('t_755c384e landing: seo from allowlist, landing events, qa dropped, outside values rejected/unknown, sample label', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const L = (name, from, extra = {}) => ({ id: id(), name, g: 'landing', lang: 'ja', from, ...extra });
  const r = await post({ v: 1, events: [L('landing_view', 'seo-ja-home'), L('landing_view', 'seo-ja-home'), L('landing_cta_click', 'seo-ja-home'), L('landing_view', 'seo-ko-words', { lang: 'ko' }), L('landing_view', 'seo-ja-chem', { qa: '1' }),
    ev('play_start', { g: 'rush', from: 'seo-ja-home', lang: 'ja' }), ev('play_start', { g: 'rush', from: 'seo-ko-words' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 6); assert.equal(r.body.qa, 1);
  for (const bad of [L('landing_view', 'evil'), L('landing_view', 'direct'), { ...L('landing_view', 'seo-ja-home'), from: undefined }, L('landing_view', 'seo-ja-home', { via: 'x' }), { ...L('landing_view', 'seo-ja-home'), g: 'quiz' }, ev('play_start', { g: 'quiz', from: 'seo-ja-home' }), ev('landing_view', { g: 'rush', from: 'seo-ja-home' }), ev('play_start', { g: 'rush', from: 'seo-other' })])
    assert.equal((await post({ v: 1, events: [bad] })).status, 400, JSON.stringify(bad));
  const m = await post({ v: 1, events: [{ ...ev('play_start'), g: 'magnet', lang: 'en', from: 'seo-ja-chem' }, { ...ev('play_start'), g: 'magnet', lang: 'en', from: 'seo-nope' }] });
  assert.equal(m.status, 202);
  const s = await stats('?start=' + t0);
  const lg = s.body.funnel.landing;
  assert.equal(lg.landingView, 3); assert.equal(lg.ctaClick, 1); assert.equal(lg.playStart, 2);
  assert.deepEqual([lg.by['seo-ja-home'].landingView, lg.by['seo-ja-home'].ctaClick, lg.by['seo-ja-home'].playStart], [2, 1, 1]);
  assert.equal(lg.by['seo-ja-home'].ctaRate, 0.5); assert.equal(lg.by['seo-ja-home'].playRate, 0.5);
  assert.equal(lg.by['seo-ja-chem'].ctaRate, 'N/A'); assert.match(lg.sample, /^표본부족/);
  assert.equal(s.body.games.byGame.magnet.playStartByFrom['seo-ja-chem'], 1);
  assert.equal(s.body.games.byGame.magnet.playStartByFrom.unknown, 1);
  assert.ok(!('landing_view' in s.body.games.byGame.orbit.counts));
});

// 1215-21: quick-break 3언어 from allowlist
test('t_a11fcb72 landing: seo-en/zh/ja-break allowed, play_start by from', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const L = (name, from, lang) => ({ id: id(), name, g: 'landing', lang, from });
  const fr = [['seo-en-break', 'en'], ['seo-zh-break', 'zh-hans'], ['seo-ja-break', 'ja']];
  const r = await post({ v: 1, events: [...fr.map(([f, l]) => L('landing_view', f, l)), ...fr.map(([f, l]) => L('landing_cta_click', f, l)), ...fr.map(([f, l]) => ev('play_start', { g: 'rush', from: f, lang: l }))] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 9);
  const s = await stats('?start=' + t0);
  for (const [f] of fr) assert.deepEqual([s.body.funnel.landing.by[f].landingView, s.body.funnel.landing.by[f].ctaClick, s.body.funnel.landing.by[f].playStart], [1, 1, 1], f);
  assert.equal((await post({ v: 1, events: [L('landing_view', 'seo-fr-break', 'en')] })).status, 400);
});

// 20261216-landing: ko 홈 seoCard from=seo-ko-home (t_d8c716b7)
test('t_d8c716b7 landing: seo-ko-home allowed, landing.by view/cta/play +1', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const L = (name) => ({ id: id(), name, g: 'landing', lang: 'ko', from: 'seo-ko-home' });
  const r = await post({ v: 1, events: [L('landing_view'), L('landing_cta_click'), ev('play_start', { g: 'rush', from: 'seo-ko-home', lang: 'ko' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 3);
  const s = await stats('?start=' + t0);
  const b = s.body.funnel.landing.by['seo-ko-home'];
  assert.deepEqual([b.landingView, b.ctaClick, b.playStart], [1, 1, 1]);
  assert.equal(s.body.funnel.rush.playStartByFrom['seo-ko-home'], 1);
});

// 20261216-09: es 홈 seoCard from=seo-es-home (t_625fc900)
test('t_625fc900 landing: seo-es-home allowed, landing.by view/cta/play +1', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const L = (name) => ({ id: id(), name, g: 'landing', lang: 'es', from: 'seo-es-home' });
  const r = await post({ v: 1, events: [L('landing_view'), L('landing_cta_click'), ev('play_start', { g: 'rush', from: 'seo-es-home', lang: 'es' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 3);
  const s = await stats('?start=' + t0);
  const b = s.body.funnel.landing.by['seo-es-home'];
  assert.deepEqual([b.landingView, b.ctaClick, b.playStart], [1, 1, 1]);
  assert.equal(s.body.funnel.rush.playStartByFrom['seo-es-home'], 1);
});

// 20261216-21: en 홈 seoCard from=seo-en-home (t_f4005593)
test('t_f4005593 landing: seo-en-home allowed, landing.by view/cta/play +1', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const L = (name) => ({ id: id(), name, g: 'landing', lang: 'en', from: 'seo-en-home' });
  const r = await post({ v: 1, events: [L('landing_view'), L('landing_cta_click'), ev('play_start', { g: 'rush', from: 'seo-en-home', lang: 'en' })] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 3);
  const s = await stats('?start=' + t0);
  const b = s.body.funnel.landing.by['seo-en-home'];
  assert.deepEqual([b.landingView, b.ctaClick, b.playStart], [1, 1, 1]);
  assert.equal(s.body.funnel.rush.playStartByFrom['seo-en-home'], 1);
});

// 20261217-09: zh-hans·pt-br 홈 seoCard from=seo-zh-home|seo-pt-home (t_cfce8a4a)
test('t_cfce8a4a landing: seo-zh-home·seo-pt-home allowed, landing.by view/cta/play +1', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const evs = [];
  for (const [from, lang] of [['seo-zh-home', 'zh-hans'], ['seo-pt-home', 'pt-br']]) {
    const L = (name) => ({ id: id(), name, g: 'landing', lang, from });
    evs.push(L('landing_view'), L('landing_cta_click'), ev('play_start', { g: 'rush', from, lang }));
  }
  const r = await post({ v: 1, events: evs });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 6);
  const s = await stats('?start=' + t0);
  for (const from of ['seo-zh-home', 'seo-pt-home']) {
    const b = s.body.funnel.landing.by[from];
    assert.deepEqual([b.landingView, b.ctaClick, b.playStart], [1, 1, 1]);
    assert.equal(s.body.funnel.rush.playStartByFrom[from], 1);
  }
});

// 1228-21: 홈 30초 링크 클릭 = landing_cta_click from=home-30sec (landing 전용, magnet/rush 허용 목록은 그대로)
test('1228-21 landing: home-30sec 허용, landing.by 에 구분 집계', async () => {
  __resetEventsLimiter();
  const t0 = new Date().toISOString();
  const r = await post({ v: 1, events: [{ id: id(), name: 'landing_cta_click', g: 'landing', lang: 'ko', from: 'home-30sec' }] });
  assert.equal(r.status, 202); assert.equal(r.body.stored, 1);
  const s = await stats('?start=' + t0);
  const b = s.body.funnel.landing.by['home-30sec'];
  assert.deepEqual([b.landingView, b.ctaClick, b.playStart], [0, 1, 0]);
  assert.equal(s.body.funnel.landing.by['seo-ko-home'].ctaClick, 0);
  assert.equal(s.body.funnel.landing.ctaClick, 1);
});
test('1228-21 home-30sec 는 landing 밖(magnet/rush)에서 거절·unknown', async () => {
  __resetEventsLimiter();
  assert.equal((await post({ v: 1, events: [{ id: id(), name: 'play_start', g: 'rush', lang: 'ko', from: 'home-30sec' }] })).status, 400);
  const { MAGNET_FROMS, SEO_FROMS } = await import('../lib/events.js');
  assert.ok(!MAGNET_FROMS.includes('home-30sec') && !SEO_FROMS.includes('home-30sec'));
});
