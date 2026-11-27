/* 기능 찾기 (g-log_sh와 같은 방식)
   위쪽 줄의 '기능 찾기' 버튼(또는 Ctrl+K, Mac에서는 ⌘K)으로 열어요.
   화면 이동, 내 화분 상세, 자주 쓰는 동작을 이름과 비슷한 말로 찾아 바로 실행해요.
   ↑↓로 고르고 Enter로 실행, Esc나 바깥을 누르면 닫혀요. 모양은 css/input.css의 .finder-* 규칙이 맡아요. */
(function () {
  'use strict';

  var GL = window.GL;
  var icon = GL.icon, esc = GL.esc;

  function go(path) { return function () { GL.go(path); }; }

  function features() {
    var list = [
      { group: '화면', icon: 'grid', label: '대시보드', hint: '확인할 화분, 물주기 일정, 수분 그래프', keys: '홈 처음 메인 물주기 일정 그래프 요약', run: go('/') },
      { group: '화면', icon: 'plant', label: '내 식물', hint: '화분 목록과 수집 상태', keys: '화분 식물 목록 센서 기기 장치 수집 상태 키운 기간', run: go('/pots') },
      { group: '화면', icon: 'bell', label: '알림함', hint: '건조, 과습, 오프라인 알림', keys: '경보 알림 건조 과습 오프라인 읽음 안 읽은 새 알림', run: go('/notifications') },
      { group: '화면', icon: 'note', label: '조언 기록', hint: '화분별로 받은 조언', keys: '조언 AI 기록 추천 관리', run: go('/advice') },
      { group: '화면', icon: 'people', label: '커뮤니티', hint: '질문, 기록 공유, 팁', keys: '게시판 글 질문 팁 공유', run: go('/community') },
      { group: '화면', icon: 'user', label: '계정', hint: '내 정보, 알림·카카오 설정', keys: '마이페이지 내 정보 프로필 설정 이름', run: go('/account') },
      { group: '기능', icon: 'plus', label: '화분 등록', hint: '새 센서를 Wi-Fi에 연결해요', keys: '식물 등록 추가 새 화분 센서 연결 코드 와이파이', run: function () { GL.pots.openAdd(); } },
      { group: '기능', icon: 'pencil', label: '커뮤니티 글쓰기', hint: '질문이나 기록을 올려요', keys: '글 작성 쓰기 질문 올리기 게시', run: function () { GL.community.openWrite({}); } },
      { group: '기능', icon: 'search', label: '커뮤니티 글 검색', hint: '제목, 내용, 식물 이름으로 찾아요', keys: '검색 찾기 글 게시물', run: function () { GL.goCommunitySearch(); } },
      { group: '기능', icon: 'megaphone', label: '공지사항', hint: '서비스 안내와 점검 일정', keys: '공지 안내 점검 소식 업데이트 새소식', run: function () { GL.popover.open('announce'); } },
      { group: '기능', icon: 'sparkle', label: '조언 받기', hint: '조언 기록에서 새 조언을 받아요', keys: 'AI 조언 요청 새 추천', run: go('/advice') },
      { group: '기능', icon: 'settings', label: '알림 설정', hint: '알림함의 알림 받기 설정', keys: '알림 설정 끄기 켜기 푸시', run: go('/notifications') },
      { group: '기능', icon: 'mail', label: '카카오 알림톡 설정', hint: '계정 화면의 메시지 설정', keys: '카톡 카카오 알림톡 메시지 동의', run: go('/account') },
      { group: '기능', icon: 'comment', label: '내가 쓴 글과 댓글', hint: '계정 화면의 커뮤니티 활동', keys: '내 글 내 댓글 공감 활동', run: go('/account') },
      { group: '기능', icon: 'logout', label: '로그아웃', hint: '', keys: '로그아웃 나가기', run: function () { GL.logout(); } },
      { group: '기능', icon: 'shield', label: '서비스 탈퇴', hint: '계정 화면 맨 아래에서 할 수 있어요', keys: '탈퇴 회원 삭제 계정 삭제', run: go('/account') }
    ];
    (GL.store.managedPots || []).forEach(function (p) {
      list.push({ group: '내 화분', icon: 'plant', label: p.name, hint: p.plantType + ' · ' + p.status + ' · 상세 화면', keys: p.plantType + ' ' + p.sensorId + ' 상세 수분 그래프 적정 범위', run: go('/pots/' + p.id) });
    });
    return list;
  }

  function norm(t) { return String(t || '').toLowerCase().replace(/\s+/g, ''); }

  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  GL.finderModKey = isMac ? '⌘' : 'Ctrl';

  /* 위쪽 줄에 놓는 버튼 (js/app.js의 topbarHtml이 씀) */
  GL.finderButtonHtml = function () {
    return (
      '<button type="button" data-action="finder-open" class="finder-btn" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-label="기능 찾기">' +
      icon('search', 17) + '<span class="finder-btn-label">기능 찾기</span>' +
      '<span class="finder-keys" aria-hidden="true"><kbd>' + GL.finderModKey + '</kbd><i>+</i><kbd>K</kbd></span></button>'
    );
  };

  var state = null; // 열려 있을 때만 { shown, active }

  function isOpen() { return !!state && !!document.getElementById('finderInput'); }

  function paint() {
    var input = document.getElementById('finderInput');
    var listEl = document.getElementById('finderList');
    if (!input || !listEl) return;
    var q = norm(input.value);
    state.shown = features().filter(function (f) { return !q || norm(f.label + f.keys + f.hint + f.group).indexOf(q) > -1; });
    if (state.active >= state.shown.length) state.active = 0;
    var lastGroup = '';
    listEl.innerHTML = state.shown.length ? state.shown.map(function (f, i) {
      var head = f.group !== lastGroup ? '<li class="finder-group" role="presentation">' + esc(f.group) + '</li>' : '';
      lastGroup = f.group;
      return head + '<li role="option" id="fo' + i + '" data-i="' + i + '" aria-selected="' + (i === state.active) + '">' +
        '<span class="finder-icon">' + icon(f.icon, 16) + '</span>' +
        '<span class="finder-text"><b>' + esc(f.label) + '</b>' + (f.hint ? '<small>' + esc(f.hint) + '</small>' : '') + '</span>' +
        '<span class="finder-arrow">' + icon('chevron', 14) + '</span></li>';
    }).join('') : '<li class="finder-empty" role="presentation">"' + esc(input.value) + '"에 맞는 기능이 없어요. 다른 말로 찾아 보세요.</li>';
    input.setAttribute('aria-activedescendant', state.shown.length ? 'fo' + state.active : '');
    var cur = listEl.querySelector('[aria-selected="true"]');
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }

  function mark() {
    var listEl = document.getElementById('finderList');
    var input = document.getElementById('finderInput');
    Array.prototype.forEach.call(listEl.querySelectorAll('[data-i]'), function (x) { x.setAttribute('aria-selected', +x.dataset.i === state.active); });
    input.setAttribute('aria-activedescendant', 'fo' + state.active);
  }

  function pick(i) {
    var f = state && state.shown[i];
    if (!f) return;
    GL.modal.close();
    f.run();
  }

  GL.openFinder = function () {
    GL.popover.close();
    state = { shown: [], active: 0 };
    GL.modal.open(
      '<div class="finder-backdrop" role="dialog" aria-modal="true" aria-labelledby="finderTitle" data-modal-backdrop>' +
      '<div class="finder-panel">' +
      '<h2 id="finderTitle" class="sr-only">기능 찾기</h2>' +
      '<div class="finder-field">' + icon('search', 18) +
      '<input type="search" id="finderInput" placeholder="무엇을 하고 싶으세요? 예: 화분 등록, 탈퇴" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list" aria-label="기능 찾기">' +
      '<button type="button" class="finder-close" data-action="modal-close" aria-label="닫기"><kbd>esc</kbd></button></div>' +
      '<ul class="finder-list" id="finderList" role="listbox" aria-label="찾은 기능"></ul>' +
      '</div></div>',
      function () { state = null; }
    );
    var input = document.getElementById('finderInput');
    var listEl = document.getElementById('finderList');
    input.addEventListener('input', function () { state.active = 0; paint(); });
    input.addEventListener('keydown', function (e) {
      if (e.isComposing) return; // 한글 조합 중 Enter는 글자 확정용이에요
      if (e.key === 'ArrowDown') { e.preventDefault(); state.active = Math.min(state.active + 1, state.shown.length - 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); state.active = Math.max(state.active - 1, 0); paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(state.active); }
    });
    listEl.addEventListener('click', function (e) {
      var li = e.target.closest('[data-i]');
      if (li) pick(+li.dataset.i);
    });
    listEl.addEventListener('mousemove', function (e) {
      var li = e.target.closest('[data-i]');
      if (li && +li.dataset.i !== state.active) { state.active = +li.dataset.i; mark(); }
    });
    paint();
    input.focus();
    // 내 화분 이름으로도 찾을 수 있게, 목록이 아직 없으면 받아서 다시 그려요
    GL.load(['managedPots'], function () { if (isOpen()) paint(); });
  };

  GL.on('finder-open', function () { GL.openFinder(); });

  // 조합키라서 입력칸에서 글을 쓰는 중에도 열어요. 한글 입력 상태에서는 e.key가 'ㅏ'가 되므로 e.code로 확인해요
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.code !== 'KeyK') return;
    var app = document.getElementById('app');
    if (!app || app.hidden) return; // 로그인 전에는 열지 않아요
    e.preventDefault();
    if (isOpen()) GL.modal.close();
    else if (!GL.modal.isOpen()) GL.openFinder();
  });
})();
