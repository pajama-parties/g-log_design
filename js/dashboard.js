/* 대시보드 화면 (#/) — 1920×1080에서 스크롤 없이 한 화면에 들어와요 (g-log_5th 배치 참고)
   1줄: 가장 먼저 확인할 화분 + 화분 빠른 선택(가로 스크롤) | 상태 요약 타일 | 수분 변화 그래프
   2줄: 물주기 일정(여러 화분을 한 번에, 다음 예상 날짜) | 오늘 챙길 일
   칸 배치는 css/input.css 의 .dash-row1 / .dash-row2 / .dash-tiles / .dash-rail 이 맡아요. */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc, chart = GL.chart;
  var pages = (GL.pages = GL.pages || {});

  var state = { selectedId: null, period: '24시간', done: {} }; // done: 체크한 할 일 { 키: true }
  var BOX = 'rounded-2xl bg-[#f2f4f1] p-4 2xl:p-5'; // 대시보드 카드 바깥 틀 (모든 칸이 같은 여백)
  var SOLO = 'rounded-2xl border border-[#e5e8e4] bg-white p-5 2xl:p-6'; // 내용이 하나뿐인 칸은 회색 틀 없이 흰 카드 한 겹

  function priorityPot(pots) {
    return (
      pots.find(function (p) { return p.status === '건조'; }) ||
      pots.find(function (p) { return p.status === '과습'; }) ||
      pots.find(function (p) { return p.status === '오프라인'; }) ||
      pots[0]
    );
  }

  /* 카드 제목 줄: 왼쪽 제목·설명, 오른쪽 버튼 (대시보드 모든 칸이 같은 모양) */
  function cardHead(title, sub, right) {
    return (
      '<div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><h3 class="text-lg font-bold text-[#1d2924] 2xl:text-xl">' + title + '</h3>' +
      (sub ? '<p class="mt-0.5 text-sm text-[#5f6964]">' + sub + '</p>' : '') + '</div>' + (right || '') + '</div>'
    );
  }

  /* ---------- 1줄 가운데: 상태 요약 타일 ---------- */
  function summaryTiles(pots, loading) {
    if (loading) {
      return '<section class="dash-tiles rounded-2xl bg-[#f2f4f1] p-3">' + [1, 2, 3, 4, 5].map(function () {
        return '<div class="rounded-xl bg-white p-4">' + ui.Skeleton('h-4 w-14') + ui.Skeleton('mt-4 h-7 w-12') + '</div>';
      }).join('') + '</section>';
    }
    var count = function (s) { return pots.filter(function (p) { return p.status === s; }).length; };
    var online = pots.filter(function (p) { return p.status !== '오프라인'; }).length;
    return (
      '<section aria-label="화분 상태 요약" class="dash-tiles rounded-2xl bg-[#f2f4f1] p-3">' +
      ui.StatTile({ label: '건조', value: count('건조') + '개', status: '건조', action: 'dash-tile' }) +
      ui.StatTile({ label: '과습', value: count('과습') + '개', status: '과습', action: 'dash-tile' }) +
      ui.StatTile({ label: '적정', value: count('적정') + '개', status: '적정', action: 'dash-tile' }) +
      ui.StatTile({ label: '오프라인', value: count('오프라인') + '개', status: '오프라인', action: 'dash-tile' }) +
      ui.StatTile({ label: '센서 연결', value: online + ' / ' + pots.length, status: '연결', action: 'dash-tile', filter: '전체' }) +
      '</section>'
    );
  }

  /* ---------- 1줄 왼쪽: 확인할 화분 + 빠른 선택 ---------- */
  function focusCard(pots, selected, loading) {
    if (loading) {
      return '<section class="' + BOX + '"><div class="rounded-xl bg-white p-4">' + ui.Skeleton('h-4 w-32') + ui.Skeleton('mt-3 h-6 w-44') + ui.Skeleton('mt-5 h-12 w-28') + '</div>' +
        '<div class="dash-rail mt-6">' + [1, 2, 3, 4].map(function () { return ui.Skeleton('h-[110px] w-full rounded-xl'); }).join('') + '</div></section>';
    }
    var offline = selected.status === '오프라인';
    return (
      '<section class="flex min-w-0 flex-col ' + BOX + '">' +
      '<div class="rounded-xl bg-white p-4 2xl:p-5">' +
      '<div class="flex items-start justify-between gap-3"><div class="min-w-0"><p class="text-sm font-semibold text-[#5f6964]">' + (selected === priorityPot(pots) ? '가장 먼저 확인할 화분' : '선택한 화분') + '</p>' +
      '<div class="mt-1.5 flex flex-wrap items-center gap-2"><h3 class="truncate text-xl font-bold text-[#1e2924] 2xl:text-2xl">' + esc(selected.name) + '</h3>' + ui.StatusChip(selected.status) + '</div></div>' +
      '<button data-action="dash-open" data-id="' + selected.id + '" class="flex shrink-0 items-center gap-1 rounded-lg bg-brand px-3 py-2 text-sm font-bold text-white hover:bg-brand-hover">상세' + icon('chevron', 14) + '</button></div>' +
      '<div class="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1"><strong class="text-[44px] leading-none tracking-[-0.05em] ' + (offline ? 'text-[#9aa19d]' : 'text-[#17211d]') + '">' + selected.value + '<span class="ml-0.5 text-xl">%</span></strong>' +
      '<span class="pb-1.5 text-sm text-[#5f6964]">적정 ' + selected.range[0] + '–' + selected.range[1] + '% · ' + esc(offline ? '마지막 측정 ' + selected.received : selected.received) + '</span></div></div>' +
      '<div class="mt-3 flex items-center justify-between"><p class="text-sm font-bold text-[#3f4b45]">화분 빠른 선택</p><p class="text-[13px] text-[#6b7570]">' + pots.length + '개 · 좌우로 밀어 보기</p></div>' +
      '<div class="dash-rail sensor-rail-scroll mt-2 flex-1">' + pots.map(function (p) { return ui.PotSelectCard({ pot: p, active: selected.id === p.id }); }).join('') + '</div>' +
      '</section>'
    );
  }

  /* ---------- 1줄 오른쪽: 수분 변화 ---------- */
  function trendCard(selected, loading) {
    return (
      '<section class="min-w-0 ' + SOLO + '">' +
      (loading
        ? ui.Skeleton('h-5 w-36') + ui.Skeleton('mt-3 h-4 w-52') + ui.Skeleton('dash-chart mt-6 w-full rounded-xl')
        : cardHead('수분 변화 · ' + esc(selected.name),
            (selected.status === '오프라인' ? '마지막 측정 ' : '현재 ') + selected.value + '% · ' + esc(selected.received),
            ui.Tabs({ items: ['24시간', '7일'], value: state.period, action: 'dash-period', variant: 'gray' })) +
          chart.trend(selected, state.period, { heightCls: 'dash-chart', legend: false })) +
      '</section>'
    );
  }

  /* ---------- 2줄 왼쪽: 물주기 일정 (모든 화분을 다음 예상일 순으로) ---------- */
  function scheduleCard(pots, loading) {
    var body;
    if (loading) {
      body = '<div class="mt-4 space-y-2">' + [1, 2, 3, 4].map(function () { return ui.Skeleton('h-12 w-full rounded-lg'); }).join('') + '</div>';
    } else {
      var rows = pots.map(function (p) { return { pot: p, w: GL.watering(p) }; })
        .sort(function (a, b) { return (a.w ? a.w.daysLeft : 999) - (b.w ? b.w.daysLeft : 999); });
      var ddayCls = function (w, pot) {
        if (!w) return 'bg-[#eef0ed] text-[#5f6964]';
        if (pot.status === '오프라인') return 'bg-offline-tint text-offline';
        if (w.daysLeft <= 0) return 'bg-[#fff0eb] text-[#a84832]';
        if (w.daysLeft <= 2) return 'bg-[#fdf1dc] text-[#7d5b22]';
        return 'bg-brand-tint text-brand-ink';
      };
      body =
        '<div class="mt-4 overflow-x-auto"><table class="w-full min-w-[540px] text-left">' +
        '<thead><tr class="border-b border-[#e5e8e4] text-[13px] text-[#6b7570]"><th class="py-2 pl-1 font-semibold">화분</th><th class="py-2 font-semibold">마지막 물주기</th><th class="py-2 font-semibold">평균 간격</th><th class="py-2 font-semibold">다음 예상 물주기</th><th class="py-2 pr-1 text-right font-semibold">남은 날</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var p = r.pot, w = r.w;
          return (
            '<tr data-action="dash-select" data-id="' + p.id + '" class="cursor-pointer border-b border-[#eef0ed] last:border-0 hover:bg-[#fafbf9]">' +
            '<td class="py-2.5 pl-1"><span class="flex items-center gap-2"><span class="text-[15px] font-bold text-[#26322d]">' + esc(p.short || p.name) + '</span>' + ui.StatusChip(p.status) + '</span></td>' +
            '<td class="py-2.5 text-sm text-[#3f4b45]">' + (w ? w.last : '-') + '</td>' +
            '<td class="py-2.5 text-sm text-[#3f4b45]">' + (w ? w.interval : '-') + '</td>' +
            '<td class="py-2.5 text-[15px] font-bold text-[#1d2924]">' + (w ? w.next : '기록 없음') + '</td>' +
            '<td class="py-2.5 pr-1 text-right"><span class="inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-bold ' + ddayCls(w, p) + '">' + (w ? (p.status === '오프라인' ? '센서 확인' : w.dday) : '-') + '</span></td></tr>'
          );
        }).join('') + '</tbody></table></div>' +
        '<p class="mt-3 text-[13px] text-[#6b7570]">다음 예상일은 마지막 물주기에 평균 간격을 더해 계산해요. 수분 변화에 따라 달라질 수 있어요.</p>';
    }
    return (
      '<section class="min-w-0 ' + SOLO + '">' +
      cardHead('물주기 일정', '', '<span class="rounded-xl bg-brand-tint p-2.5 text-brand-ink">' + icon('calendar', 20) + '</span>') +
      body + '</section>'
    );
  }

  /* ---------- 2줄 오른쪽: 오늘 챙길 일 ---------- */
  function todoCard(pots, loading) {
    var tasks = [];
    pots.forEach(function (p) {
      var nm = p.short || p.name;
      var w = GL.watering(p);
      if (p.status === '건조') tasks.push({ key: p.id + ':건조', title: nm + ' 물주기', icon: 'drop' });
      else if (p.status === '과습') tasks.push({ key: p.id + ':과습', title: nm + ' 배수 확인', icon: 'warning' });
      else if (p.status === '오프라인') tasks.push({ key: p.id + ':오프라인', title: nm + ' 센서 연결 확인', icon: 'clock' });
      else if (w && w.daysLeft <= 0) tasks.push({ key: p.id + ':물', title: nm + ' 물주기 예정일', icon: 'calendar' });
    });
    tasks.forEach(function (t) { t.done = !!state.done[t.key]; });
    var left = tasks.filter(function (t) { return !t.done; }).length;
    return (
      '<section class="min-w-0 rounded-2xl bg-brand p-5 text-white 2xl:p-6">' +
      '<div class="flex items-center justify-between"><h3 class="text-lg font-bold 2xl:text-xl">오늘 챙길 일</h3>' +
      (loading ? '' : '<span class="rounded-full bg-white/15 px-2.5 py-1 text-[13px] font-semibold">' + (tasks.length && !left ? '모두 완료' : left + '개 남음') + '</span>') + '</div>' +
      (loading
        ? '<div class="mt-6 space-y-4">' + [1, 2, 3].map(function () { return '<div class="skeleton h-7 w-full !bg-white/15"></div>'; }).join('') + '</div>'
        : tasks.length
          ? '<div class="mt-6 space-y-4">' + tasks.map(ui.CheckRow).join('') + '</div>'
          : '<p class="mt-6 text-sm text-white/80">오늘은 확인할 일이 없어요.</p>') +
      '</section>'
    );
  }

  function greeting(user) {
    var h = new Date().getHours();
    var hello = h < 11 ? '좋은 아침이에요' : h < 18 ? '좋은 오후예요' : '좋은 저녁이에요';
    var name = user && user.name ? (user.name.length >= 3 ? user.name.slice(1) : user.name) + '님' : '';
    return hello + (name ? ', ' + name : '');
  }

  /* ---------- 화면 ---------- */
  pages.dashboard = {
    need: ['pots', 'user'],

    enter: function () { state.selectedId = null; state.period = '24시간'; },

    render: function () {
      var S = GL.store;
      var loading = !GL.isLoaded(this.need);
      var pots = S.pots;
      var selected = pots.find(function (p) { return p.id === state.selectedId; }) || priorityPot(pots);
      var today = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });

      var header = ui.PageHeader({
        eyebrow: today,
        titleHtml: loading ? ui.Skeleton('h-9 w-72') : esc(greeting(S.user))
      });

      if (!loading && !pots.length) {
        return ui.Page({ header: header, body: '<div class="mt-6">' + ui.Empty({ title: '아직 연결된 화분이 없어요.', sub: '내 식물 메뉴에서 센서를 연결해 보세요.' }) + '</div>' });
      }

      return ui.Page({
        cls: 'dashboard-screen',
        header: header,
        body:
          '<div class="dash-row1 mt-5">' + focusCard(pots, selected, loading) + summaryTiles(pots, loading) + trendCard(selected, loading) + '</div>' +
          '<div class="dash-row2 mt-3 2xl:mt-4">' + scheduleCard(pots, loading) + todoCard(pots, loading) + '</div>'
      });
    }
  };

  GL.on('dash-select', function (el) {
    state.selectedId = Number(el.dataset.id);
    GL.refresh();
    // 다시 그리면 가로 스크롤이 처음으로 돌아가서, 고른 화분이 보이도록 맞춰 줘요
    var on = document.querySelector('.dash-rail [aria-pressed="true"]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  GL.on('dash-task', function (el) { state.done[el.dataset.key] = !state.done[el.dataset.key]; GL.refresh(); });
  GL.on('dash-period', function (el) { state.period = el.dataset.value; GL.refresh(); });
  GL.on('dash-open', function (el) { GL.go('/pots/' + el.dataset.id); });
  /* 요약 타일을 누르면 그 상태로 거른 내 식물 목록으로 가요 */
  GL.on('dash-tile', function (el) { GL.pages.pots.presetFilter = el.dataset.value; GL.go('/pots'); });
})();
