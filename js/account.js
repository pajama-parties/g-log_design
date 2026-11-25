/* 계정 화면 (#/account) */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;
  var pages = (GL.pages = GL.pages || {});

  var state = null;

  function freshState() {
    return {
      editing: false, draft: '', saved: false,
      deleteOpen: false, confirmText: ''
    };
  }

  function skeleton() {
    var box = function (h) { return ui.Card({ body: ui.Skeleton('h-5 w-32') + ui.Skeleton('mt-5 w-full ' + h) }); };
    return (
      ui.Page({
        header: ui.PageHeader({ eyebrow: '내 정보', title: '계정' }),
        body: '<div class="mt-6 grid items-start gap-4 lg:grid-cols-12"><div class="grid gap-4 lg:col-span-7">' + box('h-28') + box('h-40') + '</div><div class="grid gap-4 lg:col-span-5">' + box('h-24') + box('h-24') + '</div></div>'
      })
    );
  }

  pages.account = {
    need: ['user', 'posts'],

    enter: function () { state = freshState(); },

    render: function () {
      if (!GL.isLoaded(this.need)) return skeleton();
      var u = GL.store.user;
      var s = state;

      var profileTop;
      if (s.editing) {
        profileTop =
          '<form class="flex gap-2" data-submit="acc-save-name"><input value="' + esc(s.draft) + '" data-input="acc-draft" autofocus maxlength="12" aria-label="이름" ' +
          'class="h-11 min-w-0 flex-1 rounded-xl border border-[#dfe4df] px-4 text-sm outline-none focus:border-[#71847a] focus:ring-3 focus:ring-[#71847a]/10">' +
          '<button type="submit" class="h-11 rounded-xl bg-brand px-4 text-[13px] font-bold text-white">저장</button>' +
          '<button type="button" data-action="acc-cancel" class="h-11 rounded-xl bg-[#f0f2ef] px-4 text-[13px] font-bold text-[#536159]">취소</button></form>';
      } else {
        profileTop =
          '<h2 class="truncate text-[22px] font-bold tracking-[-0.04em] text-[#1d2924]">' + esc(u.name) + '</h2>' +
          '<p class="mt-0.5 text-sm text-[#5f6964]">' + esc(u.role) + ' · ' + esc(u.email) + '</p>';
      }

      var profile = ui.Card({
        body:
          '<div class="flex items-center gap-4">' + ui.Avatar({ name: u.name, size: 'xl' }) +
          '<div class="min-w-0 flex-1">' + profileTop + '</div>' +
          (s.editing ? '' : '<button data-action="acc-edit" class="h-10 shrink-0 rounded-full border border-[#dfe4df] px-4 text-[13px] font-bold text-[#45534c]">이름 바꾸기</button>') + '</div>' +
          (s.saved ? '<p class="mt-4 flex items-center gap-2 rounded-xl bg-brand-tint px-4 py-3 text-[13px] font-bold text-brand-ink">' + icon('check', 15) + '이름을 바꿨어요.</p>' : '') +
          '<div class="mt-6 grid grid-cols-3 gap-3 border-t border-[#edf0ec] pt-5">' +
          [['내 화분', u.potCount + '개'], ['연결된 센서', u.sensorOnline + ' / ' + u.sensorTotal], ['기록한 기간', u.recordedDays + '일']].map(function (r) {
            return ui.Stat({ label: r[0], value: r[1] });
          }).join('') + '</div>'
      });

      /* 내 커뮤니티 활동 (글 데이터에서 세어요) */
      var posts = GL.store.posts;
      var myPosts = posts.filter(function (p) { return p.mine; }).length;
      var myComments = posts.reduce(function (n, p) { return n + (p.comments || []).filter(function (c) { return c.mine; }).length; }, 0);
      var liked = posts.filter(function (p) { return p.liked; }).length;

      var tint = 'bg-brand-tint text-brand-ink';
      var activity = function (ic, label, n) {
        return { icon: ic, tint: tint, label: label, labelCls: 'text-sm font-semibold text-[#334039]', value: n, valueCls: 'text-base font-bold text-[#1d2924]', action: 'acc-community', chevron: true, pad: 'py-3' };
      };

      var info = ui.Card({
        body:
          '<h2 class="text-lg font-bold text-[#1d2924]">내 활동</h2>' +
          ui.List({ cls: 'mt-3', rows: [{ label: '연결일', value: esc(u.connectedAt || '-') }, { label: '등록한 식물', value: (u.potCount || 0) + '개' }] }) +
          '<div class="mt-5 flex items-center justify-between border-t border-[#eceeeb] pt-5"><p class="text-sm font-bold text-[#59655f]">커뮤니티 활동</p>' +
          '<button data-action="acc-community" class="flex items-center gap-1 text-sm font-bold text-brand-ink">커뮤니티' + icon('chevron', 14) + '</button></div>' +
          ui.List({ cls: 'mt-2', rows: [activity('pencil', '내가 쓴 글', myPosts), activity('comment', '내 댓글', myComments), activity('heart', '공감한 글', liked)] })
      });

      var kakaoLabel = 'text-sm font-semibold text-[#334039]';
      var kakao = ui.Card({
        body:
          '<h2 class="text-lg font-bold text-[#1d2924]">카카오 연결 상태</h2>' +
          ui.List({
            cls: 'mt-3',
            rows: [
              { icon: 'shield', tint: tint, label: '카카오 로그인', labelCls: kakaoLabel, value: '연결됨' },
              { icon: 'share', tint: tint, label: '카카오톡 메시지 전송 동의', labelCls: kakaoLabel, value: GL.settings.kakaoConsent ? '동의함' : '동의 안 함',
                right: ui.Toggle({ label: '카카오톡 메시지 전송 동의', checked: GL.settings.kakaoConsent, action: 'acc-setting', key: 'kakaoConsent' }) },
              { icon: 'bell', tint: tint, label: '카카오 알림톡 자동 발송', labelCls: kakaoLabel, value: '준비 안 됨' }
            ]
          })
      });

      var deleteBlock = !s.deleteOpen
        ? '<button data-action="acc-delete-open" class="text-[13px] font-bold text-[#a84832]">계정 삭제</button>'
        : '<div class="rounded-xl bg-[#fff6f3] p-4"><p class="flex items-center gap-2 text-sm font-bold text-[#a84832]">' + icon('warning', 16) + '계정을 삭제할까요?</p>' +
          '<p class="mt-2 text-[13px] leading-5 text-[#8a5a4d]">화분, 측정 기록, 조언 기록이 모두 삭제되고 되돌릴 수 없어요. 계속하려면 아래에 “삭제”를 입력해 주세요.</p>' +
          '<input value="' + esc(s.confirmText) + '" data-input="acc-confirm" aria-label="삭제 확인 입력" placeholder="삭제" class="mt-3 h-11 w-full rounded-xl border border-[#ecd2ca] bg-white px-4 text-sm outline-none focus:border-[#c9806d]">' +
          '<div class="mt-3 flex gap-2"><button data-action="acc-delete-cancel" class="h-10 flex-1 rounded-xl bg-white text-[13px] font-bold text-[#536159]">취소</button>' +
          '<button id="acc-delete-btn" data-action="acc-delete" ' + (s.confirmText !== '삭제' ? 'disabled' : '') + ' class="h-10 flex-1 rounded-xl bg-[#a84832] text-[13px] font-bold text-white disabled:opacity-40">서비스 탈퇴</button></div></div>';

      var pill = function (action, label, color) { return '<button data-action="' + action + '" class="h-9 rounded-full bg-[#eef0ed] px-4 text-sm font-bold ' + color + '">' + label + '</button>'; };
      var manage = ui.Card({
        body:
          '<h2 class="text-lg font-bold text-[#1d2924]">로그아웃과 연결 해제</h2>' +
          ui.List({
            cls: 'mt-3',
            rows: [
              { label: '로그아웃', pad: 'py-3', right: pill('acc-logout', '로그아웃', 'text-brand-ink') },
              { label: '카카오 연결 해제', pad: 'py-3', right: pill('acc-soon', '연결 해제', 'text-brand-ink') },
              { label: '서비스 탈퇴', pad: 'py-3', right: s.deleteOpen ? '' : pill('acc-delete-open', '탈퇴하기', 'text-[#c0392b]') }
            ]
          }) +
          (s.deleteOpen ? '<div class="mt-2">' + deleteBlock + '</div>' : '')
      });

      return (
        ui.Page({
          header: ui.PageHeader({ eyebrow: '내 정보', title: '계정' }),
          body: '<div class="mt-6 grid items-start gap-4 lg:grid-cols-12"><div class="grid gap-4 lg:col-span-7">' + profile + info + '</div>' +
            '<div class="grid gap-4 lg:col-span-5">' + kakao + manage + '</div></div>'
        })
      );
    }
  };

  /* ---------- 계정 패널: 사이드바(모바일은 위쪽)의 계정 버튼을 누르면 화면 이동 없이 떠요 ---------- */
  var PANEL_SETTINGS = [
    { key: 'dry', label: '건조 경보' },
    { key: 'wet', label: '과습 경보' },
    { key: 'offline', label: '센서 연결 끊김' },
    { key: 'advice', label: '새 조언' },
    { key: 'kakaoConsent', label: '카카오톡 메시지 받기' }
  ];
  GL.accountPanelHtml = function () {
    var u = GL.store.user;
    var head = u
      ? '<div class="flex items-center gap-3">' + ui.Avatar({ name: u.name, size: 'lg' }) +
        '<div class="min-w-0 flex-1"><p class="truncate text-base font-bold text-[#1d2924]">' + esc(u.name) + '</p><p class="truncate text-[13px] text-[#5f6964]">' + esc(u.email) + '</p></div>' +
        '<span class="shrink-0 rounded-full bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-ink">' + esc(u.role) + '</span></div>' +
        '<div class="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#f6f8f5] p-3 text-center">' +
        [['내 화분', u.potCount + '개'], ['연결 센서', u.sensorOnline + '/' + u.sensorTotal], ['기록 기간', u.recordedDays + '일']].map(function (r) {
          return '<div><p class="text-xs text-[#5f6964]">' + r[0] + '</p><p class="mt-0.5 text-[15px] font-bold text-[#1d2924]">' + r[1] + '</p></div>';
        }).join('') + '</div>'
      : '<div class="flex items-center gap-3">' + ui.Skeleton('h-10 w-10 rounded-full') + '<div class="flex-1">' + ui.Skeleton('h-4 w-24') + ui.Skeleton('mt-2 h-3 w-36') + '</div></div>' + ui.Skeleton('mt-4 h-16 w-full rounded-xl');
    return (
      '<div id="account-pop" role="dialog" aria-label="계정 설정" class="pop-in w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-[#e3e7e2] bg-white shadow-[0_18px_50px_rgba(23,33,29,0.18)]">' +
      '<div class="p-4">' + head + '</div>' +
      '<div class="border-t border-[#eef0ed] px-4 py-3"><p class="text-[13px] font-bold text-[#5f6964]">알림 받기</p><ul class="mt-1">' +
      PANEL_SETTINGS.map(function (r) {
        return '<li class="flex items-center justify-between gap-3 py-2"><span class="text-[15px] text-[#334039]">' + r.label + '</span>' + ui.Toggle({ label: r.label, checked: GL.settings[r.key], action: 'acc-setting', key: r.key }) + '</li>';
      }).join('') + '</ul></div>' +
      '<div class="grid grid-cols-2 gap-2 border-t border-[#eef0ed] p-3">' +
      '<a href="#/account" class="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#f0f2ef] text-sm font-bold text-[#334039] hover:bg-[#e8ebe7]">' + icon('settings', 16) + '계정 관리</a>' +
      '<button data-action="logout" class="flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-[#a84832] hover:bg-[#fff6f3]">' + icon('logout', 16) + '로그아웃</button></div></div>'
    );
  };

  GL.on('acc-edit', function () { state.draft = GL.store.user.name; state.editing = true; GL.refresh(); });
  GL.on('acc-cancel', function () { state.editing = false; GL.refresh(); });
  GL.onInput('acc-draft', function (el) { state.draft = el.value; });
  GL.onSubmit('acc-save-name', function () {
    var name = state.draft.trim();
    if (!name) return;
    GL.store.user.name = name;
    state.editing = false;
    state.saved = true;
    GL.refresh();
    GL.renderChrome(); // 위쪽 메뉴의 이름도 바꿔요
    setTimeout(function () {
      if (state && GL.route && GL.route.name === 'account') { state.saved = false; GL.refresh(); }
    }, 2000);
  });
  /* 알림·카카오 설정 스위치 (계정 화면과 계정 패널이 같이 써요) */
  GL.on('acc-setting', function (el) {
    var k = el.dataset.key;
    GL.settings[k] = !GL.settings[k];
    if (GL.route && (GL.route.name === 'account' || GL.route.name === 'notifications')) GL.refresh();
    GL.renderChrome();
  });
  GL.on('acc-delete-open', function () { state.deleteOpen = true; GL.refresh(); });
  GL.on('acc-delete-cancel', function () { state.deleteOpen = false; state.confirmText = ''; GL.refresh(); });
  GL.onInput('acc-confirm', function (el) {
    state.confirmText = el.value;
    var btn = document.getElementById('acc-delete-btn'); // 입력 중인 칸이 사라지지 않게 버튼만 바꿔요
    if (btn) btn.disabled = el.value !== '삭제';
  });
  GL.on('acc-delete', function () { GL.logout(); });
  GL.on('acc-logout', function () { GL.logout(); });
  GL.on('acc-community', function () { GL.go('/community'); });
  GL.on('acc-soon', function () { GL.toast('이 기능은 아직 준비 중이에요.'); });
})();
