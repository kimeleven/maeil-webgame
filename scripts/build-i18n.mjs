// Static i18n site builder (REBOOT-SPEC §2, §7). node scripts/build-i18n.mjs
// i18n/{lang}.json + templates below → public/{lang}/…/index.html, sitemap.xml, robots.txt.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { CODES, COLORS, bestBuddy } from '../public/js/logic.js';
import { HEAD_SNIPPET } from '../public/js/theme.js';
// 검색엔진 인증 메타 슬롯 (t_a3c54872): env 값이 있을 때만 출력. NAVER_SITE_VERIFICATION / GOOGLE_SITE_VERIFICATION (Vercel env, 영숫자 토큰만)
const vtok = (v) => (/^[A-Za-z0-9_-]{8,128}$/.test(v || '') ? v : '');
const VERIFY = (vtok(process.env.NAVER_SITE_VERIFICATION) ? `<meta name="naver-site-verification" content="${vtok(process.env.NAVER_SITE_VERIFICATION)}">` : '') + (vtok(process.env.GOOGLE_SITE_VERIFICATION) ? `<meta name="google-site-verification" content="${vtok(process.env.GOOGLE_SITE_VERIFICATION)}">` : '');
import { buildMagnet, MAGNET_LANGS } from './build-magnet.mjs'; // magnet-harbor public game (t_1c491685, launch t_45f1a325)
import { buildPuzzle, PUZZLE_HOME, PUZZLE_FOOTER_LINKS } from './build-puzzle.mjs'; // 오늘의 퍼즐 ko (t_2d0c7a9f)
import { DAYCALC_PLUS, DAYCALC_BEFORE, addDays, fmtDate, kstToday, nearDays, fixOne } from '../public/js/calc-core.js'; // 크리스마스 N일 후/전 블록 (1127-09)
import { buildCalc, CALC_HOME, CALC_FOOTER_LINKS, CALC_LASTMOD } from './build-calc.mjs'; // 오늘 계산기 10종 (t_61344aaa)
const JA_CALC_LINKS = (n) => `<p class="muted">計算機：${[['percent','パーセント計算機'],['vat','消費税計算機'],['date','日付計算機'],['dday','D-dayカウントダウン計算機'],['age','満年齢計算機'],['discount','割引計算機'],['interest','複利計算機'],['unit','単位変換']].slice(0, n).map(([k, t]) => `<a href="/ja/calc/${k}/">${t}</a>`).join(' · ')}</p>`; // 1223-21: ja 계산기 내부 링크
import { L30, L30_PATH } from './build-landing30.mjs'; // 1227-09 long-tail landings
import { buildOrbit, ORBIT_LANGS } from './build-orbit.mjs'; // orbit-switch public game (t_06bfa4bc, launch t_5537bd3e)
const OT = JSON.parse(readFileSync(new URL('../i18n/orbit-switch.json', import.meta.url), 'utf8'));
const MT = JSON.parse(readFileSync(new URL('../i18n/magnet-harbor.json', import.meta.url), 'utf8'));
const ET = JSON.parse(readFileSync(new URL('../i18n/echo-courier.json', import.meta.url), 'utf8'));
import { buildEcho, ECHO_LANGS } from './build-echo.mjs'; // echo-courier public game (t_0e812a29, launch t_5aed60dd)

const CX = JSON.parse(readFileSync(new URL('../i18n/christmas.json', import.meta.url), 'utf8')); // 크리스마스 D-day 랜딩 (t_342fb939)
const NY = JSON.parse(readFileSync(new URL('../i18n/newyear.json', import.meta.url), 'utf8')); // 신년 D-day·연 진행률 랜딩 (1231-09, ko/en/ja)
const NY_LANGS = ['ko', 'en', 'ja'];
const ROOT = new URL('..', import.meta.url).pathname;
// 1201-09: 홈 christmas 링크는 hidden 없이 항상 서버 렌더(JS 꺼짐·크롤러용). 12/26 0시(KST) 이후 숨김은 클라이언트(season.js data-from/until).
export const XMAS_FROM = Date.parse('2026-12-01T00:00:00+09:00'), XMAS_LINK_UNTIL = Date.parse('2026-12-26T00:00:00+09:00');
export function fmtWeeks(near, n) {
  const w = Math.floor(n / 7), d = n % 7;
  return near['weeks' + (w === 1 ? 'W' : '') + (d === 1 ? 'D' : '')].replace('{w}', w).replace('{d}', d);
}
export const SITE = 'https://www.playtoday.cloud';
export const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const dict = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(`${ROOT}i18n/${l}.json`, 'utf8'))]));

// ---- i18n completeness check: every lang must have exactly ko's key paths / array lengths ----
function paths(o, p = '') {
  if (Array.isArray(o)) return [`${p}[${o.length}]`, ...o.flatMap((v, i) => paths(v, `${p}[${i}]`))];
  if (o && typeof o === 'object') return Object.keys(o).flatMap((k) => paths(o[k], p ? `${p}.${k}` : k));
  return [p];
}
// 1209-21: ja quick-break 5分ゲーム 소제목·본문·내부 링크(ja만; i18n 키 대칭 검사 밖). 다른 언어 출력 diff 0.
const QB_X = { ko: { h2: '쉬는 시간 5분, 5분 게임으로 채우기', p3: '쉬는 시간 5분이면 한 판 30~90초짜리 게임을 몇 판 즐길 수 있어요. 가입도 설치도 필요 없고, 폰이든 PC든 브라우저만 열면 바로 시작해요. 게이트러시, 잔상 배달, 오빗 스위치, 마그넷 하버 4종이 있고 모두 가볍게 한 판씩 하기 좋아요.', links: [['webgame/', '브라우저로 하는 5분 게임 모아보기'], ['play/commute/', '출퇴근길 5분 게임'], ['play/quick-break/', '더 짧은 30초 게임']] }, en: { h2: 'Bored at work or school? A free 30-second game', p3: 'Got a few spare minutes at your desk or between classes? Each round here takes 30 to 90 seconds, so you can play a few rounds, then get back to what you were doing. No sign-up and no install: just open the page in your phone or PC browser. Gate Rush, Echo Courier, Orbit Switch and Magnet Harbor are all quick to learn.', links: [['webgame/', 'Browse free web games, no sign-up'], ['play/commute/', 'Quick games for your commute'], ['play/quick-break/', 'Back to the 30-second game']] }, 'zh-hans': { h2: '上班上学无聊？来一局免费的30秒小游戏', p3: '在工位或课间有几分钟空档？这里每局只要30到90秒，玩几局就能回去继续做事。无需注册、无需安装，用手机或电脑浏览器打开网页就能开始。闸门冲刺、回声快递、轨道切换和磁力港湾都很容易上手。', links: [['webgame/', '浏览无需注册的免费网页游戏'], ['play/commute/', '通勤路上的快速小游戏'], ['play/quick-break/', '回到30秒小游戏']] }, es: { h2: '¿Aburrido en el trabajo o la escuela? Un juego gratis de 30 segundos', p3: 'Si tienes unos minutos libres en tu puesto o entre clases, cada partida aquí dura de 30 a 90 segundos: juegas unas cuantas y vuelves a lo tuyo. Sin registro ni instalación, solo abre la página en el navegador del móvil o del PC. Gate Rush, Echo Courier, Orbit Switch y Magnet Harbor se aprenden enseguida.', links: [['webgame/', 'Ver juegos web gratis sin registro'], ['play/commute/', 'Juegos rápidos para el trayecto'], ['play/quick-break/', 'Volver al juego de 30 segundos']] }, 'pt-br': { h2: 'Entediado no trabalho ou na escola? Um jogo grátis de 30 segundos', p3: 'Tem alguns minutinhos livres na mesa ou entre as aulas? Cada partida aqui dura de 30 a 90 segundos, então dá para jogar algumas e voltar ao que estava fazendo. Sem cadastro e sem instalar nada: é só abrir a página no navegador do celular ou do PC. Gate Rush, Echo Courier, Orbit Switch e Magnet Harbor são fáceis de aprender.', links: [['webgame/', 'Ver jogos web grátis sem cadastro'], ['play/commute/', 'Jogos rápidos para o trajeto'], ['play/quick-break/', 'Voltar ao jogo de 30 segundos']] }, ja: { h2: '休憩5分で遊べる無料の5分ゲーム', p3: '休憩5分あれば、1回30秒〜90秒のゲームを数回遊べます。登録もインストールもいらず、スマホでもPCでも、ブラウザを開くだけで始められます。ゲートラッシュ、残像デリバリー、オービットスイッチ、マグネットハーバーの4種類があり、どれも気軽に1回だけ遊べます。', links: [['webgame/', 'ブラウザで遊べる5分ゲームの一覧'], ['play/commute/', '通勤・通学向けの5分ゲーム'], ['play/quick-break/', 'もっと短い30秒ゲーム']] } };
export function checkI18n() {
  const base = new Set(paths(dict.ko));
  const errs = [];
  for (const l of LANGS) {
    const mine = new Set(paths(dict[l]));
    for (const k of base) if (!mine.has(k) && !(l === 'ja' && k === 'share.newyear')) errs.push(`${l}: missing ${k}`);
    for (const k of mine) if (!base.has(k)) errs.push(`${l}: extra ${k}`);
    const str = JSON.stringify(dict[l]);
    const mb = (str.match(/MBTI/g) || []).length, mbd = (dict[l].quiz.disclaimer.match(/MBTI/g) || []).length;
    if (mb !== mbd) errs.push(`${l}: MBTI outside disclaimer`);
    if (/\b(quiz|game|chem|cta|seo)\.[a-zA-Z]+\b/.test(Object.values(dict[l].game).filter((v) => typeof v === 'string').join(' '))) errs.push(`${l}: raw key in text`);
  }
  return errs;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : `{${k}}`));

// page registry: key → path suffix (after /{lang}/)
const PAGES = [
  ['lobby', ''], ['game', 'play/gate-rush/'], ['quiz', 'me/play-character/'],
  ...CODES.map((c) => [`type-${c}`, `me/play-character/types/${c.toLowerCase()}/`]),
  ['chem', 'friends/chemistry/'], ['quickbreak', 'play/quick-break/'], ['friendplay', 'friends/things-to-do/'], ['commute', 'play/commute/'], ['winter', 'play/winter-break/'], ['about', 'about/'], ['privacy', 'privacy/'],
];
const SHELLS = [['r', 'r/'], ['c', 'c/'], ['i', 'i/']];
const url = (l, suf) => `${SITE}/${l}/${suf}`;

