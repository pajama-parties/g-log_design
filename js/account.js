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
          'class="h-11 min-w-0 flex-1 rounded-xl border border-[#dbd7cc] px-4 text-sm outline-none focus:border-[#71847a] focus:ring-3 focus:ring-[#71847a]/10">' +
          '<button type="submit" class="h-11 rounded-xl bg-brand px-4 text-[13px] font-bold text-white">저장</button>' +
          '<button type="button" data-action="acc-cancel" class="h-11 rounded-xl bg-[#e9e7e1] px-4 text-[13px] font-bold text-[#536159]">취소</button></form>';
      } else {
        profileTop =
          '<h2 class="truncate text-[22px] font-bold tracking-[-0.04em] text-[#1d2924]">' + esc(u.name) + '</h2>' +
          '<p class="mt-0.5 text-sm text-[#5f6964]">' + esc(u.role) + ' · ' + esc(u.email) + '</p>';
      }

      var profile = ui.Card({
        body:
          '<div class="flex items-center gap-4">' + ui.Avatar({ name: u.name, size: 'xl' }) +
          '<div class="min-w-0 flex-1">' + profileTop + '</div>' +
          (s.editing ? '' : '<button data-action="acc-edit" class="h-10 shrink-0 rounded-full border border-[#dbd7cc] px-4 text-[13px] font-bold text-[#45534c]">이름 바꾸기</button>') + '</div>' +
          (s.saved ? '<p class="mt-4 flex items-center gap-2 rounded-xl bg-brand-tint px-4 py-3 text-[13px] font-bold text-brand-ink">' + icon('check', 15) + '이름을 바꿨어요.</p>' : '') +
          '<div class="mt-6 grid grid-cols-3 gap-3 border-t border-[#e4e1d9] pt-5">' +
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
      var activity = function (kind, ic, label, n) {
        return { icon: ic, tint: tint, label: label, labelCls: 'text-sm font-semibold text-[#334039]', value: n, valueCls: 'text-base font-bold text-[#1d2924]', action: 'acc-activity', data: { kind: kind }, chevron: true, pad: 'py-3' };
      };

      var info = ui.Card({
        body:
          '<h2 class="text-lg font-bold text-[#1d2924]">내 활동</h2>' +
          ui.List({ cls: 'mt-3', rows: [{ label: '연결일', value: esc(u.connectedAt || '-') }, { label: '등록한 식물', value: (u.potCount || 0) + '개' }] }) +
          '<div class="mt-5 flex items-center justify-between border-t border-[#e4e1d9] pt-5"><p class="text-sm font-bold text-[#59655f]">커뮤니티 활동</p>' +
          '<button data-action="acc-community" class="flex items-center gap-1 text-sm font-bold text-brand-ink">커뮤니티' + icon('chevron', 14) + '</button></div>' +
          ui.List({ cls: 'mt-2', rows: [activity('posts', 'pencil', '내가 쓴 글', myPosts), activity('comments', 'comment', '내 댓글', myComments), activity('liked', 'heart', '공감한 글', liked)] })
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

      var pill = function (action, label, color) { return '<button data-action="' + action + '" class="h-9 rounded-full bg-[#e9e7e1] px-4 text-sm font-bold ' + color + '">' + label + '</button>'; };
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
  /* ---------- 커뮤니티 활동 모달: 내가 쓴 글 · 내 댓글 · 공감한 글 ---------- */
  var ACTIVITY = {
    posts: { title: '내가 쓴 글', empty: '아직 쓴 글이 없어요.' },
    comments: { title: '내 댓글', empty: '아직 단 댓글이 없어요.' },
    liked: { title: '공감한 글', empty: '아직 공감한 글이 없어요.' }
  };

  function activityItems(kind) {
    var posts = GL.store.posts;
    if (kind === 'comments') {
      var out = [];
      posts.forEach(function (p) {
        (p.comments || []).forEach(function (c) { if (c.mine) out.push({ post: p, comment: c }); });
      });
      return out.sort(function (a, b) { return b.comment.at - a.comment.at; });
    }
    return posts.filter(function (p) { return kind === 'posts' ? p.mine : p.liked; }).map(function (p) { return { post: p }; });
  }

  function activityRow(kind, it) {
    var p = it.post;
    var meta = kind === 'comments'
      ? '<p class="mt-1 truncate text-[13px] text-[#6b7570]">' + esc(p.title) + ' · ' + esc(GL.timeAgo(it.comment.at)) + '</p>'
      : '<p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#6b7570]">' +
        (kind === 'liked' ? '<span>' + esc(p.author) + '</span>' : '') + '<span>' + esc(GL.timeAgo(p.at)) + '</span>' +
        '<span class="flex items-center gap-1">' + icon('heart', 13) + p.likes + '</span>' +
        '<span class="flex items-center gap-1">' + icon('comment', 13) + (p.comments || []).length + '</span></p>';
    var main = kind === 'comments'
      ? '<p class="text-[15px] font-semibold leading-6 text-[#2f3b35]">' + esc(it.comment.text) + '</p>'
      : '<div class="flex items-center gap-2">' + ui.Tag({ label: p.category, tone: p.category }) + '<p class="min-w-0 flex-1 truncate text-[15px] font-bold text-[#1d2924]">' + esc(p.title) + '</p></div>';
    return '<li><button data-action="acc-activity-open" data-id="' + esc(p.id) + '" class="flex w-full items-center gap-3 rounded-xl p-3.5 text-left hover:bg-[#eeede9]">' +
      '<div class="min-w-0 flex-1">' + main + meta + '</div><span class="shrink-0 text-[#b0b7b3]">' + icon('chevron', 15) + '</span></button></li>';
  }

  function activityModalHtml(kind) {
    var conf = ACTIVITY[kind];
    var items = activityItems(kind);
    return ui.ModalShell({
      labelledby: 'acc-activity-title',
      body:
        '<div class="flex max-h-[92vh] w-full max-w-[560px] flex-col rounded-[24px] bg-white p-6 shadow-[0_28px_80px_rgba(23,33,29,0.22)] sm:p-7">' +
        '<div class="flex items-start justify-between gap-4"><div><p class="text-[13px] font-semibold text-[#5f6964]">커뮤니티 활동</p>' +
        '<h2 id="acc-activity-title" class="mt-1 text-xl font-bold text-[#1d2924]">' + conf.title + ' <span class="text-brand">' + items.length + '</span></h2></div>' + ui.ModalClose() + '</div>' +
        (items.length
          ? '<ul class="advice-scroll activity-list mt-4 flex-1 divide-y divide-[#e4e1d9] overflow-y-auto">' + items.map(function (it) { return activityRow(kind, it); }).join('') + '</ul>'
          : '<p class="mt-6 rounded-xl bg-[#eeede9] px-4 py-8 text-center text-sm font-semibold text-[#5f6964]">' + conf.empty + '</p>') +
        '</div>'
    });
  }

  GL.on('acc-activity', function (el) { GL.modal.open(activityModalHtml(el.dataset.kind)); });
  GL.on('acc-activity-open', function (el) { GL.modal.close(); GL.go('/community/' + encodeURIComponent(el.dataset.id)); });
  GL.on('acc-soon', function () { GL.toast('이 기능은 아직 준비 중이에요.'); });
})();
