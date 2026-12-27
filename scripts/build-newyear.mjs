// 1228-seo (t_c08bc826): 새해·설날 D-day 랜딩 /ko/newyear/ , /en/new-year-countdown/ 콘텐츠.
// christmas D-day 구조(정적 D-n + calc-core 클라이언트 갱신)를 재사용. 빌더는 build-i18n.mjs의 buildNewYear().
export const NY_PATH = { ko: 'newyear/', en: 'new-year-countdown/' };
export const NY_SEOLLAL = '2027-02-06'; // 2027 설날(음력 1월 1일) — 다음 연도는 해마다 갱신
export const NY = {
  ko: {
    title: '새해까지 D-며칠? 설날 D-day도 한 번에 | 매일웹겜',
    desc: '오늘 기준 새해(1월 1일)까지, 그리고 설날(2027년 2월 6일)까지 D-며칠 남았는지 바로 보여 줘요. 기다리는 동안 30초 게임 한 판 해 보세요.',
    h1: '새해·설날 디데이',
    lead: '한국 시간 기준 오늘부터 남은 날이에요.',
    ny: { label: '새해(1월 1일)까지', day: 'D-day', after: '새해가 밝았어요', unit: '{n}일 남았어요' },
    sl: { label: '설날(2월 6일)까지', day: 'D-day', after: '올해 설날은 지났어요', unit: '{n}일 남았어요' },
    today: '오늘은 {d}',
    ctaNote: '디데이를 기다리는 동안 가입 없이 30초면 끝나는 무료 게임이에요.',
    h2: '새해·설날 D-day, 이렇게 세요',
    p: '새해는 매년 1월 1일, 설날은 음력 1월 1일이라 해마다 양력 날짜가 달라요. 2027년 설날은 2월 6일(토)이고, 오늘 날짜는 한국 시간(KST) 달력 기준으로 세요. 크리스마스까지 남은 날은 아래 링크에서 볼 수 있어요.',
    faq: [['설날은 2027년에 언제인가요?', '2027년 설날은 2월 6일 토요일이에요. 연휴는 보통 설날 전날부터 다음 날까지 3일이에요.'], ['새해까지 D-며칠은 어떻게 세나요?', '한국 시간(KST) 오늘 날짜에서 1월 1일까지 달력 날짜 차이를 세요. 오늘이 1월 1일이면 D-day로 보여요.']],
    more: [['/ko/christmas/', '크리스마스 디데이'], ['/calc/dday/', 'D-day 계산기'], ['/ko/webgame/', '웹겜 모아보기']],
    home: '매일웹겜 홈으로',
    link: '새해·설날 디데이',
  },
  en: {
    title: 'New Year Countdown: How Many Days Left? | Daily Arcade',
    desc: 'See how many days are left until New Year (Jan 1) and Lunar New Year (Feb 6, 2027), by Korea time. Play a free 30-second game while you wait.',
    h1: 'New Year & Lunar New Year countdown',
    lead: 'Days left from today, by Korea Standard Time.',
    ny: { label: 'Until New Year (Jan 1)', day: 'D-day', after: 'Happy New Year', unit: '{n} days left' },
    sl: { label: 'Until Lunar New Year (Feb 6)', day: 'D-day', after: "This year's Lunar New Year has passed", unit: '{n} days left' },
    today: 'Today is {d}',
    ctaNote: 'While you wait: a free 30-second game, no sign-up.',
    h2: 'How the countdown works',
    p: 'New Year is January 1 every year. Lunar New Year follows the lunar calendar, so its date moves; in 2027 it falls on Saturday, February 6. Days are counted on the Korea (KST) calendar. Counting down to Christmas instead? See the link below.',
    faq: [['When is Lunar New Year in 2027?', 'February 6, 2027 (Saturday).'], ['How are the days counted?', 'We count calendar days from today in Korea time to January 1. On January 1 it shows D-day.']],
    more: [['/en/christmas/', 'Christmas countdown'], ['/en/webgame/', 'All web games']],
    home: 'Back to Daily Arcade',
    link: 'New Year countdown',
  },
};