function langMenu(l, suf, dyn) {
  const D = dict[l];
  return `<details class="lang"><summary aria-label="${esc(D.nav.lang)}">${esc(D.langName)} ▾</summary><ul>${LANGS.map((x) =>
    `<li><a hreflang="${dict[x].htmlLang}" lang="${dict[x].htmlLang}" href="/${x}/${suf}"${dyn ? ' data-dyn' : ''}${x === l ? ' aria-current="true"' : ''}>${esc(dict[x].langName)}</a></li>`).join('')}</ul></details>`;
}

function head({ l, title, desc, suf, og, noindex, jsonld, extra = '' }) {
  const D = dict[l];
  const alt = noindex ? '' : LANGS.map((x) => `<link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, suf)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}/">`;
  return `<!doctype html><html lang="${D.htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07080c">${VERIFY}${HEAD_SNIPPET}
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,follow"><meta name="referrer" content="no-referrer">' : `<link rel="canonical" href="${url(l, suf)}">${alt}`}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(D.brand)}"><meta property="og:title" content="${esc(title)}" data-og-title><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}${og}" data-og-image><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${url(l, suf)}"><meta property="og:locale" content="${D.ogLocale}">
<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/css/site.css">${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}${extra}</head>`;
}

function shell(l, page, suf, main, opts = {}) {
  const D = dict[l];
  const t = opts.title, d = opts.desc;
  return `${head({ l, title: t, desc: d, suf, og: opts.og || `/og/site-${l}.png`, noindex: opts.noindex, jsonld: opts.jsonld, extra: opts.extra })}
<body data-page="${page}" data-lang="${l}">
<header class="top"><a class="logo" href="/${l}/"><i></i>${esc(D.brand)}</a>${langMenu(l, suf, opts.dyn)}</header>
<main class="wrap">${main}</main>
<footer><a href="/${l}/play/gate-rush/">${esc(D.nav.play)}</a><a href="/${l}/me/play-character/">${esc(D.nav.me)}</a><a href="/${l}/friends/chemistry/">${esc(D.nav.friends)}</a><a href="/${l}/play/commute/">${esc(opts.fa ? opts.fa.commute : D.commute.link)}</a><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a><a href="/${l}/play/winter-break/">${esc(D.winter.link)}</a><a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a><a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a><a href="/${l}/play/echo-courier/">${esc(ET[l].name)}</a><a href="/${l}/play/orbit-switch/">${esc(OT[l].name)}</a>${l === 'ko' ? PUZZLE_FOOTER_LINKS + CALC_FOOTER_LINKS + `<a href="/ko/webgame/">${opts.fa ? opts.fa.webgame : '웹겜 모아보기'}</a>` : WEBGAME_X[l] ? `<a href="/${l}/webgame/">${esc(opts.fa ? opts.fa.webgame : WEBGAME_X[l].link)}</a>` : ''}<a href="/${l}/christmas/">${esc(CX[l].link)}</a><a href="/${l}/about/">${esc(D.nav.about)}</a><a href="/${l}/privacy/">${esc(D.nav.privacy)}</a><span>© ${esc(D.brand)} · playtoday.cloud</span></footer>
<script id="i18n" type="application/json">${JSON.stringify(D).replace(/</g, '\\u003c')}</script>
<script src="/js/gev.js"></script>
${main.includes('data-seo-card') ? '<script src="/js/landing.js" defer></script>\n' : ''}<script type="module" src="/js/season.js"></script>
<script type="module" src="/js/track.js"></script>
<script type="module" src="/js/app.js"></script>
</body></html>`;
}

// t_ad5b48b3: hw-banner(11월 문구) 시즌 창 2026-12-01 0시(KST) 종료. 12월 문구가 없어 창 밖에는 서버 렌더도 하지 않는다(HTML 0건).
const HW_BANNER_UNTIL = 1796050800000;
const hwBanner = (D) => (Date.now() < HW_BANNER_UNTIL ? `<aside class="hw-banner" aria-label="Notice" data-from="0" data-until="${HW_BANNER_UNTIL}"><b>${esc(D.halloween.banner)}</b><span>${esc(D.halloween.sub)}</span></aside>` : '');
const charImg = (c, size = 96, alt = '') => `<img src="/img/chars/${c}.svg" width="${size}" height="${size}" alt="${esc(alt)}" loading="lazy">`;

// 1209 노출 쿼리 랜딩 CTA (ko만, t_6578ed06)
// t_755c384e: 검색 랜딩 첫 화면 플레이 카드(인라인, 팝업·자동 이동 없음). 문구는 사실만(무료·설치 불필요·30초).
const SEO_CARD = {
  'ja-home': { from: 'seo-ja-home', btn: 'ゲートラッシュを1回あそぶ（30秒）', line: 'ゲートを選んで軍団を増やし、攻撃をよけよう ・ 画面を左右にスワイプ ・ 1回30秒', note: 'インストール・登録不要' },
  'ja-chem': { from: 'seo-ja-chem', btn: '30秒だけ遊ぶ', note: '診断の前でも後でもOK。インストール・登録不要' },
  'en-break': { from: 'seo-en-break', btn: 'Play Gate Rush · one 30-second round', line: 'Pick gates to grow your squad and dodge attacks · swipe left and right · 30 seconds a round', note: 'Free · no install · no sign-up' },
  'zh-break': { from: 'seo-zh-break', btn: '玩一局闸门冲刺（30秒）', line: '选择闸门壮大军团并躲开攻击 · 左右滑动屏幕操作 · 每局30秒', note: '免费 · 无需安装 · 无需注册' },
  'ja-webgame': { from: 'seo-ja-webgame', btn: 'ゲートラッシュを1回あそぶ（30秒）', line: 'ゲートを選んで軍団を増やし、攻撃をよけよう ・ 画面を左右にスワイプ ・ 1回30秒', note: 'インストール・登録不要' },
  'ja-break': { from: 'seo-ja-break', btn: 'ゲートラッシュを1回あそぶ（30秒）', line: 'ゲートを選んで軍団を増やし、攻撃をよけよう ・ 画面を左右にスワイプ ・ 1回30秒', note: 'インストール・登録不要' },
  'ko-webgame': { from: 'seo-ko-webgame', btn: '게이트 러시 한 판 시작 (30초)', line: '게이트를 골라 군단을 키우고 공격을 피하세요 · 화면을 좌우로 밀어 조작 · 한 판 30초', note: '무료 · 설치·가입 없음' },
  'ko-30sec': { from: 'seo-ko-30sec', ...L30.ko.card },
  'en-30sec': { from: 'seo-en-30sec', ...L30.en.card },
  'ko-break': { from: 'seo-ko-break', btn: '게이트 러시 한 판 시작 (30초)', line: '게이트를 골라 군단을 키우고 공격을 피하세요 · 화면을 좌우로 밀어 조작 · 한 판 30초', note: '무료 · 설치·가입 없음' },
  'ko-home': { from: 'seo-ko-home', btn: '게이트 러시 한 판 시작 (30초)', line: '게이트를 골라 군단을 키우고 공격을 피하세요 · 화면을 좌우로 밀어 조작 · 한 판 30초', note: '무료 · 설치·가입 없음' },
  'en-home': { from: 'seo-en-home', btn: 'Play Gate Rush · one 30-second round', line: 'Pick gates to grow your squad and dodge attacks · swipe left and right · 30 seconds a round', note: 'Free · no install · no sign-up' },
  'zh-home': { from: 'seo-zh-home', btn: '玩一局闸门冲刺（30秒）', line: '选择闸门壮大军团并躲开攻击 · 左右滑动屏幕操作 · 每局30秒', note: '免费 · 免安装 · 免注册' },
  'pt-home': { from: 'seo-pt-home', btn: 'Jogar uma partida de Gate Rush (30 s)', line: 'Escolha portões para aumentar seu exército e desvie dos ataques · deslize para os lados · 30 segundos por partida', note: 'Grátis · sem instalar · sem cadastro' },
  'es-home': { from: 'seo-es-home', btn: 'Jugar una partida de Gate Rush (30 s)', line: 'Elige puertas para hacer crecer tu ejército y esquiva los ataques · desliza a izquierda y derecha · 30 segundos por partida', note: 'Gratis · Sin instalar · Sin registro' },
};
export const seoCard = (l, k) => { const c = SEO_CARD[k]; return `${c.line ? `<p class=\"seo-line\" data-seo-line>${esc(c.line)}</p>` : ''}<div class=\"row seo-card\" data-seo-card=\"${c.from}\"><a class=\"btn\" data-seo-cta href=\"/${l}/play/gate-rush/?from=${c.from}\">${esc(c.btn)}</a><span class=\"muted\">${esc(c.note)}</span></div>`; };
const KO_CTA = { ko: { lobby: '30초 한 판 시작하기', qb: '지금 한 판 하기', qb2: '다른 게임 보기' } };

const faqHtml = (D) => `<div class="prose" data-faq><h2>FAQ</h2><h3>${esc(D.faq.q1)}</h3><p>${esc(D.faq.a1)}</p><h3>${esc(D.faq.q2)}</h3><p>${esc(D.faq.a2)}</p></div>`;

function pageBody(l, key) {
  const D = dict[l], g = D.game, q = D.quiz;
  const disc = `<p class="disc" data-disclaimer>${esc(q.disclaimer)}</p>`;
  if (key === 'lobby') {
    const c = D.lobby.cards;
    return `${hwBanner(D)}<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(D.lobby.h1)}</h1>${l === 'ja' ? seoCard(l, 'ja-home') : ''}${l === 'ko' ? seoCard(l, 'ko-home') : ''}${l === 'es' ? seoCard(l, 'es-home') : ''}${l === 'en' ? seoCard(l, 'en-home') : ''}${l === 'zh-hans' ? seoCard(l, 'zh-home') : ''}${l === 'pt-br' ? seoCard(l, 'pt-home') : ''}${l === 'ko' ? '<p class="more"><a class="btn ghost" data-from-link="30sec" href="/ko/play/30-second-game/">30초 게임 모아보기 →</a></p>' : ''}${l === 'en' ? '<p class="more"><a class="btn ghost" data-from-link="30sec" href="/en/play/30-second-games/">All 30-second games →</a></p>' : ''}<p>${esc(D.lobby.sub)}<span data-from="0" data-until="1794495600000" hidden> ${esc(D.lobby.subSeason)}</span><span data-from="1794495600000" data-until="1796050800000" hidden> ${esc(D.lobby.subSeason2)}</span><span data-from="1796050800000" data-until="1798729200000" hidden> ${esc(D.lobby.subSeason3)}</span></p><p class=\"muted\">${esc(D.lobby.adj)}</p><p data-from="1796050800000" data-until="${XMAS_LINK_UNTIL}"><a href="/${l}/christmas/" data-xmas-link>${esc(D.lobby.xmasLink + XMAS_HOME_SUFFIX[l])}</a></p></section>
${l === 'ko' ? PUZZLE_HOME + CALC_HOME + '<section><h2>심심할 때 5분게임, 30초면 시작</h2><p class="muted">5분게임 찾는 중이라면 게이트 러시 한 판부터. <a href="/ko/webgame/">웹겜 4종 한눈에 보기</a></p></section>' : ''}${l === 'en' ? '<p class="muted"><a href="/en/webgame/">All free web games</a></p>' : ''}<nav class="grid3" aria-label="${esc(D.brand)}">
<a class="card cat hl" href="/${l}/play/gate-rush/" aria-label="${esc(c.play.aria)}"><span class="tag">${esc(D.nav.play)}</span><img src="/img/gate-rush.svg" width="150" height="150" alt=""><h3>${esc(c.play.t)}</h3><p>${esc(c.play.d)}</p><span class="btn go">${esc(c.play.cta)}</span></a>
<a class="card cat" href="/${l}/me/play-character/"><span class="tag">${esc(D.nav.me)}</span>${charImg('SPH', 150)}<h3>${esc(c.me.t)}</h3><p>${esc(c.me.d)}</p><span class="btn ghost go">${esc(c.me.cta)}</span></a>
<a class="card cat" href="/${l}/friends/chemistry/"><span class="tag">${esc(D.nav.friends)}</span><span class="pair">${charImg('SIH', 72)}${charImg('CPT', 72)}</span><h3>${esc(c.friends.t)}</h3><p>${esc(c.friends.d)}</p><span class="btn ghost go">${esc(c.friends.cta)}</span></a>
</nav>
<section class="card row" style="justify-content:space-between"><div><h3>${esc(D.lobby.daily)}</h3><p class="muted" style="margin:0">${esc(D.lobby.dailyDesc)}</p></div><a class="btn ghost" href="/${l}/play/gate-rush/" data-daily>${esc(D.lobby.daily)} →</a></section>
<a class="card row" href="/${l}/play/magnet-harbor/" data-game="magnet-harbor" style="margin-top:14px;justify-content:space-between;text-decoration:none;color:inherit"><img src="/img/magnet-harbor.svg" width="64" height="64" alt=""><div style="flex:1;min-width:0"><h3>${esc(MT[l].name)}</h3><p class="muted" style="margin:0">${esc(MT[l].desc)}</p></div><span class="btn ghost">${esc(MT[l].start)} →</span></a>
<a class="card row" href="/${l}/play/echo-courier/" data-game="echo-courier" style="margin-top:14px;justify-content:space-between;text-decoration:none;color:inherit"><div style="flex:1;min-width:0"><h3>${esc(ET[l].name)}</h3><p class="muted" style="margin:0">${esc(ET[l].desc)}</p></div><span class="btn ghost">${esc(MT[l].start)} →</span></a>
<a class="card row" href="/${l}/play/orbit-switch/" data-game="orbit-switch" style="margin-top:14px;justify-content:space-between;text-decoration:none;color:inherit"><div style="flex:1;min-width:0"><h3>${esc(OT[l].name)}</h3><p class="muted" style="margin:0">${esc(OT[l].desc)}</p></div><span class="btn ghost">${esc(MT[l].start)} →</span></a>
<p class="muted"><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a> · <a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a> · <a href="/${l}/play/winter-break/">${esc(D.winter.link)}</a></p>${l === 'ja' ? JA_CALC_LINKS(8) : ''}`;
  }
  if (key === 'game') {
    return `${hwBanner(D)}<div class="layout-game"><section class="intro"><span class="tag">${esc(D.nav.play)} · 30s</span><h1>${esc(g.name)} — ${esc(g.h1)}</h1><p>${esc(g.intro)}</p>
<p class="muted"><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a> · <a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a></p>
<h2>${esc(g.controlsTitle)}</h2><ul class="prose">${g.controls.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(g.tipsTitle)}</h2><ol class="prose">${g.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<h2>${esc(g.patternsTitle)}</h2><ul class="prose">${Object.values(g.patterns).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<div class="shots"><img src="/img/shots/rush-1.png" width="540" height="960" alt="${esc(g.shotAlt[0])}" loading="lazy"><img src="/img/shots/rush-2.png" width="540" height="960" alt="${esc(g.shotAlt[1])}" loading="lazy"></div></section>
<section class="gamecol" id="game" aria-label="${esc(g.name)}"></section></div>`;
  }
  if (key === 'quiz') {
    return `<section class="hero"><span class="tag">${esc(D.nav.me)}</span><h1>${esc(q.title)}</h1><p>${esc(q.intro)}</p></section>
<section id="quiz" class="card"><button class="btn" data-start>${esc(q.start)}</button></section>${disc}
<h2>${esc(q.charsTitle)}</h2><div class="chars">${CODES.map((c) => `<a class="card" href="/${l}/me/play-character/types/${c.toLowerCase()}/">${charImg(c, 96, D.types[c].name)}<b>${esc(D.types[c].name)}</b><span>${esc(D.types[c].one)}</span></a>`).join('')}</div>`;
  }
  if (key.startsWith('type-')) {
    const c = key.slice(5), T = D.types[c], b = bestBuddy(c);
    return `<section class="hero result"><img class="char" src="/img/chars/${c}.svg" width="240" height="240" alt="${esc(T.name)}"><div><span class="tag" style="background:${COLORS[c]}33;color:${COLORS[c]}">${esc(q.title)}</span><h1>${esc(T.name)}</h1><p><b>${esc(T.one)}</b></p><p>${esc(T.desc)}</p>
<p>${esc(q.best)}: <a href="/${l}/me/play-character/types/${b.toLowerCase()}/">${esc(D.types[b].name)}</a></p><div class="row"><a class="btn" href="/${l}/me/play-character/">${esc(q.takeQuiz)}</a><a class="btn ghost" href="/${l}/friends/chemistry/">${esc(D.cta.chem)}</a><a class="btn ghost" href="/${l}/play/gate-rush/">${esc(D.lobby.cards.play.cta)}</a></div></div></section>${disc}
<p class="muted"><a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a></p>
<h2>${esc(q.charsTitle)}</h2><div class="chars">${CODES.filter((x) => x !== c).map((x) => `<a class="card" href="/${l}/me/play-character/types/${x.toLowerCase()}/">${charImg(x, 72, D.types[x].name)}<b>${esc(D.types[x].name)}</b></a>`).join('')}</div>`;
  }
  if (key === 'quickbreak') {
    const Q = D.quickbreak;
    return `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(Q.h1)}</h1>${{ en: 'en-break', 'zh-hans': 'zh-break', ja: 'ja-break', ko: 'ko-break' }[l] ? seoCard(l, { en: 'en-break', 'zh-hans': 'zh-break', ja: 'ja-break', ko: 'ko-break' }[l]) : ''}${KO_CTA[l] ? `<div class="row"><a class="btn" href="/${l}/play/gate-rush/">${esc(KO_CTA[l].qb)}</a><a class="btn ghost" href="/${l}/webgame/">${esc(KO_CTA[l].qb2)}</a></div>` : ''}<p>${esc(Q.p1)}</p><p>${esc(Q.p2)}</p>${QB_X[l] ? `<h2>${esc(QB_X[l].h2)}</h2><p>${esc(QB_X[l].p3)}</p><p>${QB_X[l].links.map(([k, t]) => `<a href="/${l}/${k}">${esc(t)}</a>`).join(' · ')}</p>` : ''}<div class="row"><a class="btn${KO_CTA[l] ? ' ghost' : ''}" href="/${l}/play/gate-rush/">${esc(D.lobby.cards.play.cta)}</a><a class="btn ghost" href="/${l}/me/play-character/">${esc(D.lobby.cards.me.cta)}</a><a class="btn ghost" href="/${l}/friends/chemistry/">${esc(D.cta.chem)}</a></div><p class="muted"><a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a> · <a href="/${l}/play/winter-break/">${esc(D.winter.link)}</a> · <a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a> · <a href="/${l}/play/echo-courier/">${esc(ET[l].name)}</a> · <a href="/${l}/play/orbit-switch/">${esc(OT[l].name)}</a></p>${faqHtml(D)}</section>`;
  }
  if (key === 'friendplay') {
    const F = D.friendplay;
    return `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(F.h1)}</h1><p>${esc(F.p1)}</p><p>${esc(F.p2)}</p><div class="row"><a class="btn" href="/${l}/friends/chemistry/">${esc(D.cta.chem)}</a><a class="btn ghost" href="/${l}/me/play-character/">${esc(D.lobby.cards.me.cta)}</a><a class="btn ghost" href="/${l}/play/gate-rush/">${esc(D.lobby.cards.play.cta)}</a></div><p class="muted"><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a> · <a href="/${l}/play/winter-break/">${esc(D.winter.link)}</a> · <a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a> · <a href="/${l}/play/echo-courier/">${esc(ET[l].name)}</a> · <a href="/${l}/play/orbit-switch/">${esc(OT[l].name)}</a></p></section>`;
  }
  if (key === 'commute') {
    const M = D.commute;
    return `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(M.h1)}</h1><p>${esc(M.p1)}</p><p>${esc(M.p2)}</p><div class="row"><a class="btn" href="/${l}/play/gate-rush/">${esc(D.lobby.cards.play.cta)}</a><a class="btn ghost" href="/${l}/me/play-character/">${esc(D.lobby.cards.me.cta)}</a><a class="btn ghost" href="/${l}/friends/chemistry/">${esc(D.cta.chem)}</a></div><p class="muted"><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a> · <a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a> · <a href="/${l}/play/winter-break/">${esc(D.winter.link)}</a> · <a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a> · <a href="/${l}/play/echo-courier/">${esc(ET[l].name)}</a> · <a href="/${l}/play/orbit-switch/">${esc(OT[l].name)}</a></p></section>`;
  }
  if (key === 'winter') {
    const W = D.winter;
    return `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(W.h1)}</h1><p>${esc(W.p1)}</p><p>${esc(W.p2)}</p><div class="row"><a class="btn" href="/${l}/play/gate-rush/">${esc(D.lobby.cards.play.cta)}</a><a class="btn ghost" href="/${l}/me/play-character/">${esc(D.lobby.cards.me.cta)}</a><a class="btn ghost" href="/${l}/friends/chemistry/">${esc(D.cta.chem)}</a></div><p class="muted"><a href="/${l}/play/quick-break/">${esc(D.quickbreak.link)}</a> · <a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a> · <a href="/${l}/play/magnet-harbor/">${esc(MT[l].name)}</a> · <a href="/${l}/play/echo-courier/">${esc(ET[l].name)}</a> · <a href="/${l}/play/orbit-switch/">${esc(OT[l].name)}</a></p><p data-from="1796050800000" data-until="${XMAS_LINK_UNTIL}"><a href="/${l}/christmas/" data-xmas-link>${esc(D.lobby.xmasLink + XMAS_HOME_SUFFIX[l])}</a></p>${faqHtml(D)}</section>`;
  }
  if (key === 'chem') {
    const C = D.chem;
    return `<section class="hero"><span class="tag">${esc(D.nav.friends)}</span><h1>${esc(C.h1)}</h1>${l === 'ja' ? seoCard(l, 'ja-chem') : ''}<p>${esc(C.intro)}</p><ol class="prose">${C.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
<section id="chem" class="card"><p>${esc(D.common.loading)}</p></section>${disc}<p class="muted"><a href="/${l}/friends/things-to-do/">${esc(D.friendplay.link)}</a> · <a href="/${l}/play/commute/">${esc(D.commute.link)}</a></p>`;
  }
  if (key === 'about' || key === 'privacy') {
    const P = D[key];
    return `<section class="hero"><h1>${esc(P.h1)}</h1></section><section class="card prose">${P.body.map((p) => `<p>${esc(p)}</p>`).join('')}${key === 'about' ? `<p>${esc(q.disclaimer)}</p>` : ''}</section>`;
  }
  throw new Error(key);
}

function meta(l, key) {
  const D = dict[l], S = D.seo;
  if (key.startsWith('type-')) { const T = D.types[key.slice(5)]; const full = `${T.name} — ${T.one} | ${D.brand}`, short = `${T.name} | ${D.brand}`; return { title: full.length <= 60 ? full : short.length <= 60 ? short : T.name, desc: T.desc.split(/(?<=[.!?。！？])\s*/).slice(0, 2).join(' ').trim() }; }
  if (key === 'quickbreak') return { title: D.quickbreak.title, desc: D.quickbreak.desc };
  if (key === 'winter') return { title: D.winter.title, desc: D.winter.desc };
  if (key === 'friendplay') return { title: D.friendplay.title, desc: D.friendplay.desc };
  if (key === 'commute') return { title: D.commute.title, desc: D.commute.desc };
  const k = { lobby: 'lobby', game: 'game', quiz: 'quiz', chem: 'chem', quickbreak: 'quickbreak', about: 'about', privacy: 'privacy' }[key];
  return { title: S[k].title, desc: S[k].desc };
}

function jsonld(l, key, m) {
  const D = dict[l];
  if (key === 'lobby') {
    const c = D.lobby.cards, items = [[c.play.t, 'play/gate-rush/'], [c.me.t, 'me/play-character/'], [c.friends.t, 'friends/chemistry/'], [D.quickbreak.link, 'play/quick-break/'], [D.commute.link, 'play/commute/'], [D.friendplay.link, 'friends/things-to-do/'], [D.winter.link, 'play/winter-break/']];
    return { '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebSite', name: D.brand, url: url(l, ''), inLanguage: D.htmlLang },
      { '@type': 'ItemList', name: D.brand, itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, url: url(l, p) })) }] };
  }
  if (key === 'game') return { '@context': 'https://schema.org', '@graph': [{ '@type': 'VideoGame', name: D.game.name, description: m.desc, genre: 'Arcade', gamePlatform: 'Web browser', inLanguage: D.htmlLang, url: url(l, 'play/gate-rush/'), offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' } }, { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: D.brand, item: url(l, '') }, { '@type': 'ListItem', position: 2, name: D.nav.play, item: url(l, 'play/gate-rush/') }] }] };
  const self = url(l, PAGES.find((p) => p[0] === key)[1]);
  const page = { '@type': 'WebPage', name: m.title, description: m.desc, inLanguage: D.htmlLang, url: self };
  const crumbs = [[D.brand, url(l, '')]];
  const quizUrl = url(l, 'me/play-character/'), gameUrl = url(l, 'play/gate-rush/');
  if (key === 'quiz') crumbs.push([D.nav.me, quizUrl]);
  else if (key.startsWith('type-')) crumbs.push([D.nav.me, quizUrl], [D.types[key.slice(5)].name, self]);
  else if (key === 'chem') crumbs.push([D.nav.friends, self]);
  else if (key === 'quickbreak') crumbs.push([D.nav.play, gameUrl], [D.quickbreak.h1, self]);
  else if (key === 'winter') crumbs.push([D.nav.play, gameUrl], [D.winter.h1, self]);
  else if (key === 'commute') crumbs.push([D.nav.play, gameUrl], [D.commute.h1, self]);
  else if (key === 'friendplay') crumbs.push([D.nav.friends, url(l, 'friends/chemistry/')], [D.friendplay.h1, self]);
  else crumbs.push([D.nav[key], self]); // about, privacy
  const graph = [page, { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }];
  if (key === 'quickbreak' || key === 'winter') graph.push({ '@type': 'FAQPage', mainEntity: [[D.faq.q1, D.faq.a1], [D.faq.q2, D.faq.a2]].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  // quiz: ItemList of the 8 types shown on the page (names + links only, no ratings/reviews)
  if (key === 'quiz') graph.push({ '@type': 'ItemList', name: D.quiz.charsTitle, itemListElement: CODES.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: D.types[c].name, url: url(l, `me/play-character/types/${c.toLowerCase()}/`) })) });
  return { '@context': 'https://schema.org', '@graph': graph };
}

function ogFor(l, key) {
  if (key === 'game') return '/og/game.png';
  if (key.startsWith('type-')) return `/og/type-${key.slice(5)}-${l}.png`;
  return `/og/site-${l}.png`;
}

function write(rel, html) {
  const p = `${ROOT}public/${rel}`;
  mkdirSync(p.replace(/[^/]*$/, ''), { recursive: true });
  writeFileSync(p, html);
}

// 의견남기기 위젯(t_3a1c9b31): 모든 언어 페이지 </body> 앞에 공개 모드 위젯을 붙인다. 수집은 nara-web 공개 API.
// site = maeil-<게임 slug>(play/<slug>/), 그 밖의 페이지는 maeil-site. 캡처는 사용자가 켤 때만(public="1").
export const FEEDBACK_ENDPOINT = 'https://nara.salusai.kr/api/feedback/public';
const FB_LABEL = { ko: '의견남기기', en: 'Feedback', ja: 'ご意見', 'zh-hans': '意见反馈', es: 'Comentarios', 'pt-br': 'Feedback' };
export function feedbackTag(rel) {
  const m = rel.match(/^([a-z-]+)\/play\/([a-z0-9-]+)\//);
  const l = rel.split('/')[0];
  const site = 'maeil-' + (m ? m[2] : 'site');
  return `<feedback-widget public="1" site="${site}" endpoint="${FEEDBACK_ENDPOINT}" label="${FB_LABEL[l] || 'Feedback'}"></feedback-widget><script src="/js/feedback-widget.js" defer></script>\n`;
}

// 0102-09: 검색 랜딩·언어 홈의 bare gate-rush 링크에 ?from=<allowlist> 부여(direct로 섞이던 유입 출처 분리). 문구·meta 불변.
// 페이지별 우선 키 → 없으면 언어 홈 키(seo-<l>-home). 모두 lib/events.js SEO_FROMS 값.
export const LANDING_FROM = {
  'play/quick-break': { ko: 'seo-ko-break', en: 'seo-en-break', ja: 'seo-ja-break', 'zh-hans': 'seo-zh-break' },
  'play/30-second-game': { ko: 'seo-ko-30sec' },
  'play/30-second-games': { en: 'seo-en-30sec' },
};
const HOME_FROM = { ko: 'seo-ko-home', en: 'seo-en-home', ja: 'seo-ja-home', 'zh-hans': 'seo-zh-home', es: 'seo-es-home', 'pt-br': 'seo-pt-home' };
const FROM_PAGES = ['play/quick-break', 'play/30-second-game', 'play/30-second-games', 'play/commute', 'play/winter-break', ''];
function injectLandingFrom() {
  for (const l of LANGS) for (const pg of FROM_PAGES) {
    const p = `${ROOT}public/${l}/${pg ? pg + '/' : ''}index.html`;
    if (!existsSync(p)) continue;
    const from = (LANDING_FROM[pg] || {})[l] || HOME_FROM[l];
    const h = readFileSync(p, 'utf8');
    const bare = `href="/${l}/play/gate-rush/"`;
    if (!h.includes(bare)) continue;
    writeFileSync(p, h.split(bare).join(`href="/${l}/play/gate-rush/?from=${from}"`));
  }
}
function injectFeedback() {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.html') ? [`${d}/${e.name}`] : []));
  const files = ['index.html', ...LANGS.flatMap((l) => walk(`${ROOT}public/${l}`).map((p) => p.slice(`${ROOT}public/`.length)))];
  for (const rel of files) {
    const p = `${ROOT}public/${rel}`;
    const h = readFileSync(p, 'utf8');
    if (h.includes('<feedback-widget') || !h.includes('</body>')) continue;
    writeFileSync(p, h.replace('</body>', feedbackTag(rel) + '</body>'));
  }
}

// 1227-09: ko/en 롱테일 랜딩 (ko ↔ en 쌍 hreflang, 기존 페이지 불변)
const L30_ALT = `<link rel="alternate" hreflang="ko" href="${SITE}/ko/${L30_PATH.ko}"><link rel="alternate" hreflang="en" href="${SITE}/en/${L30_PATH.en}"><link rel="alternate" hreflang="x-default" href="${SITE}/en/${L30_PATH.en}">`;
function buildLanding30(l) {
  const X = L30[l], D = dict[l], suf = L30_PATH[l], self = url(l, suf);
  const cards = X.games.map(([k, n, d]) => k === 'gate-rush' ? `<div class="card" style="display:block"><b>${esc(n)}</b><br><span class="muted">${esc(d)}</span>${seoCard(l, l + '-30sec')}</div>` : `<div class="card" style="display:block"><b>${esc(n)}</b><br><span class="muted">${esc(d)}</span><div class="row"><a class="btn" href="/${l}/play/${k}/?from=${X.from}">${esc(X.cta)}</a></div></div>`);
  const main = `<section class="hero"><h1>${esc(X.h1)}</h1><p>${esc(X.desc)}</p></section>
<section class="cards" style="display:grid;grid-template-columns:1fr;gap:12px">${cards.join('')}</section>
<section><p>${esc(X.intro)}</p><h2>${esc(X.h2a)}</h2><ul>${X.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
<section><h2>${esc(X.faqH)}</h2>${X.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
${X.brand ? `<p>${esc(X.brand)}</p>` : ''}<p>${X.more.map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join(' · ')}</p>
<p><a href="/${l}/">${esc(X.home)}</a></p>`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: X.title, description: X.desc, inLanguage: D.htmlLang, url: self }, { '@type': 'FAQPage', mainEntity: X.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
  let html = shell(l, 'landing30', suf, main, { title: X.title, desc: X.desc, og: `/og/site-${l}.png`, jsonld });
  html = html.replace(/<link rel="alternate"[^>]*>/g, '').replace(/<details class="lang">.*?<\/details>/s, '');
  html = html.replace('</head>', L30_ALT + '</head>');
  write(`${l}/${suf}index.html`, html);
  return `  <url><loc>${self}</loc>${L30_ALT.replace(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g, '<xhtml:link rel="alternate" hreflang="$1" href="$2"/>')}</url>`;
}

// 1106-21: ko 전용 얇은 '웹겜' 랜딩 (hreflang 없음, 타 언어 불변). 홈 H1/desc는 건드리지 않는다.
// 1107-09: /ko/webgame/ 본문 보강(게임별 설명·키워드 단락·FAQ·내부 링크). title/desc/H1/카드 불변.
const WEBGAME_FAQ = [
  ['웹겜은 무료인가요?', '네, 매일웹겜의 웹겜 4종은 모두 무료예요. 결제나 구독 없이 바로 즐길 수 있어요.'],
  ['가입이 필요한가요?', '아니요. 설치도 가입도 없이 브라우저에서 바로 시작해요. 기록을 공유할 때만 별명(선택)이 쓰여요.'],
  ['모바일에서도 할 수 있나요?', '네. 스마트폰과 PC 브라우저에서 같은 주소로 열려요. 모바일은 화면을 탭하거나 드래그하고, PC는 키보드를 써요.'],
  ['한 판은 얼마나 걸리나요?', '게이트 러시는 한 판이 약 30초이고, 자석 항구·궤도 스위치·잔상 배달은 한 판이 약 90초예요.'],
];
const WEBGAME_BODY = `<section><h2>5분게임으로 웹겜, 이렇게 골라요</h2>
<p><b>게이트 러시</b> — 30초 동안 좌우 게이트 중 하나를 골라 군단을 키우고, 드론과 레이저를 피해 구역 끝의 보스를 넘는 러너예요. 키보드 ← → 또는 모바일 드래그로 움직이고, 구역을 깰수록 빨라져서 짧게 여러 번 하기 좋아요.</p>
<p><b>자석 항구</b> — 자석 크레인으로 흔들리는 화물을 배에 쌓아 90초 동안 최대한 많이 보내는 게임이에요. 타이밍과 균형이 중요해서 차분하게 집중하고 싶을 때 잘 맞아요.</p>
<p><b>궤도 스위치</b> — 화면을 탭할 때마다 궤도가 바뀌어 장애물을 피하는 90초 웹게임이에요. 조작은 탭 하나뿐이라 처음 해도 금방 익숙해지고, 점점 빨라지는 속도가 난이도를 만들어요.</p>
<p><b>잔상 배달</b> — 잔상으로 남은 이전 경로를 기억해서 같은 길로 배달하는 90초 게임이에요. 기억력과 순발력을 같이 쓰는 편이라 가볍게 머리를 쓰고 싶을 때 좋아요.</p></section>
<section><h2>설치 없이 바로 하는 웹겜이란?</h2>
<p>웹겜(웹게임)은 앱을 내려받지 않고 브라우저에서 바로 실행하는 무료 브라우저 게임이에요. 매일웹겜의 짧은 게임은 링크를 열면 곧바로 시작되고, 가입이나 설치가 없어요. 스마트폰과 PC 모두 같은 주소로 즐길 수 있어서 이동 중이나 쉬는 시간에 한 판 하기 좋아요.</p>
<p>한 판이 30초에서 90초라서 부담 없는 짧은 게임을 찾는 분께 맞아요. 마음에 들면 같은 판 도전 링크로 친구에게 기록을 겨뤄 보자고 보낼 수도 있어요. 공유는 언제나 선택이고, 공유하지 않아도 모든 게임을 끝까지 즐길 수 있어요. 처음이라면 가장 짧은 게이트 러시 한 판으로 가볍게 시작해 보세요. 게임을 마친 뒤에는 10문항 캐릭터 테스트와 친구 케미도 이어서 해 볼 수 있어요.</p></section>
<section><h2>자주 묻는 질문</h2>
${WEBGAME_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<p>게임 말고 숫자 계산이 필요하면: <a href="/calc/">오늘 계산기 10종</a> · <a href="/calc/percent/">퍼센트 계산기</a> · <a href="/calc/wage/">시급 계산기</a> · <a href="/calc/age/">만 나이 계산기</a></p>
<p>30초 게임 다음엔 나 알아보기: <a href="/ko/me/play-character/">나의 놀이 캐릭터 테스트</a> · <a href="/ko/friends/chemistry/">친구 케미 보기</a></p>`;
const WEBGAME = { title: '5분게임·웹겜 추천 4종 — 가입 없이 바로 하는 무료 웹게임', desc: '웹겜·5분게임 추천, 설치·가입 없이 바로 한 판. 게이트 러시·자석 항구·궤도 스위치·잔상 배달 4종, 한 판 30~90초 무료 웹게임이에요.', h1: '30초면 시작하는 웹겜 4종, 설치 없이 바로' };
function buildWebgame() {
  const D = dict.ko, suf = 'webgame/', self = url('ko', suf);
  const cards = [[D.game.name, 'play/gate-rush/', '30초 안에 문을 골라 달리는 무료 웹겜'], [MT.ko.name, 'play/magnet-harbor/', MT.ko.seoDesc], [OT.ko.name, 'play/orbit-switch/', OT.ko.seoDesc], [ET.ko.name, 'play/echo-courier/', ET.ko.seoDesc]];
  const main = `<section class="hero"><h1>${esc(WEBGAME.h1)}</h1>${seoCard('ko', 'ko-webgame')}<p>${esc(WEBGAME.desc)}</p></section>
<section class="cards" style="display:grid;grid-template-columns:1fr;gap:12px">${cards.map(([n, p, d]) => `<a class="card" style="display:block" href="/ko/${p}"><b>${esc(n)}</b><br><span class="muted">${esc(d)}</span></a>`).join('')}</section>
${WEBGAME_BODY}
<p><a href="/ko/">${esc(D.brand)} 홈으로</a></p>`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: WEBGAME.title, description: WEBGAME.desc, inLanguage: D.htmlLang, url: self }, { '@type': 'FAQPage', mainEntity: WEBGAME_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@type': 'ItemList', name: WEBGAME.h1, itemListElement: cards.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, url: url('ko', p) })) }] };
  let html = shell('ko', 'webgame', suf, main, { title: WEBGAME.title, desc: WEBGAME.desc, og: '/og/site-ko.png', jsonld });
  html = html.replace(/<link rel="alternate"[^>]*>/g, '').replace(/<details class="lang">.*?<\/details>/s, '');
  html = html.replace('</head>', WEBGAME_ALT + '</head>');
  write(`ko/${suf}index.html`, html);
  return self;
}


// 1119-08: /en·/ja /webgame/, 1119-09: zh-hans·es·pt-br 추가 — 6언어 hreflang 상호.
const WEBGAME_X = {
  en: { link: 'All web games', title: 'Free Web Games: 30-Second Rounds, No Sign-Up', h1: 'Free web games you can play right now', desc: 'Free web games you can play now: Gate Rush, Magnet Harbor, Orbit Switch and Echo Courier. 30–90 seconds a round, no install, no sign-up.',
    cards: [['gate-rush', 'Pick a gate, grow your squad and beat the boss in a 30-second runner.'], ['magnet-harbor', 'Stack swinging cargo with a magnet crane and ship boats in 90 seconds.'], ['orbit-switch', 'Tap to switch orbits and dodge obstacles for 90 seconds.'], ['echo-courier', 'Remember your echo trail and deliver along the same route for 90 seconds.']],
    h2a: 'How to pick a web game', pa: 'Gate Rush takes about 30 seconds a round. Magnet Harbor, Orbit Switch and Echo Courier take about 90 seconds. Controls are a drag or a tap, so you can start in seconds.',
    h2b: 'What is a no-install web game?', pb: 'A web game runs in your browser: open the link and play. There is nothing to download and no account to create, on phone or desktop. Sharing a challenge link with a friend is always optional.',
    faq: [['Are these web games free?', 'Yes. All four are free, with no purchase or subscription.'], ['Do I need to sign up?', 'No. Open the page and press start. A nickname is only used if you choose to share a score.'], ['Can I play on my phone?', 'Yes. The same address works on phone and desktop browsers.'], ['How long is one round?', 'Gate Rush is about 30 seconds; the other three are about 90 seconds.']], faqH: 'FAQ', home: 'Back to Daily Arcade' },
  ja: { link: 'ブラウザゲーム一覧', title: '30秒ゲーム無料｜ブラウザゲーム4種 登録なしですぐ', h1: '30秒ゲームが今すぐ遊べる無料ブラウザゲーム', desc: '30秒ゲーム（30秒 ゲーム）で暇つぶし。ゲートラッシュ・マグネットハーバーなど無料ブラウザゲーム4種、1回30〜90秒、スマホもPCも「登録なし」。',
    cards: [['gate-rush', 'ゲートを選んで軍団を育て、30秒でボスを突破するランゲーム。'], ['magnet-harbor', '磁石クレーンで揺れる荷物を積み、90秒で船を出港させる。'], ['orbit-switch', 'タップで軌道を切り替えて障害物を避ける90秒ゲーム。'], ['echo-courier', '残像の軌道を覚えて同じ道で届ける90秒ゲーム。']],
    h2a: 'ブラウザゲームの選び方', pa: 'ゲートラッシュは1回約30秒、マグネットハーバー・オービットスイッチ・残像デリバリーは約90秒です。操作はドラッグかタップだけなので、すぐ始められます。30秒ゲームも5分ゲームも、スキマ時間にちょうどいい無料のブラウザゲームです。',
    h2b: 'インストール不要のブラウザゲームとは', pb: 'ブラウザゲームはアプリを入れずに、リンクを開くだけで遊べるゲームです。登録も不要で、スマホでもPCでも同じアドレスで遊べます。挑戦リンクの共有は任意です。',
    faq: [['無料で遊べますか？', 'はい。4種すべて無料で、課金や購読はありません。'], ['登録は必要ですか？', 'いいえ。ページを開いてスタートを押すだけです。ニックネームはスコアを共有する時だけ使います。'], ['スマホでも遊べますか？', 'はい。スマホでもPCでも同じアドレスで開けます。'], ['1回はどのくらいですか？', 'ゲートラッシュは約30秒、ほかの3種は約90秒です。']], faqH: 'よくある質問', home: 'まいにちアーケードのホームへ' },
  'zh-hans': { link: '网页游戏合集', title: '网页游戏免费玩｜30秒一局，无需安装', h1: '打开就能玩的免费网页游戏', desc: '网页游戏免费玩：闸门冲刺、磁力港口、轨道切换、残影快递4款，每局30至90秒，手机电脑都能玩，无需安装、无需注册。',
    cards: [['gate-rush', '选择闸门壮大队伍，30秒内击败终点Boss的跑酷游戏。'], ['magnet-harbor', '用磁力吊机堆叠摇晃的货物，90秒内让货船出港。'], ['orbit-switch', '点击切换轨道躲避障碍的90秒游戏。'], ['echo-courier', '记住残影轨迹，沿着同一路线送货的90秒游戏。']],
    h2a: '如何挑选网页游戏', pa: '闸门冲刺每局约30秒，磁力港口、轨道切换和残影快递每局约90秒。操作只有拖动或点击，几秒就能上手。',
    h2b: '什么是免安装的网页游戏？', pb: '网页游戏直接在浏览器中运行：打开链接就能玩，无需下载，也无需创建账号，手机和电脑都能用。把挑战链接分享给朋友完全是自愿的。',
    faq: [['这些网页游戏免费吗？', '是的，4款全部免费，没有付费或订阅。'], ['需要注册吗？', '不需要。打开页面点击开始即可。只有在你选择分享成绩时才会用到昵称。'], ['可以在手机上玩吗？', '可以。手机和电脑浏览器使用同一个地址。'], ['一局要多久？', '闸门冲刺约30秒，其余三款约90秒。']], faqH: '常见问题', home: '返回每日街机' },
  es: { link: 'Todos los juegos web', title: 'Juegos web gratis | 30 segundos por partida, sin instalar', h1: 'Juegos web gratis para jugar ahora mismo', desc: 'Juegos web gratis: Gate Rush, Magnet Harbor, Orbit Switch y Echo Courier. De 30 a 90 segundos por partida, en móvil o PC, sin registro y sin instalar.',
    cards: [['gate-rush', 'Elige una puerta, haz crecer tu escuadrón y vence al jefe en 30 segundos.'], ['magnet-harbor', 'Apila carga que se balancea con una grúa magnética y zarpa en 90 segundos.'], ['orbit-switch', 'Toca para cambiar de órbita y esquiva obstáculos durante 90 segundos.'], ['echo-courier', 'Recuerda tu estela y entrega por la misma ruta durante 90 segundos.']],
    h2a: 'Cómo elegir un juego web', pa: 'Gate Rush dura unos 30 segundos por partida. Magnet Harbor, Orbit Switch y Echo Courier duran unos 90 segundos. Solo arrastras o tocas, así que empiezas en segundos.',
    h2b: '¿Qué es un juego web sin instalación?', pb: 'Un juego web se ejecuta en tu navegador: abres el enlace y juegas. No hay nada que descargar ni cuenta que crear, en móvil o en ordenador. Compartir un reto con un amigo es siempre opcional.',
    faq: [['¿Estos juegos web son gratis?', 'Sí. Los cuatro son gratis, sin compras ni suscripciones.'], ['¿Necesito registrarme?', 'No. Abre la página y pulsa empezar. El apodo solo se usa si decides compartir tu puntuación.'], ['¿Puedo jugar en el móvil?', 'Sí. La misma dirección funciona en el navegador del móvil y del ordenador.'], ['¿Cuánto dura una partida?', 'Gate Rush dura unos 30 segundos; los otros tres, unos 90.']], faqH: 'Preguntas frecuentes', home: 'Volver a Arcade Diario' },
  'pt-br': { link: 'Todos os jogos web', title: 'Jogos de navegador grátis | 30 s por partida, sem instalar', h1: 'Jogos web grátis para jogar agora', desc: 'Jogos de navegador grátis: Gate Rush, Magnet Harbor, Orbit Switch e Echo Courier. De 30 a 90 segundos por partida, no celular ou PC, sem cadastro.',
    cards: [['gate-rush', 'Escolha um portão, aumente seu esquadrão e vença o chefe em 30 segundos.'], ['magnet-harbor', 'Empilhe cargas balançando com um guindaste magnético e parta em 90 segundos.'], ['orbit-switch', 'Toque para trocar de órbita e desviar de obstáculos por 90 segundos.'], ['echo-courier', 'Lembre o rastro do eco e entregue pelo mesmo caminho por 90 segundos.']],
    h2a: 'Como escolher um jogo web', pa: 'Gate Rush leva cerca de 30 segundos por rodada. Magnet Harbor, Orbit Switch e Echo Courier levam cerca de 90 segundos. Você só arrasta ou toca, então começa em segundos.',
    h2b: 'O que é um jogo web sem instalação?', pb: 'Um jogo web roda no navegador: abra o link e jogue. Não há nada para baixar nem conta para criar, no celular ou no computador. Compartilhar um desafio com um amigo é sempre opcional.',
    faq: [['Esses jogos web são grátis?', 'Sim. Os quatro são grátis, sem compras nem assinatura.'], ['Preciso me cadastrar?', 'Não. Abra a página e toque em começar. O apelido só é usado se você escolher compartilhar a pontuação.'], ['Posso jogar no celular?', 'Sim. O mesmo endereço funciona no navegador do celular e do computador.'], ['Quanto dura uma rodada?', 'Gate Rush leva cerca de 30 segundos; os outros três, cerca de 90.']], faqH: 'Perguntas frequentes', home: 'Voltar ao Arcade Diário' },
};
const WEBGAME_ALT = LANGS
  .map((x) => `<link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, 'webgame/')}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}/en/webgame/">`;
function buildWebgameX(l) {
  const X = WEBGAME_X[l], D = dict[l], suf = 'webgame/', self = url(l, suf);
  const names = { 'gate-rush': D.game.name, 'magnet-harbor': MT[l].name, 'orbit-switch': OT[l].name, 'echo-courier': ET[l].name };
  const cards = X.cards.map(([k, d]) => [names[k], `play/${k}/`, d]);
  const main = `<section class="hero"><h1>${esc(X.h1)}</h1>${l === 'ja' ? seoCard(l, 'ja-webgame') : ''}<p>${esc(X.desc)}</p></section>
<section class="cards" style="display:grid;grid-template-columns:1fr;gap:12px">${cards.map(([n, p, d]) => `<a class="card" style="display:block" href="/${l}/${p}"><b>${esc(n)}</b><br><span class="muted">${esc(d)}</span></a>`).join('')}</section>
<section><h2>${esc(X.h2a)}</h2><p>${esc(X.pa)}</p></section>
<section><h2>${esc(X.h2b)}</h2><p>${esc(X.pb)}</p></section>
<section><h2>${esc(X.faqH)}</h2>${X.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<p><a href="/${l}/">${esc(X.home)}</a></p>${l === 'ja' ? JA_CALC_LINKS(2) : ''}`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: X.title, description: X.desc, inLanguage: D.htmlLang, url: self }, { '@type': 'FAQPage', mainEntity: X.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }, { '@type': 'ItemList', name: X.h1, itemListElement: cards.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, url: url(l, p) })) }] };
  let html = shell(l, 'webgame', suf, main, { title: X.title, desc: X.desc, og: `/og/site-${l}.png`, jsonld });
  html = html.replace(/<link rel="alternate"[^>]*>/g, '').replace(/<details class="lang">.*?<\/details>/s, '');
  html = html.replace('</head>', WEBGAME_ALT + '</head>');
  write(`${l}/${suf}index.html`, html);
  return self;
}

