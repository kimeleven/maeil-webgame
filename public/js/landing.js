// t_755c384e: 검색 랜딩 카드 계측. 쿠키·ID 없음. 페이지 로드 landing_view 1회, 카드 버튼 클릭 landing_cta_click 1회(sendBeacon).
// 봇·qa=1 제외는 gev.js 규칙을 그대로 쓴다. src 는 고정 allowlist 값만.
(function () {
  var SRC = ['seo-ja-home', 'seo-ja-chem', 'seo-ko-words', 'seo-en-break', 'seo-zh-break', 'seo-ja-break', 'seo-ko-home', 'seo-es-home', 'seo-en-home', 'seo-zh-home', 'seo-pt-home', 'seo-ja-webgame', 'seo-ko-webgame', 'seo-ko-break', 'seo-ko-30sec', 'seo-en-30sec'];
  if (!window.gev) return;
  // 1228-21: 홈 30초 모아보기 링크 클릭을 출처(home-30sec)로 구분 기록. URL 쿼리 추가 없음, 1회만.
  var hl = document.querySelector('[data-from-link]');
  if (hl) {
    try { if (/[?&]qa=1/.test(location.search)) localStorage.setItem('pt-qa', '1'); else if (/[?&]qa=0/.test(location.search)) localStorage.removeItem('pt-qa'); } catch (e) {}
    var hsent = false;
    hl.addEventListener('click', function () {
      if (hsent) return; hsent = true;
      window.gev('landing_cta_click', { g: 'landing', from: 'home-30sec' });
      window.gev.flush(true);
    });
  }
  var card = document.querySelector('[data-seo-card]');
  if (!card) return;
  var src = card.getAttribute('data-seo-card');
  if (SRC.indexOf(src) < 0) return;
  try { if (/[?&]qa=1/.test(location.search)) localStorage.setItem('pt-qa', '1'); else if (/[?&]qa=0/.test(location.search)) localStorage.removeItem('pt-qa'); } catch (e) {}
  window.gev('landing_view', { g: 'landing', from: src });
  var sent = false;
  var cta = card.querySelector('[data-seo-cta]');
  if (cta) cta.addEventListener('click', function () {
    if (sent) return; sent = true;
    window.gev('landing_cta_click', { g: 'landing', from: src });
    window.gev.flush(true);
  });
})();
