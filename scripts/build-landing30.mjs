// 1227-09 (t_8203d1df): 롱테일 랜딩 /ko/play/30-second-game/ , /en/play/30-second-games/ 콘텐츠.
// 빌더는 build-i18n.mjs의 buildLanding30(). 기존 페이지는 건드리지 않는다.
export const L30_PATH = { ko: 'play/30-second-game/', en: 'play/30-second-games/' };
export const L30 = {
  ko: {
    title: '30초 게임 — 가입 없이 바로 한 판 | 매일웹겜',
    desc: '설치·가입 없이 30초면 한 판 끝! 폰·PC 브라우저에서 바로 즐기는 무료 웹 게임 4종, 지금 최고 점수에 도전하세요.',
    h1: '30초 게임, 지금 바로 한 판',
    from: 'seo-ko-30sec',
    cta: '지금 한 판',
    games: [
      ['gate-rush', '게이트 러시', '한 판 약 30초. 좌우 게이트를 골라 군단을 키우고 레이저를 피해 보스를 넘어요.'],
      ['orbit-switch', '궤도 스위치', '한 판 약 90초. 탭할 때마다 궤도가 바뀌어 장애물을 피해요.'],
      ['magnet-harbor', '마그넷 하버', '한 판 약 90초. 자석 크레인으로 흔들리는 화물을 배에 쌓아요.'],
      ['echo-courier', '잔상 배달', '한 판 약 90초. 잔상으로 남은 경로를 기억해 같은 길로 배달해요.'],
    ],
    h2a: '5분 게임으로 쓰는 법',
    tips: ['출근길 지하철에서 게이트 러시 한 판으로 머리를 깨워요.', '점심 먹고 남은 5분에 90초짜리 한 판을 두세 번 해요.', '수업·회의 사이 쉬는 시간에 가볍게 기록을 넘겨 봐요.'],
    intro: '30초 게임은 앱을 내려받지 않고 브라우저에서 바로 하는 짧은 웹 게임이에요. 한 판이 짧아서 시간이 조금만 남아도 부담 없이 시작할 수 있고, 마음에 들면 바로 한 판 더 하면 돼요. 아래 네 게임 중 가장 짧은 게이트 러시는 한 판이 약 30초이고, 나머지 셋은 약 90초예요. 스마트폰과 PC에서 같은 주소로 열려요.',
    faqH: '자주 묻는 질문',
    faq: [['설치가 필요한가요?', '아니요. 앱 설치도 가입도 없이 브라우저에서 바로 시작해요.'], ['점수는 저장되나요?', '기록은 내 기기에 남아요. 친구에게 도전 링크를 보낼 때만 별명(선택)이 쓰이고, 공유는 언제나 선택이에요.'], ['몇 분 걸려요?', '게이트 러시는 한 판 약 30초, 다른 세 게임은 약 90초예요. 5분이면 여러 판 즐길 수 있어요.']],
    more: [['/ko/webgame/', '웹겜 모아보기'], ['/ko/play/quick-break/', '5분 쉬는 시간 게임'], ['/ko/me/play-character/', '나의 놀이 캐릭터 테스트'], ['/ko/friends/chemistry/', '친구 케미 보기']],
    home: '매일웹겜 홈으로',
    card: { btn: '게이트 러시 한 판 시작 (30초)', line: '게이트를 골라 군단을 키우고 공격을 피하세요 · 화면을 좌우로 밀어 조작 · 한 판 30초', note: '무료 · 설치·가입 없음' },
  },
  en: {
    title: 'Free 30-Second Browser Games – Play Now, No Sign-up',
    desc: 'Play 30 seconds online — 4 free arcade games in your browser. One tap to start, no download, no sign-up. Beat your best score.',
    h1: '30-second games you can play right now',
    from: 'seo-en-30sec',
    cta: 'Play now',
    games: [
      ['gate-rush', 'Gate Rush', 'About 30 seconds a round. Pick gates to grow your squad, dodge lasers and beat the boss.'],
      ['orbit-switch', 'Orbit Switch', 'About 90 seconds. Tap to switch orbits and dodge obstacles.'],
      ['magnet-harbor', 'Magnet Harbor', 'About 90 seconds. Stack swinging cargo with a magnet crane and ship it out.'],
      ['echo-courier', 'Echo Courier', 'About 90 seconds. Remember your echo trail and deliver along the same route.'],
    ],
    h2a: 'Got a few minutes to spare?',
    tips: ['Waiting for a train or a coffee: one round of Gate Rush fits in the gap.', 'Between meetings or classes: play a quick 90-second round or two.', 'On a break at home: try to beat your own best score, then stop whenever you like.'],
    intro: 'These are short browser games you can start the moment the page loads. Gate Rush is the shortest, about 30 seconds a round, and the other three take about 90 seconds. There is nothing to download and no account to create, and the same link works on a phone or a computer. If you only have a minute or two, you can still finish a round and see your score. Sharing a challenge link with a friend is always optional, and every game can be played to the end without it.',
    faqH: 'FAQ',
    faq: [['Do I need to install anything?', 'No. Open the page and tap play. There is no app, download or sign-up.'], ['Is it free?', 'Yes. All four games are free, with no purchases or subscription.'], ['How long is a round?', 'Gate Rush is about 30 seconds; the other three are about 90 seconds each.']],
    more: [['/en/webgame/', 'All web games'], ['/en/play/quick-break/', 'Quick break games'], ['/en/me/play-character/', 'Play character quiz'], ['/en/friends/chemistry/', 'Friend chemistry']],
    brand: 'Daily Arcade, at playtoday.cloud — play today, one quick round at a time.',
    home: 'Back to Daily Arcade',
    card: { btn: 'Play Gate Rush · one 30-second round', line: 'Pick gates to grow your squad and dodge attacks · swipe left and right · 30 seconds a round', note: 'Free · no install · no sign-up' },
  },
};