// 크리스마스 D-day 시의성 랜딩 6언어 (t_342fb939). 숫자는 클라이언트가 오늘(KST) 기준으로 채우고, 서버 HTML 은 날짜 규칙·FAQ·JSON-LD 를 담는다.
// 1214-21 개선 1: 12/25~12/31(KST) 새해 문안 ({n} = 새해까지 남은 일수, season.js 가 치환). 정적 HTML·메타는 그대로.
const XMAS_AFTER = {
  ko: '새해까지 {n}일 남았어요 · 연말 30초 게임 한 판',
  en: '{n} days to New Year — one 30-second game?',
  ja: '新年まで{n}日 · 年末の30秒ゲームを1回',
  'zh-hans': '距离新年还有{n}天 · 来玩一局年末30秒小游戏',
  es: 'Faltan {n} días para Año Nuevo · una partida de 30 segundos',
  'pt-br': 'Faltam {n} dias para o Ano Novo · uma partida de 30 segundos',
};
// 1214-21 개선 2: 홈 시즌 링크 앵커에 연말 무료 웹겜 키워드 (D-n 치환 대상 아님, 본문 문구만)
const XMAS_HOME_SUFFIX = {
  ko: ' · 연말 무료 웹겜',
  en: ' · free holiday browser games',
  ja: ' · 年末の無料ウェブゲーム',
  'zh-hans': ' · 年末免费网页游戏',
  es: ' · juegos web gratis de fin de año',
  'pt-br': ' · jogos web grátis de fim de ano',
};
// 1214-09 개선 2: christmas 랜딩 하단 링크 앵커만 키워드형 (다른 페이지 푸터는 그대로)
const XMAS_ANCHORS = {
  ko: { commute: '연말 5분 게임 (퇴근길)', webgame: '웹겜 모아보기 · 연말 무료 웹겜' },
  en: { commute: '5-minute year-end game', webgame: 'Free browser games for the holidays' },
  ja: { commute: '年末の5分ゲーム（通勤・通学）', webgame: 'ウェブゲーム一覧・年末の無料ゲーム' },
  'zh-hans': { commute: '年末5分钟小游戏（下班路上）', webgame: '网页游戏合集 · 年末免费网页游戏' },
  es: { commute: 'Juego de 5 minutos de fin de año', webgame: 'Juegos web gratis para las fiestas' },
  'pt-br': { commute: 'Jogo de 5 minutos de fim de ano', webgame: 'Jogos web grátis para as festas' },
};
function buildChristmas() {
  const suf = 'christmas/', out = [];
  for (const l of LANGS) {
    const X = CX[l], D = dict[l], self = url(l, suf), DC = X.dayCalc;
    const main = `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(X.h1)}</h1><p data-season-after="${esc(XMAS_AFTER[l])}">${esc(X.lead)}</p>
<div class="card" id="xmas-box" aria-live="polite" style="text-align:center"><p class="muted" id="xmas-today" style="margin:0"></p><div id="xmas-n" style="font-size:clamp(40px,14vw,72px);font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums">D-?</div><p id="xmas-sub" style="margin:0"></p></div>
<div class="row" style="margin-top:14px" data-from="${XMAS_FROM}" data-until="${XMAS_LINK_UNTIL}" hidden><button type="button" class="btn" data-xmas-share>${esc(X.share.btn)}</button><span class="muted" data-xmas-copied role="status" aria-live="polite"></span></div>
<div class="row" style="margin-top:8px"><a data-season-after="${esc(XMAS_AFTER[l])}" class="btn ghost" href="/${l}/play/gate-rush/?from=xmas" data-xmas-cta>${esc(X.cta)}</a></div><p class="muted">${esc(X.ctaNote)}</p></section>
<section><h2>${esc(X.h2a)}</h2><p>${esc(X.pa)}</p></section>
<p data-xmas-intent>${esc(X.intent)}${l === 'ko' ? ' <a href="/calc/dday/">' + esc(X.calcLink) + '</a>' : ''}</p>
<section id="daycalc"><h2>${esc(DC.h2)}</h2><p>${esc(DC.p)}</p>
<h3>${esc(DC.hp)}</h3><p class="muted">${esc(DC.long)}</p><ul>${DAYCALC_PLUS.map((n) => `<li id="d${n}"><a href="#d${n}">${esc(DC.plus.replace('{n}', n))}</a>: <b data-plus="${n}">${esc(fmtDate(addDays(kstToday(), n), DC, true))}</b></li>`).join('')}</ul><p><a href="#daycustom">${esc(DC.jump)}</a></p>
<form id=\"daycustom\" style=\"display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0\"><label for=\"dc-n\">${esc(DC.custom.label)}</label><input id=\"dc-n\" type=\"number\" inputmode=\"numeric\" min=\"1\" max=\"999\" value=\"45\" style=\"width:90px\"><button class=\"btn\" type=\"submit\">${esc(DC.custom.go)}</button></form><p id=\"dc-out\" role=\"status\" aria-live=\"polite\"></p>
<h3>${esc(DC.hb)}</h3><ul>${DAYCALC_BEFORE.map((n) => `<li>${esc(DC.before.replace('{n}', n))}: <b>${esc(fmtDate(addDays('2026-12-25', -n), DC, false))}</b></li>`).join('')}</ul></section>
<section id="near"><h2>${esc(X.near.h2)}</h2><p>${esc(X.near.p)}</p><ul>${nearDays(kstToday()).map((t) => `<li>${esc(X.near[t.k])}: <b>${t.n === 0 ? esc(X.near.day) : esc(fixOne(X.near.unit.replace('{n}', t.n)))}</b> (${esc(fmtDate(t.date, DC, true))})</li>`).join('')}</ul><p id="xmas-weeks">${esc(fmtWeeks(X.near, nearDays(kstToday()).find((t) => t.k === 'xmas').n))}</p><p><a href="#daycustom">${esc(X.near.jump)}</a></p></section>
<section><h2>FAQ</h2>${X.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<p class=\"row\"><a class=\"btn\" href=\"/${l}/play/gate-rush/?from=xmas\" data-xmas-cta2>${esc(D.lobby.cards.play.cta)}</a></p>
<p>${l === 'ko' ? '<a href="/calc/dday/">' + esc(X.calcLink) + '</a> · ' : ''}<a href="/${l}/">${esc(X.home)}</a></p>
<script type="module">import{xmasCountdown,kstToday,dayCalc,fmtDate,customDays,fixOne}from"/js/calc-core.js";const SH=${JSON.stringify({u:self,t:X.share.text,c:X.share.copied,ti:X.title}).replace(/</g, '\\\\u003c')};{const sb=document.querySelector("[data-xmas-share]");if(sb)sb.addEventListener("click",async()=>{const n=xmasCountdown(kstToday()).n,tx=fixOne(SH.t.replace("{n}",n));try{const gv=()=>{try{window.gev&&window.gev("share_click",{g:"calc",k:"dday",via:"xmas"})}catch(e){}};if(navigator.share){gv();await navigator.share({title:SH.ti,text:tx,url:SH.u});return}gv();await navigator.clipboard.writeText(tx+" "+SH.u);const m=document.querySelector("[data-xmas-copied]");if(m)m.textContent=SH.c}catch(e){}})}const NW=${JSON.stringify({weeks:X.near.weeks,weeksW:X.near.weeksW,weeksD:X.near.weeksD,weeksWD:X.near.weeksWD}).replace(/</g, '\\u003c')},DC=${JSON.stringify(DC).replace(/</g, '\\u003c')},T=${JSON.stringify(X.tpl).replace(/</g, '\\u003c')},f=(s,v)=>fixOne(s.replace(/\\{(\\w+)\\}/g,(_,k)=>v[k])),t=kstToday(),c=xmasCountdown(t),q=(i)=>document.getElementById(i);q("xmas-today").textContent=f(T.today,{d:t});q("xmas-n").textContent=c.n===0?T.day:f(T.n,{n:c.n});{const wk=q("xmas-weeks");if(wk)wk.textContent=f(NW['weeks'+(Math.floor(c.n/7)===1?'W':'')+(c.n%7===1?'D':'')],{w:Math.floor(c.n/7),d:c.n%7})}q("xmas-sub").textContent=c.n===0?T.dayMsg:(c.next?T.next+" ":"")+f(T.unit,{n:c.n});dayCalc(t).plus.forEach(p=>{const e=document.querySelector('[data-plus="'+p.n+'"]');if(e)e.textContent=fmtDate(p.date,DC,true)});const fm=q(\"daycustom\"),inp=q(\"dc-n\"),out=q(\"dc-out\");fm.addEventListener(\"submit\",(ev)=>{ev.preventDefault();const r=customDays(kstToday(),inp.value);if(!r){out.textContent=DC.custom.err;return}let w=\"\";try{w=new Intl.DateTimeFormat(document.documentElement.lang,{weekday:\"long\",timeZone:\"UTC\"}).format(new Date(r.date+\"T00:00:00Z\"))}catch(e){}out.textContent=f(DC.custom.result,{n:r.n,date:fmtDate(r.date,DC,true)+(w?\" (\"+w+\")\":\"\")})+(r.dday!=null?\" · \"+f(DC.custom.dd,{n:r.dday}):\"\")});</script>`;
    const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: X.title, description: X.desc, inLanguage: D.htmlLang, url: self }, { '@type': 'FAQPage', mainEntity: X.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    write(`${l}/${suf}index.html`, shell(l, 'christmas', suf, main, { fa: XMAS_ANCHORS[l], title: X.title, desc: X.desc, og: `/og/site-${l}.png`, jsonld }));
    out.push(`  <url><loc>${self}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, suf)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${url('en', suf)}"/></url>`);
  }
  return out;
}

