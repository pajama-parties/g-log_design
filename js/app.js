/* 앱 뼈대: 로그인, 사이드바, 위쪽 줄(공지사항·계정 팝오버), 아래쪽 메뉴(모바일), 해시 라우터
   (6차) 데스크톱은 왼쪽 사이드바, 모바일은 위쪽 줄 + 아래 메뉴를 써요.
   주소(#/...)가 바뀌면 GL.pages 안의 화면을 찾아 #view에 그려요.
     #/ 대시보드 · #/pots 화분 · #/pots/번호 화분 상세 · #/notifications 알림함 · #/advice 조언 기록 · #/community 커뮤니티 · #/community/글번호 글 상세 · #/account 계정

   화면(page) 하나는 이런 모양이에요.
     GL.pages.이름 = {
       need: ['pots', 'user'],           // 이 화면에 필요한 데이터 이름 (data.js). 받는 동안 render가 스켈레톤을 그려요
       enter: function (params) {},      // 화면에 들어올 때 한 번 (선택)
       render: function () { return '<html 문자열>'; }
     }
   화면 안에서 값이 바뀌면 GL.refresh()로 다시 그려요. */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;
  var $ = function (id) { return document.getElementById(id); };

  var ROUTES = [
    { re: /^\/$/, name: 'dashboard', nav: '대시보드' },
    { re: /^\/pots$/, name: 'pots', nav: '내 식물' },
    { re: /^\/pots\/([^/]+)$/, name: 'potDetail', nav: '내 식물', params: ['id'] },
    { re: /^\/notifications$/, name: 'notifications', nav: '알림함' },
    { re: /^\/advice$/, name: 'advice', nav: '조언 기록' },
    { re: /^\/community$/, name: 'community', nav: '커뮤니티' },
    { re: /^\/community\/([^/]+)$/, name: 'communityPost', nav: '커뮤니티', params: ['id'] },
    { re: /^\/account$/, name: 'account', nav: '계정' }
  ];
  /* 사이드바(데스크톱)와 아래 메뉴(모바일)가 같은 목록을 써요. 계정은 메뉴 대신 계정 버튼(패널)으로 열어요. */
  var MENU = [
    { label: '대시보드', icon: 'grid', path: '/' },
    { label: '내 식물', icon: 'plant', path: '/pots' },
    { label: '알림함', icon: 'bell', path: '/notifications' },
    { label: '조언 기록', icon: 'note', path: '/advice' },
    { label: '커뮤니티', icon: 'people', path: '/community' }
  ];

  GL.route = null;

  /* ---------- 로그인 상태 ---------- */
  function isLoggedIn() {
    try { return sessionStorage.getItem('glog.login') === '1'; } catch (e) { return false; }
  }
  function setLoggedIn(on) {
    try { if (on) sessionStorage.setItem('glog.login', '1'); else sessionStorage.removeItem('glog.login'); } catch (e) { /* 저장할 수 없어도 계속해요 */ }
  }

  GL.logout = function () {
    setLoggedIn(false);
    GL.popover.kind = null;
    if ($('popover-root')) $('popover-root').innerHTML = '';
    GL.modal.close();
    GL.resetData();
    location.hash = '';
    start();
  };

  function login() {
    setLoggedIn(true);
    GL.resetData();
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      start();
    } else {
      location.hash = '#/';
    }
  }
  GL.on('logout', function () { GL.logout(); });

  /* ---------- 사이드바 / 위쪽 줄 / 아래쪽 메뉴(모바일) ---------- */
  function unreadCount() {
    return GL.isLoaded(['notices']) ? GL.store.notices.filter(function (n) { return n.unread; }).length : 0;
  }

  function userChip(compact) {
    var user = GL.store.user;
    if (!user) return ui.Skeleton('h-10 w-10 rounded-full') + (compact ? '' : '<span class="flex-1">' + ui.Skeleton('h-3.5 w-16') + ui.Skeleton('mt-1.5 h-3 w-12') + '</span>');
    return ui.Avatar({ name: user.name, size: 'lg' }) +
      (compact ? '' : '<span class="min-w-0 flex-1 text-left"><span class="block truncate text-[15px] font-bold text-[#1d2924]">' + esc(user.name) + '</span><span class="block truncate text-[13px] text-[#5f6964]">' + esc(user.role) + '</span></span>');
  }

  /* ---------- 사이드바 접기/펴기 (데스크톱) ----------
     접으면 264px → 80px로 줄고 아이콘만 보여요. 고른 상태는 이 브라우저에 기억해 둬요.
     너비와 본문 여백은 css/input.css의 #app[data-sidebar="collapsed"] 규칙이 맡아요. */
  var SIDEBAR_KEY = 'glog.sidebar';
  GL.sidebar = {
    collapsed: (function () { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'; } catch (e) { return false; } })(),
    apply: function () { if ($('app')) $('app').setAttribute('data-sidebar', this.collapsed ? 'collapsed' : 'open'); },
    toggle: function () {
      this.collapsed = !this.collapsed;
      try { localStorage.setItem(SIDEBAR_KEY, this.collapsed ? 'collapsed' : 'open'); } catch (e) { /* 저장할 수 없어도 계속해요 */ }
      this.apply();
      GL.renderChrome();
      var btn = document.querySelector('[data-action="sidebar-toggle"]');
      if (btn) btn.focus(); // 다시 그려도 키보드 위치를 잃지 않게
    }
  };
  GL.on('sidebar-toggle', function () { GL.sidebar.toggle(); });

  function sidebarToggleBtn(collapsed) {
    var label = collapsed ? '사이드바 펴기' : '사이드바 접기';
    return '<button type="button" data-action="sidebar-toggle" aria-controls="sidebar" aria-expanded="' + !collapsed + '" aria-label="' + label + '" title="' + label + '" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#7a847f] transition hover:bg-[#eeede9] hover:text-[#1d2924]">' + icon('panel', 20) + '</button>';
  }

  function sidebarHtml() {
    var active = GL.route ? GL.route.nav : '';
    var badges = { '알림함': unreadCount() };
    if (GL.sidebar.collapsed) {
      return (
        '<div class="flex flex-col items-center gap-2">' +
        '<a href="#/" class="flex h-14 items-center" aria-label="g-log 대시보드">' + ui.Logo({ mark: true, size: 'md' }) + '</a>' + sidebarToggleBtn(true) + '</div>' +
        '<div class="mt-4 border-t border-[#e4e1d9] pt-4">' + ui.NavMenu({ items: MENU, active: active, variant: 'side', collapsed: true, badges: badges }) + '</div>' +
        '<div class="mt-auto flex flex-col items-center gap-1 border-t border-[#e4e1d9] pt-4">' +
        '<button data-action="account-open" aria-label="계정" title="계정" class="flex h-12 w-12 items-center justify-center rounded-xl transition ' + (active === '계정' ? 'bg-brand-tint' : 'hover:bg-[#eeede9]') + '">' + userChip(true) + '</button>' +
        '<button data-action="logout" aria-label="로그아웃" title="로그아웃" class="flex h-10 w-10 items-center justify-center rounded-xl text-[#5f6964] hover:bg-[#eeede9]">' + icon('logout', 18) + '</button></div>'
      );
    }
    return (
      '<div class="flex h-14 items-center justify-between gap-2"><a href="#/" class="flex items-center px-2" aria-label="g-log 대시보드">' + ui.Logo({ size: 'md' }) + '</a>' + sidebarToggleBtn(false) + '</div>' +
      '<p class="mt-6 px-3.5 text-xs font-bold tracking-wide text-[#7a847f]">메뉴</p>' +
      '<div class="mt-2">' + ui.NavMenu({ items: MENU, active: active, variant: 'side', badges: badges }) + '</div>' +
      '<div class="mt-auto border-t border-[#e4e1d9] pt-4">' +
      '<button data-action="account-open" class="flex w-full items-center gap-3 rounded-xl p-2 transition ' + (active === '계정' ? 'bg-brand-tint' : 'hover:bg-[#eeede9]') + '">' +
      userChip(false) + '<span class="text-[#7a847f]">' + icon('settings', 18) + '</span></button>' +
      '<button data-action="logout" class="mt-1 flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-[#5f6964] hover:bg-[#eeede9]">' + icon('logout', 18) + '로그아웃</button></div>'
    );
  }

  function topbarHtml() {
    var annNew = GL.isLoaded(['announcements']) ? GL.unreadAnnouncements() : 0;
    var annOpen = GL.popover.kind === 'announce';
    var btn = 'relative flex h-11 w-11 items-center justify-center rounded-full transition ';
    return (
      '<header class="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[#e4e1d9] bg-[#f6f6f6]/90 px-4 backdrop-blur sm:px-7 lg:h-[72px] lg:px-10">' +
      '<a href="#/" class="lg:hidden" aria-label="g-log 대시보드">' + ui.Logo({ size: 'sm' }) + '</a>' +
      '<p class="hidden text-sm font-semibold text-[#5f6964] lg:block">' + esc(GL.route ? GL.route.nav : '') + '</p>' +
      '<div class="ml-auto flex items-center gap-2">' +
      GL.finderButtonHtml() +
      '<button data-action="announce-pop" data-pop-trigger aria-haspopup="dialog" aria-expanded="' + annOpen + '" aria-label="공지사항' + (annNew ? ' (새 공지 ' + annNew + '개)' : '') + '" title="공지사항" class="' + btn + (annOpen ? 'bg-brand text-white' : 'bg-[#e9e7e1] text-[#46524c] hover:bg-[#e4e1d9]') + '">' + icon('megaphone', 19) +
      (annNew ? '<span class="ann-dot" aria-hidden="true"></span>' : '') + '</button>' +
      '<button data-action="account-open" aria-label="계정" class="flex lg:hidden">' + userChip(true) + '</button>' +
      '</div></header>'
    );
  }

  function mobileNavHtml() {
    return ui.NavMenu({ items: MENU, active: GL.route ? GL.route.nav : '', variant: 'bottom', badges: { '알림함': unreadCount() } });
  }

  /* ---------- 팝오버: 공지사항(위쪽 확성기 버튼) ----------
     내 화분 알림은 팝오버로 띄우지 않고 알림함(#/notifications)에서만 봐요.
     모달이 아니라서 뒤 화면을 가리거나 막지 않아요. 바깥을 누르거나 Esc를 누르면 닫혀요. */
  GL.popover = {
    kind: null,
    open: function (kind) {
      this.kind = kind;
      if (kind === 'announce') GL.onAnnouncementsOpen();
      GL.renderChrome();
    },
    toggle: function (kind) { if (this.kind === kind) this.close(); else this.open(kind); },
    close: function () { if (!this.kind) return; this.kind = null; GL.renderChrome(); }
  };
  function popoverHtml() {
    var k = GL.popover.kind;
    if (k === 'announce') return '<div class="fixed right-3 top-[68px] z-50 sm:right-7 lg:right-10 lg:top-[76px]">' + GL.announcementPopoverHtml() + '</div>';
    return '';
  }
  GL.on('announce-pop', function () { GL.popover.toggle('announce'); });
  GL.on('account-open', function () { GL.popover.close(); GL.go('/account'); }); // 계정 버튼은 바로 계정 관리 화면으로 가요
  document.addEventListener('click', function (e) {
    if (!GL.popover.kind) return;
    var root = $('popover-root');
    // 팝오버 안을 눌렀거나(다시 그려져서 화면에서 빠진 버튼 포함), 여는 버튼을 눌렀으면 그대로 둬요
    if (!document.contains(e.target) || (root && root.contains(e.target)) || (e.target.closest && e.target.closest('[data-pop-trigger]'))) return;
    GL.popover.close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') GL.popover.close(); });

  GL.renderChrome = function () {
    if (!$('topbar')) return;
    $('sidebar').innerHTML = sidebarHtml();
    $('topbar').innerHTML = topbarHtml();
    $('mobilenav').innerHTML = mobileNavHtml();
    $('popover-root').innerHTML = popoverHtml();
  };

  /* ---------- 화면 높이 맞추기 ----------
     data-fit-height="아래 여백(px)" 이 붙은 요소는 큰 화면(1024px 이상)에서 창 아래 끝까지만 차지해요.
     페이지는 그대로 두고 그 요소 안에서만 스크롤되게 할 때 써요 (예: 내 식물 화분 목록). */
  GL.fitHeights = function () {
    var els = document.querySelectorAll('[data-fit-height]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (window.innerWidth < 1024) { el.style.height = ''; continue; }
      var top = el.getBoundingClientRect().top + window.scrollY;
      var gap = Number(el.getAttribute('data-fit-height')) || 0;
      el.style.height = Math.max(320, window.innerHeight - top - gap) + 'px';
    }
  };
  window.addEventListener('resize', function () { GL.fitHeights(); });

  function paint(page) {
    $('view').innerHTML = page.render();
    GL.fitHeights();
  }

  /* ---------- 화면 그리기 ---------- */
  GL.refresh = function () {
    if (!GL.route) return;
    paint(GL.pages[GL.route.name]);
  };

  GL.go = function (path) {
    var target = '#' + path;
    if (location.hash === target) route();
    else location.hash = target;
  };

  GL.openPotByName = function (name) {
    var pot = GL.store.managedPots.find(function (p) { return p.name === name; });
    if (pot) GL.go('/pots/' + pot.id);
    else GL.toast('해당 화분을 찾을 수 없어요.');
  };

  function parse() {
    var path = location.hash.replace(/^#/, '') || '/';
    for (var i = 0; i < ROUTES.length; i++) {
      var m = path.match(ROUTES[i].re);
      if (m) {
        var params = {};
        (ROUTES[i].params || []).forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]); });
        return { name: ROUTES[i].name, nav: ROUTES[i].nav, params: params };
      }
    }
    return null;
  }

  function route() {
    var r = parse();
    if (!r) { location.hash = '#/'; return; }
    GL.modal.close();
    GL.popover.kind = null;
    GL.route = r;
    var page = GL.pages[r.name];
    if (page.enter) page.enter(r.params);
    window.scrollTo(0, 0);
    GL.renderChrome();
    paint(page);
    GL.load(page.need || [], function () {
      if (GL.route === r) GL.refresh(); // 데이터가 도착하면 스켈레톤을 실제 내용으로 바꿔요
    });
  }

  function start() {
    if (!isLoggedIn()) {
      GL.route = null;
      $('app').hidden = true;
      $('login').hidden = false;
      GL.loginScreen.mount($('login'), login); // 새 로그인 화면(랜딩 포함): js/login.js
      return;
    }
    GL.loginScreen.unmount();
    $('login').hidden = true;
    GL.sidebar.apply();
    $('app').hidden = false;
    // 메뉴에 쓰는 내 정보, 알림함 배지(안 읽은 알림 수), 공지사항 새 표시는 화면과 상관없이 미리 받아 둬요
    GL.load(['user', 'notices', 'announcements'], GL.renderChrome);
    route();
  }

  window.addEventListener('hashchange', function () { if (isLoggedIn()) route(); });
  start();
})();
