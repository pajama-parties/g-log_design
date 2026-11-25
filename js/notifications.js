/* 알림함 화면 (#/notifications) */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;
  var pages = (GL.pages = GL.pages || {});

  var FILTERS = ['전체', '안 읽음', '경보', '센서', '조언'];
  var GROUPS = ['오늘', '어제', '이번 주'];
  var SETTING_ROWS = [
    { key: 'dry', label: '건조 경보', sub: '건조 기준 아래로 내려가면 알려요' },
    { key: 'wet', label: '과습 경보', sub: '과습 기준을 넘으면 알려요' },
    { key: 'offline', label: '센서 연결 끊김', sub: '2시간 넘게 값이 없으면 알려요' },
    { key: 'advice', label: '새 조언', sub: '조언이 만들어질 때 알려요' }
  ];

  var state = { filter: '전체', settingsOpen: true }; // 알림 설정 값은 GL.settings (data.js)에 있어요

  function matches(n, f) {
    if (f === '안 읽음') return n.unread;
    if (f === '경보') return n.tone === '건조' || n.tone === '과습';
    if (f === '센서') return n.tone === '오프라인';
    if (f === '조언') return n.tone === '조언';
    return true;
  }

  /* 알림 버튼 두 개: '읽음 처리'(테두리) 와 '화분 보기'(초록) — 알림함과 위쪽 알림 창이 같은 버튼을 써요 */
  function noticeActions(n, small) {
    var h = small ? 'h-8 px-3 text-[13px]' : 'h-9 px-4 text-sm';
    return (
      (n.unread ? '<button data-action="notice-read" data-id="' + n.id + '" class="flex items-center gap-1 rounded-lg border border-[#d8ded9] bg-white font-bold text-[#46524c] hover:bg-[#f4f6f3] ' + h + '">' + icon('check', 14) + '읽음</button>' : '') +
      '<button data-action="notice-open" data-id="' + n.id + '" class="flex items-center gap-1 rounded-lg bg-brand font-bold text-white hover:bg-brand-hover ' + h + '">화분 보기' + icon('chevron', 13) + '</button>'
    );
  }
  GL.noticeActions = noticeActions;

  function notice(n) {
    return (
      '<article class="flex gap-4 p-5">' + ui.ToneBadge(n.tone) +
      '<div class="min-w-0 flex-1">' +
      '<div class="flex items-start gap-2"><div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">' + ui.ToneChip(n.tone) + '<span class="text-sm font-semibold text-[#4b5751]">' + esc(n.pot) + '</span>' +
      (n.unread ? '<span class="flex items-center gap-1 text-[13px] font-bold text-[#bc493f]"><span class="h-2 w-2 rounded-full bg-[#bc493f]"></span>안 읽음</span>' : '') + '</div>' +
      '<span class="shrink-0 pt-0.5 text-[13px] text-[#6b7570]">' + esc(n.time) + '</span>' +
      '<button data-action="notice-remove" data-id="' + n.id + '" aria-label="알림 삭제" class="-mr-2 -mt-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8a928e] hover:bg-[#f0f2ef]">' + icon('close', 15) + '</button></div>' +
      '<h3 class="mt-2 text-base tracking-[-0.02em] text-[#1d2924] ' + (n.unread ? 'font-bold' : 'font-semibold') + '">' + esc(n.title) + '</h3>' +
      '<p class="mt-1 text-[15px] leading-6 text-[#4f5b55]">' + esc(n.body) + '</p>' +
      '<div class="mt-4 flex justify-end gap-2">' + noticeActions(n) + '</div>' +
      '</div></article>'
    );
  }

  /* ---------- 위쪽 알림 버튼을 누르면 뜨는 작은 창 (모달이 아니라 화면을 가리지 않아요) ---------- */
  GL.noticePopoverHtml = function () {
    var loaded = GL.isLoaded(['notices']);
    var unread = GL.store.notices.filter(function (n) { return n.unread; });
    var body;
    if (!loaded) {
      body = '<div class="space-y-3 p-4">' + [1, 2, 3].map(function () { return ui.Skeleton('h-16 w-full rounded-xl'); }).join('') + '</div>';
    } else if (!unread.length) {
      body = '<div class="px-5 py-10 text-center"><span class="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-tint text-brand-ink">' + icon('check', 20) + '</span>' +
        '<p class="mt-3 text-[15px] font-bold text-[#334039]">읽지 않은 알림이 없어요</p><p class="mt-1 text-[13px] text-[#6b7570]">새 소식이 오면 여기에 먼저 보여 드릴게요.</p></div>';
    } else {
      body = '<ul class="max-h-[min(60vh,440px)] divide-y divide-[#eef0ed] overflow-y-auto">' + unread.map(function (n) {
        return (
          '<li class="flex gap-3 px-4 py-3.5">' + ui.ToneBadge(n.tone) +
          '<div class="min-w-0 flex-1"><div class="flex items-center gap-2"><span class="truncate text-[13px] font-bold text-[#4b5751]">' + esc(n.pot) + '</span><span class="ml-auto shrink-0 text-xs text-[#6b7570]">' + esc(n.time) + '</span></div>' +
          '<p class="mt-0.5 text-[15px] font-bold leading-6 text-[#1d2924]">' + esc(n.title) + '</p>' +
          '<div class="mt-2 flex justify-end gap-2">' + noticeActions(n, true) + '</div></div></li>'
        );
      }).join('') + '</ul>';
    }
    return (
      '<div id="notice-pop" role="dialog" aria-label="읽지 않은 알림" class="pop-in w-[min(400px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-[#e3e7e2] bg-white shadow-[0_18px_50px_rgba(23,33,29,0.18)]">' +
      '<div class="flex items-center justify-between border-b border-[#eef0ed] px-4 py-3"><p class="text-base font-bold text-[#1d2924]">읽지 않은 알림 <span class="text-brand">' + (loaded ? unread.length : '') + '</span></p>' +
      (unread.length ? '<button data-action="notice-all-read" class="text-[13px] font-bold text-brand-ink hover:underline">모두 읽음</button>' : '') + '</div>' +
      body +
      '<a href="#/notifications" class="flex h-12 items-center justify-center gap-1 border-t border-[#eef0ed] text-sm font-bold text-[#3f4b45] hover:bg-[#fafbf9]">알림함 전체 보기' + icon('chevron', 14) + '</a></div>'
    );
  };

  /* 오늘·어제·이번 주 묶음: 회색 틀 하나 안에 흰 카드 하나, 알림은 줄로 나눠요 */
  function groupBox(label, inner) {
    return (
      '<div class="rounded-2xl bg-[#f2f4f1] p-3">' + label +
      '<div class="divide-y divide-[#eef0ed] overflow-hidden rounded-xl bg-white">' + inner + '</div></div>'
    );
  }

  function skeletonList() {
    var row = '<div class="flex w-full gap-4 p-5">' + ui.Skeleton('h-11 w-11 shrink-0 rounded-xl') +
      '<div class="flex-1">' + ui.Skeleton('h-4 w-48') + ui.Skeleton('mt-3 h-3 w-full max-w-[420px]') + ui.Skeleton('mt-2 h-3 w-2/3') + '</div></div>';
    return '<div class="space-y-4">' + groupBox('<div class="px-1 pb-3">' + ui.Skeleton('h-4 w-10') + '</div>', row + row) + groupBox('<div class="px-1 pb-3">' + ui.Skeleton('h-4 w-10') + '</div>', row + row) + '</div>';
  }

  /* 알림 설정: 제목을 누르면 접고 펼 수 있어요 (접으면 제목만 보여요) */
  function settingsCard() {
    return ui.CollapsibleCard({
      title: '알림 설정', open: state.settingsOpen, action: 'notice-settings-toggle',
      body:
        ui.List({
          divide: false, cls: 'mt-5 space-y-4',
          rows: SETTING_ROWS.map(function (r) {
            return {
              label: r.label, sub: r.sub, labelCls: 'text-sm font-bold text-[#334039]', pad: '', gap: 'gap-4',
              right: ui.Toggle({ label: r.label, checked: GL.settings[r.key], action: 'notice-setting', key: r.key })
            };
          })
        }) +
        '<div class="mt-5 rounded-xl bg-[#f4f7f4] px-4 py-3 text-[13px] leading-5 text-[#6d7a73]">방해 금지 시간(밤 10시–오전 7시)에는 알림이 쌓이고, 아침에 한 번에 보여드려요.</div>' +
        '<button data-action="account-open" class="mt-4 text-[13px] font-bold text-brand-ink hover:underline">계정에서 알림 받는 방법 바꾸기</button>'
    });
  }

  /* 지난 7일 요약: 종류별 막대 + 화분별 횟수 */
  var WEEK_TONES = [['건조', 'dry', '#e07a4f'], ['과습', 'wet', '#4a7fc1'], ['오프라인', 'offline', '#6a5a9c']];
  var POT_TINTS = ['bg-brand-tint text-brand-ink', 'bg-[#f1e9dc] text-[#8a672e]', 'bg-[#f6e4de] text-[#a0553f]', 'bg-[#e3ebf5] text-[#446b93]'];

  function weeklyCard(loading) {
    var rows = GL.store.weekly;
    var total = function (r) { return r.dry + r.wet + r.offline; };
    var sum = function (k) { return rows.reduce(function (a, r) { return a + (r[k] || 0); }, 0); };
    var all = sum('dry') + sum('wet') + sum('offline');
    var body;
    if (loading) {
      body = [1, 2, 3].map(function () { return ui.Skeleton('mt-5 h-3 w-full'); }).join('') + [1, 2, 3, 4].map(function () { return ui.Skeleton('mt-5 h-10 w-full rounded-xl'); }).join('');
    } else if (!rows.length) {
      body = '<p class="mt-5 text-sm text-[#5f6964]">지난 7일 동안 받은 경보가 없어요.</p>';
    } else {
      body =
        '<ul class="mt-5 space-y-4">' + WEEK_TONES.map(function (t) {
          return ui.BarRow({ label: t[0], value: sum(t[1]), max: all, valueLabel: sum(t[1]) + '건', color: t[2] });
        }).join('') + '</ul>' +
        ui.List({
          cls: 'mt-5 border-t border-[#eceeeb]',
          rows: rows.map(function (r, i) {
            return { icon: 'plant', tint: POT_TINTS[i % POT_TINTS.length], label: esc(r.pot), labelCls: 'truncate text-sm text-[#334039]', value: total(r) + '건', valueCls: 'text-sm font-bold text-[#1d2924]', pad: 'py-3' };
          })
        });
    }
    return ui.Card({ body: '<h2 class="text-lg font-bold text-[#1d2924]">지난 7일 요약</h2>' + body });
  }

  pages.notifications = {
    need: ['notices', 'managedPots', 'weekly'],

    enter: function () { state.filter = '전체'; },

    render: function () {
      var loading = !GL.isLoaded(this.need);
      var list = GL.store.notices;
      var unread = list.filter(function (n) { return n.unread; }).length;
      var visible = list.filter(function (n) { return matches(n, state.filter); });
      var counts = {};
      FILTERS.forEach(function (f) { counts[f] = list.filter(function (n) { return matches(n, f); }).length; });

      var body;
      if (loading) body = skeletonList();
      else if (!visible.length) {
        body = ui.Empty({ icon: 'bell', title: state.filter === '전체' ? '새 알림이 없어요.' : '해당하는 알림이 없어요.', sub: '화분 상태가 바뀌면 여기에 알려드릴게요.' });
      } else {
        body = '<div class="space-y-4">' + GROUPS.map(function (g) {
          var items = visible.filter(function (n) { return n.group === g; });
          if (!items.length) return '';
          return groupBox('<p class="flex items-center gap-1.5 px-1 pb-3 text-sm font-bold text-[#3f4b45]">' + g + '<span class="text-[13px] font-semibold text-[#6b7570]">' + items.length + '</span></p>', items.map(notice).join(''));
        }).join('') + '</div>';
      }

      return ui.Page({
        header: ui.PageHeader({
          eyebrow: '알림', title: '알림함',
          actionHtml: ui.PrimaryButton({ action: 'notice-all-read', label: '모두 읽음으로 표시', iconHtml: icon('check', 17), disabled: loading || unread === 0 })
        }),
        body:
          '<div class="mt-6">' + ui.FilterChips({ items: FILTERS, value: state.filter, action: 'notice-filter', counts: loading ? {} : counts }) + '</div>' +
          '<div class="mt-4 grid items-start gap-4 lg:grid-cols-12"><section class="lg:col-span-8">' +
          ui.SectionHead({ title: loading ? '알림' : unread > 0 ? '안 읽은 알림 ' + unread + '개' : '모두 확인했어요', count: visible.length, loading: loading }) + body +
          '</section><aside class="space-y-4 lg:sticky lg:top-6 lg:col-span-4 lg:self-start">' + settingsCard() + weeklyCard(loading) + '</aside></div>'
      });
    }
  };

  function byId(id) { return GL.store.notices.find(function (n) { return String(n.id) === String(id); }); }

  GL.on('notice-filter', function (el) { state.filter = el.dataset.value; GL.refresh(); });
  GL.on('notice-read', function (el) { var n = byId(el.dataset.id); if (n) n.unread = false; GL.refresh(); GL.renderChrome(); GL.toast('읽음으로 표시했어요.'); });
  GL.on('notice-all-read', function () { GL.store.notices.forEach(function (n) { n.unread = false; }); GL.refresh(); GL.renderChrome(); });
  GL.on('notice-remove', function (el) {
    GL.store.notices = GL.store.notices.filter(function (n) { return String(n.id) !== String(el.dataset.id); });
    GL.refresh(); GL.renderChrome();
  });
  GL.on('notice-open', function (el) {
    var n = byId(el.dataset.id);
    if (!n) return;
    n.unread = false;
    GL.popover.close();
    GL.renderChrome();
    GL.openPotByName(n.pot);
  });
  GL.on('notice-settings-toggle', function () { state.settingsOpen = !state.settingsOpen; GL.refresh(); });
  GL.on('notice-setting', function (el) { GL.settings[el.dataset.key] = !GL.settings[el.dataset.key]; GL.refresh(); GL.renderChrome(); });
})();