// 1231-09: 신년 D-day·연 진행률 랜딩 (ko/en/ja만, hreflang 3개 상호 일치). 기존 페이지 불변.
function buildNewyear() {
  const suf = 'newyear/', out = [];
  const ALT = NY_LANGS.map((x) => `<link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, suf)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en', suf)}">`;
  for (const l of NY_LANGS) {
    const X = NY[l], D = dict[l], self = url(l, suf);
    const main = `<section class="hero"><span class="tag">${esc(D.common.free)}</span><h1>${esc(X.h1)}</h1><p>${esc(X.lead)}</p>
<div class="card" id="ny-box" aria-live="polite" style="text-align:center"><p class="muted" id="ny-today" style="margin:0"></p><div id="ny-n" style="font-size:clamp(32px,10vw,56px);font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums">…</div><p id="ny-pct" style="margin:0;font-size:1.25em;font-weight:700"></p><p id="ny-left" style="margin:0"></p></div>
<div class="row" style="margin-top:14px"><button type="button" class="btn" data-ny-share>${esc(X.share.btn)}</button><span class="muted" data-ny-copied role="status" aria-live="polite"></span></div>
<div class="row" style="margin-top:8px"><a class="btn ghost" href="/${l}/play/gate-rush/?from=ny" data-ny-cta>${esc(X.cta)}</a></div><p class="muted">${esc(X.ctaNote)}</p></section>
<section><p>${esc(X.intro)}</p></section>
<section><h2>FAQ</h2>${X.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}</section>
<p>${l === 'ko' ? '<a href="/calc/dday/">' + esc(X.calcLink) + '</a> · ' : ''}<a href="/${l}/">${esc(X.home)}</a></p>
<script type="module">import{yearProgress,kstToday,fmtDate}from"/js/calc-core.js";const SH=${JSON.stringify({u: self, t: X.share.text, c: X.share.copied, ti: X.title, T: X.tpl}).replace(/</g, '\\u003c')};const t=kstToday(),y=yearProgress(t),q=(i)=>document.getElementById(i),f=(s,v)=>s.replace(/\\{(\\w+)\\}/g,(_,k)=>v[k]);if(y){q("ny-today").textContent=f(SH.T.today,{d:t});q("ny-n").textContent=y.day===1?SH.T.first:f(SH.T.day,{n:y.day});q("ny-pct").textContent=f(SH.T.pct,{p:y.pct});q("ny-left").textContent=y.left===1?SH.T.leftOne:f(SH.T.left,{m:y.left})}const sb=document.querySelector("[data-ny-share]");if(sb)sb.addEventListener("click",async()=>{const y2=yearProgress(kstToday());if(!y2)return;const tx=f(SH.t,{p:y2.pct,m:y2.left});try{const gv=()=>{try{window.gev&&window.gev("share_click",{g:"calc",k:"dday",via:"newyear"})}catch(e){}};if(navigator.share){gv();await navigator.share({title:SH.ti,text:tx,url:SH.u});return}gv();await navigator.clipboard.writeText(tx+" "+SH.u);const m=document.querySelector("[data-ny-copied]");if(m)m.textContent=SH.c}catch(e){}})</script>`;
    const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: X.title, description: X.desc, inLanguage: D.htmlLang, url: self }, { '@type': 'FAQPage', mainEntity: X.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    let html = shell(l, 'newyear', suf, main, { title: X.title, desc: X.desc, og: `/og/site-${l}.png`, jsonld });
    html = html.replace(/<link rel="alternate"[^>]*>/g, '').replace(/<details class="lang">.*?<\/details>/s, '');
    html = html.replace('</head>', ALT + '</head>');
    write(`${l}/${suf}index.html`, html);
    out.push(`  <url><loc>${self}</loc>${ALT.replace(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g, '<xhtml:link rel="alternate" hreflang="$1" href="$2"/>')}</url>`);
  }
  return out;
}

export function build() {
  const errs = checkI18n();
  if (errs.length) { console.error('i18n check FAILED:\n' + errs.join('\n')); process.exit(1); }
  console.log(`i18n check ok: ${LANGS.length} langs, ${paths(dict.ko).length} key paths each, MBTI only in disclaimer`);
  for (const l of LANGS) if (existsSync(`${ROOT}public/${l}`)) rmSync(`${ROOT}public/${l}`, { recursive: true });
  let n = 0;
  for (const l of LANGS) {
    for (const [key, suf] of PAGES) {
      const m = meta(l, key);
      write(`${l}/${suf}index.html`, shell(l, key, suf, pageBody(l, key), { ...m, og: ogFor(l, key), jsonld: jsonld(l, key, m) }));
      n++;
    }
    const D = dict[l];
    for (const [key, suf] of SHELLS) {
      const title = key === 'i' ? D.seo.chem.title : key === 'c' || key === 'r' ? `${D.game.challengeTitle} | ${D.brand}` : D.brand;
      const KO_SHELL = { c: "친구가 보낸 같은 판 도전장이에요. 게이트를 골라 군단을 키우고 드론과 레이저를 피해 보스까지 달려요. 구역마다 빨라지는 30초 무료 웹게임, 설치 없이 바로 시작해요.", r: "친구의 게이트 러시 결과를 보고 내 점수로 받아쳐 보세요. 30초 한 판이면 충분하고, 자석 항구·잔상 배달·궤도 스위치 같은 무료 웹게임도 설치 없이 이어서 즐겨요.", i: "링크를 보내고 친구가 10문항에 답하면 둘의 케미 조합과 각자의 역할이 열려요. 연락처 입력이나 가입 없이 무료로, 별명만 정하면 시작하는 친구 궁합 놀이예요." };
      const desc = l === 'ko' ? KO_SHELL[key] : key === 'i' ? D.seo.chem.desc : key === 'c' ? D.seo.game.desc : D.seo.lobby.desc;
      const main = key === 'c' ? `<section class="gamecol" id="game"></section>` : key === 'i' ? `<section id="chem" class="card"><p>${esc(D.common.loading)}</p></section><p class="disc" data-disclaimer>${esc(D.quiz.disclaimer)}</p>` : `<section id="share" class="card"><p>${esc(D.common.loading)}</p></section>`;
      write(`${l}/${suf}index.html`, shell(l, key, suf, main, { title, desc, noindex: true, dyn: true, og: key === 'c' || key === 'r' ? `/og/challenge-${l}.png` : `/og/site-${l}.png` }));
    }
  }
  // root: language picker, English body, x-default
  const en = dict.en;
  const alt = LANGS.map((x) => `<link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, '')}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}/">`;
  writeFileSync(`${ROOT}public/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07080c">${VERIFY}<title>${esc(en.seo.root.title)}</title><meta name="description" content="${esc(en.seo.root.desc)}"><link rel="canonical" href="${SITE}/">${alt}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(en.seo.root.title)}"><meta property="og:description" content="${esc(en.seo.root.desc)}"><meta property="og:image" content="${SITE}/og/site-en.png"><meta property="og:url" content="${SITE}/"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Daily Arcade', url: SITE + '/' })}</script></head>
<body data-page="root" data-lang="en"><header class="top"><a class="logo" href="/"><i></i>Daily Arcade · 매일웹겜</a></header>
<div class="banner" id="suggest"></div>
<main class="wrap"><section class="hero"><p class="tag">Play Today = 오늘 30초 한 판</p><h1>${esc(en.lobby.h1)}</h1><p>${esc(en.seo.lobby.desc)}</p></section>
<nav class="langs" aria-label="Language">${LANGS.map((x) => `<a class="card" href="/${x}/" hreflang="${dict[x].htmlLang}" lang="${dict[x].htmlLang}">${esc(dict[x].langName)}<br><span class="muted">${esc(dict[x].brand)}</span></a>`).join('')}</nav>
<section class="card" style="margin-top:20px"><h2 style="margin-top:0">${esc(en.game.name)} · ${esc(en.quiz.title)} · ${esc(en.chem.title)}</h2><p>${esc(en.lobby.sub)}</p></section></main>
<footer><a href="/en/about/">About</a><a href="/en/privacy/">Privacy</a><span>playtoday.cloud</span></footer>
<script>(function(){var m={ko:'ko',en:'en',ja:'ja',zh:'zh-hans',es:'es',pt:'pt-br'},t=${JSON.stringify(Object.fromEntries(LANGS.map((x) => [x, dict[x].common.viewIn])))};var n=(navigator.language||'').toLowerCase(),k=m[n.slice(0,2)];if(n.indexOf('zh')===0&&/tw|hk|hant/.test(n))k=null;if(k&&k!=='en'){var b=document.getElementById('suggest');b.innerHTML='<a class="card btn ghost" style="display:flex;margin:8px 0" href="/'+k+'/">'+t[k]+' →</a>';b.className='banner show'}})()</script>
</body></html>`);
  const webgameUrl = buildWebgame();
  const webgameX = Object.keys(WEBGAME_X).map((l) => buildWebgameX(l));
  // sitemap + robots
  const urls = [`  <url><loc>${SITE}/</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, '')}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/></url>`];
  for (const l of LANGS) for (const [, suf] of PAGES) urls.push(`  <url><loc>${url(l, suf)}</loc>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, suf)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/></url>`);
  for (const l of MAGNET_LANGS) urls.push(`  <url><loc>${url(l, 'play/magnet-harbor/')}</loc>${MAGNET_LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, 'play/magnet-harbor/')}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${url('en', 'play/magnet-harbor/')}"/></url>`);
  for (const l of ECHO_LANGS) urls.push(`  <url><loc>${url(l, 'play/echo-courier/')}</loc>${ECHO_LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, 'play/echo-courier/')}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${url('en', 'play/echo-courier/')}"/></url>`);
  for (const l of ORBIT_LANGS) urls.push(`  <url><loc>${url(l, 'play/orbit-switch/')}</loc>${ORBIT_LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${dict[x].htmlLang}" href="${url(x, 'play/orbit-switch/')}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${url('en', 'play/orbit-switch/')}"/></url>`);
  urls.push(`  <url><loc>${webgameUrl}</loc>${WEBGAME_ALT.replace(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g, '<xhtml:link rel="alternate" hreflang="$1" href="$2"/>')}</url>`);
  for (const u of webgameX) urls.push(`  <url><loc>${u}</loc>${WEBGAME_ALT.replace(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g, '<xhtml:link rel="alternate" hreflang="$1" href="$2"/>')}</url>`);
  for (const l of ['ko', 'en']) urls.push(buildLanding30(l));
  for (const u of buildPuzzle()) urls.push(`  <url><loc>${u}</loc></url>`);
  for (const u of buildChristmas()) urls.push(u);
  for (const u of buildNewyear()) urls.push(u);
  for (const u of buildCalc()) urls.push(`  <url><loc>${u}</loc><lastmod>${CALC_LASTMOD}</lastmod></url>`);
  writeFileSync(`${ROOT}public/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
  writeFileSync(`${ROOT}public/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /*/r/\nDisallow: /*/i/\nDisallow: /*/c/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  buildMagnet();
  buildEcho();
  buildOrbit();
  injectFeedback();
  injectLandingFrom();
  console.log(`built ${n} index pages + ${LANGS.length * SHELLS.length} noindex shells + / ; sitemap ${urls.length} urls`);
  return { pages: n, sitemap: urls.length };
}

if (import.meta.url === `file://${process.argv[1]}`) build();
