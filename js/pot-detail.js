/* 화분 상세 화면 (#/pots/번호) + 화분 이미지 모달 (기록 공유는 community.js의 글쓰기 창을 써요) */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc, chart = GL.chart;
  var pages = (GL.pages = GL.pages || {});

  var RECOMMENDED = { lower: 35, upper: 80 };
  var state = null; // 화면 상태 (들어올 때마다 새로 만들어요)
  var image = null; // 이미지 모달 열림 여부

  var DEFAULT_VISUAL = { icon: 'plant', color: '#2b8555', photo: null };
  function visualOf(id) { return GL.store.visuals[id] || DEFAULT_VISUAL; }

  /* ---------- 작은 컴포넌트 ---------- */
  /* 화분 이미지: 사진이 있으면 사진, 없으면 색 배경 + 아이콘. size: 'md' | 'lg' */
  function potImage(visual, size) {
    var dim = size === 'lg' ? 'h-24 w-24' : 'h-12 w-12';
    if (visual.photo) return '<img src="' + esc(visual.photo) + '" alt="화분 이미지" class="' + dim + ' shrink-0 rounded-2xl object-cover">';
    return '<span class="' + dim + ' flex shrink-0 items-center justify-center rounded-2xl text-white" style="background-color:' + esc(visual.color) + '">' + icon(visual.icon, size === 'lg' ? 38 : 22) + '</span>';
  }

  function measurementRow(label, value) {
    return (
      '<div class="flex items-center justify-between gap-3 border-b border-[#edf0ec] pb-3 last:border-0"><dt class="text-sm text-[#5f6964]">' + esc(label) + '</dt>' +
      '<dd class="text-right text-sm font-bold text-[#334039]">' + esc(value) + '</dd></div>'
    );
  }

  function detailStat(label, value, sub) {
    return '<div><p class="text-sm text-[#5f6964]">' + esc(label) + '</p><p class="mt-1 text-lg font-bold text-[#26322d]">' + esc(value) + '</p>' +
      (sub ? '<p class="text-[13px] font-semibold text-brand-ink">' + esc(sub) + '</p>' : '') + '</div>';
  }

  function sentenceOf(pot) {
    return pot.status === '건조' ? '지금 물을 주는 게 좋아요'
      : pot.status === '적정' ? '아직 물을 주지 않아도 돼요'
      : pot.status === '과습' ? '물주기를 잠시 멈춰 주세요'
      : pot.status === '오프라인' ? '지금 상태는 판단할 수 없어요'
      : '첫 측정값을 기다리고 있어요';
  }

  function recentAdvice(pot) {
    var offline = pot.status === '오프라인';
    var list = [];
    if (state.adviceRequested) list.push({ text: '새 측정값을 확인했어요. 현재 변화가 안정적이니 오늘은 상태를 더 지켜보세요.', time: '방금 받음' });
    list.push({ text: offline ? '센서 연결을 먼저 확인해 주세요. 다시 연결되면 현재 수분에 맞는 조언을 받을 수 있어요.' : sentenceOf(pot), time: '오늘 오전' });
    list.push({ text: '화분 위치의 햇빛과 통풍이 평소와 같은지 함께 확인해 보세요.', time: '어제' });
    list.push({ text: '수분 변화가 완만하게 이어지고 있어요. 정해진 물주기 간격을 유지해 주세요.', time: '3일 전' });
    return list;
  }

  /* ---------- 이미지 모달 ---------- */
  var COLORS = ['#2b8555', '#45a874', '#8a6f43', '#607b93', '#8b6e76'];
  function imageModalHtml(visual) {
    return ui.ModalShell({
      labelledby: 'pot-image-modal-title',
      body:
        '<div class="w-full max-w-[480px] rounded-[24px] bg-white p-6 shadow-[0_28px_80px_rgba(23,33,29,0.22)] sm:p-8">' +
        '<div class="flex items-start justify-between"><div><p class="text-[13px] font-semibold text-[#5f6964]">화분 꾸미기</p>' +
        '<h2 id="pot-image-modal-title" class="mt-1 text-xl font-bold text-[#1d2924]">화분 이미지 바꾸기</h2></div>' + ui.ModalClose() + '</div>' +
        '<div class="mt-7"><p class="text-[13px] font-bold text-[#526059]">아이콘 선택</p><div class="mt-3 flex gap-3">' +
        ['plant', 'drop'].map(function (ic) {
          var on = visual.icon === ic && !visual.photo;
          return '<button data-action="img-icon" data-value="' + ic + '" aria-label="' + (ic === 'plant' ? '식물 아이콘' : '물방울 아이콘') + '" class="flex h-14 w-14 items-center justify-center rounded-xl border ' +
            (on ? 'border-brand bg-[#eef3ef] text-brand' : 'border-[#e2e6e2] text-[#748079]') + '">' + icon(ic, 23) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="mt-6"><p class="text-[13px] font-bold text-[#526059]">배경색 선택</p><div class="mt-3 flex gap-3">' +
        COLORS.map(function (c) {
          var on = visual.color === c && !visual.photo;
          return '<button data-action="img-color" data-value="' + c + '" aria-label="배경색 선택" class="h-9 w-9 rounded-full border-4 border-white shadow-sm ring-2 ' + (on ? 'ring-brand' : 'ring-[#e4e8e4]') + '" style="background-color:' + c + '"></button>';
        }).join('') + '</div></div>' +
        '<label class="mt-7 flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-[#dbe1dc] bg-[#fafbf9] px-4 py-5 text-sm font-bold text-[#536159] hover:border-[#a8b4ad]">사진 업로드' +
        '<input type="file" accept="image/*" class="sr-only" data-change="img-photo"></label>' +
        '<button data-action="modal-close" class="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">적용하기</button></div>'
    });
  }

  function setVisual(patch) {
    var id = state.potId;
    GL.store.visuals[id] = Object.assign({}, visualOf(id), patch);
    GL.modal.set(imageModalHtml(GL.store.visuals[id]));
    GL.refresh(); // 뒤쪽 화면의 화분 이미지도 바로 바뀌게 해요
  }

  GL.on('detail-image', function () {
    image = true;
    GL.modal.open(imageModalHtml(visualOf(state.potId)), function () { image = null; });
  });
  GL.on('img-icon', function (el) { setVisual({ icon: el.dataset.value, photo: null }); });
  GL.on('img-color', function (el) { setVisual({ color: el.dataset.value, photo: null }); });
  GL.onChange('img-photo', function (el) {
    var file = el.files && el.files[0];
    if (file) setVisual({ photo: URL.createObjectURL(file) });
  });

  /* ---------- 기록 공유: 커뮤니티 글쓰기 창을 이 화분의 24시간 그래프를 붙인 채로 열어요 ---------- */
  function currentPot() {
    return GL.store.managedPots.find(function (p) { return String(p.id) === String(state.potId); });
  }

  GL.on('detail-share', function () {
    GL.community.openWrite({ potId: state.potId, category: '기록 공유' });
  });

  /* ---------- 적정 범위 모달 (수분 변화 그래프의 '적정 범위 설정' 버튼) ---------- */
  function rangeModalHtml(pot) {
    var lower = state.lower, upper = state.upper;
    return ui.ModalShell({
      labelledby: 'range-modal-title',
      body:
        '<div class="w-full max-w-[480px] rounded-[24px] bg-white p-6 shadow-[0_28px_80px_rgba(23,33,29,0.22)] sm:p-8">' +
        '<div class="flex items-start justify-between"><div><p class="text-[13px] font-semibold text-[#5f6964]">이 화분의 기준</p>' +
        '<h2 id="range-modal-title" class="mt-1 text-xl font-bold text-[#1d2924]">적정 범위</h2></div>' + ui.ModalClose() + '</div>' +
        '<div class="mt-5 rounded-2xl bg-[#f4f7f4] p-4"><p class="text-sm font-semibold text-[#688076]">추천 범위</p>' +
        '<p class="mt-1 text-[30px] font-bold tracking-[-0.04em] text-brand">' + RECOMMENDED.lower + '–' + RECOMMENDED.upper + '<span class="ml-1 text-sm font-semibold">%</span></p>' +
        '<p class="mt-2 text-[13px] leading-5 text-[#5f6964]">' + esc(pot.plantType) + '와 ' + esc(pot.soil) + ' 정보를 바탕으로 추천한 범위예요.</p></div>' +
        '<div class="mt-5 flex items-center justify-between"><p class="text-sm font-bold text-[#4f5c55]">경보 기준</p><p class="text-[13px] text-[#6b7570]">원형 핸들을 움직여 조절</p></div>' +
        '<div class="relative mt-3 h-8"><div class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#e8ebe8]"></div>' +
        '<span id="rng-fill" class="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-bright" style="left:' + lower + '%;right:' + (100 - upper) + '%"></span>' +
        '<input type="range" min="5" max="95" value="' + lower + '" data-input="range-lower" class="range-control absolute inset-0 z-10 w-full" aria-label="적정 범위 하한">' +
        '<input type="range" min="5" max="95" value="' + upper + '" data-input="range-upper" class="range-control absolute inset-0 z-20 w-full" aria-label="적정 범위 상한"></div>' +
        '<div class="mt-3 grid grid-cols-2 gap-2">' +
        '<div class="rounded-xl bg-[#f4f5f3] p-3"><p class="text-[13px] text-[#6b7570]">건조 기준</p><p class="mt-1 text-2xl font-bold"><span id="rng-lower-val">' + lower + '</span><span class="ml-0.5 text-[13px] font-semibold text-[#5f6964]">%</span></p></div>' +
        '<div class="rounded-xl bg-[#f4f5f3] p-3"><p class="text-[13px] text-[#6b7570]">과습 기준</p><p class="mt-1 text-2xl font-bold"><span id="rng-upper-val">' + upper + '</span><span class="ml-0.5 text-[13px] font-semibold text-[#5f6964]">%</span></p></div></div>' +
        '<div class="mt-6 flex justify-end gap-2"><button data-action="range-reset" class="h-12 rounded-xl border border-[#d9dfda] px-5 text-sm font-bold text-[#58655e]">추천값으로</button>' +
        '<button data-action="range-save" class="h-12 flex-1 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover">기준 저장</button></div></div>'
    });
  }

  GL.on('range-open', function () {
    var pot = currentPot();
    if (!pot) return;
    state.lower = state.savedLower; state.upper = state.savedUpper; // 저장하지 않고 닫았던 값은 버려요
    GL.modal.open(rangeModalHtml(pot));
  });

  /* ---------- 상세 화면 ---------- */
  pages.potDetail = {
    need: ['managedPots'],

    enter: function (params) {
      state = { potId: params.id, period: '24시간', lower: RECOMMENDED.lower, upper: RECOMMENDED.upper, savedLower: RECOMMENDED.lower, savedUpper: RECOMMENDED.upper, adviceRequested: false };
    },

    render: function () {
      if (!GL.isLoaded(this.need)) return skeleton();
      var pot = currentPot();
      if (!pot) {
        return '<div class="w-full px-4 pb-28 pt-5 sm:px-7 lg:px-10">' + ui.Empty({ title: '찾을 수 없는 화분이에요.', sub: '목록으로 돌아가 다시 선택해 주세요.' }) +
          '<button data-action="detail-back" class="mt-4 text-sm font-bold text-brand-ink">← 내 식물</button></div>';
      }

      var visual = visualOf(pot.id);
      var offline = pot.status === '오프라인';
      var waiting = pot.status === '수집 대기';
      var wt = GL.watering(pot);
      var w = wt ? { last: wt.last, interval: wt.interval, next: wt.next.replace(/ \(.\)$/, ''), dday: wt.dday } : { last: '-', interval: '-', next: '-' };

      var header =
        '<header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div>' +
        '<button data-action="detail-back" class="flex items-center gap-1 text-sm font-bold text-brand-ink hover:underline"><span class="rotate-180">' + icon('chevron', 15) + '</span>내 식물</button>' +
        '<div class="mt-2 flex items-center gap-3">' + potImage(visual) + '<div><div class="flex items-center gap-2">' +
        '<h1 class="text-[30px] font-bold tracking-[-0.045em] text-[#18231e] 2xl:text-[34px]">' + esc(pot.name) + '</h1>' + ui.StatusChip(pot.status) + '</div>' +
        '<p class="mt-0.5 text-sm text-[#6b7570]">' + esc(pot.plantType) + ' · ' + esc(pot.soil) + '</p></div></div></div>' +
        '<div class="flex flex-wrap gap-2">' +
        '<button data-action="detail-image" class="flex h-10 w-fit items-center gap-2 rounded-full border border-[#dfe4df] bg-white px-4 text-[13px] font-bold text-[#45534c]">' + icon('plant', 16) + '화분 이미지 바꾸기</button>' +
        '<button data-action="detail-share" class="flex h-10 w-fit items-center gap-2 rounded-full bg-brand px-4 text-[13px] font-bold text-white">' + icon('people', 16) + '커뮤니티에 기록 공유</button></div></header>';

      /* 현재 토양 수분 카드 */
      var current =
        '<section class="rounded-2xl bg-[#f2f4f1] p-3"><div class="flex h-full min-h-[330px] flex-col rounded-xl bg-white p-5">' +
        '<div class="flex items-start justify-between gap-4"><div><p class="text-sm font-semibold text-[#5f6964]">현재 토양 수분</p><div class="mt-2">' + ui.StatusChip(pot.status) + '</div></div>' + potImage(visual) + '</div>' +
        '<p class="mt-3 text-[22px] font-bold tracking-[-0.035em] 2xl:text-[25px] ' + (offline ? 'text-[#737b77]' : 'text-[#26322d]') + '">' + (offline ? '3시간 넘게 값이 오지 않았어요' : esc(sentenceOf(pot))) + '</p>' +
        '<div class="mt-4 grid grid-cols-3 gap-3 border-t border-[#edf0ec] pt-4">' + detailStat('마지막 물주기', w.last) + detailStat('평균 간격', w.interval) + detailStat('다음 예상', w.next, w.dday) + '</div>' +
        '<p class="mt-4 text-[13px] leading-5 text-[#a65c35]">최근 수분 변화에 따라 예상 일정이 달라질 수 있어요.</p>' +
        '<div class="mt-auto pt-5">' +
        (waiting
          ? '<p class="text-2xl font-bold text-[#858e89]">수집 대기</p>'
          : '<strong class="block text-[52px] leading-none tracking-[-0.055em] 2xl:text-[58px] ' + (offline ? 'text-[#a0a6a3]' : 'text-[#17211d]') + '">' + pot.value + '<span class="ml-1 text-lg font-semibold">%</span></strong>') +
        '<div class="mt-4 h-1.5 overflow-hidden rounded-full bg-[#e8ebe8]"><div class="h-full rounded-full ' + (offline ? 'bg-[#aeb4b1]' : 'bg-brand') + '" style="width:' + (waiting ? 0 : Math.min(100, pot.value || 0)) + '%"></div></div>' +
        '<p class="mt-3 text-[13px] font-semibold text-[#68736d]">' + esc(pot.received) + '</p>' +
        (offline ? '<button data-action="detail-reconnect" class="mt-5 flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-[13px] font-bold text-white">' + icon('clock', 15) + '센서 다시 연결</button>' : '') +
        '</div></div></section>';

      /* 수분 변화 그래프 */
      var history =
        '<section class="min-w-0 rounded-2xl bg-[#f2f4f1] p-3"><div class="flex h-full flex-col rounded-xl bg-white p-5"><div class="flex flex-wrap items-start justify-between gap-3">' +
        '<div><h2 class="text-xl font-bold text-[#1d2924]">수분 변화</h2><p class="mt-1 text-[13px] text-[#6b7570]">초록 영역은 이 화분의 적정 범위(' + state.savedLower + '–' + state.savedUpper + '%)예요.</p></div>' +
        '<div class="flex flex-wrap items-center gap-2">' +
        '<button data-action="range-open" class="flex h-10 items-center gap-1.5 rounded-xl border border-[#dfe4df] bg-white px-3.5 text-[13px] font-bold text-[#45534c] hover:bg-[#f5f7f4]">' + icon('settings', 15) + '적정 범위 설정</button>' +
        ui.Tabs({ items: ['24시간', '7일'], value: state.period, action: 'detail-period', variant: 'gray' }) + '</div></div>' +
        '<div class="detail-chart-fill mt-3">' + chart.history(pot, { period: state.period, lower: state.savedLower, upper: state.savedUpper, heightCls: 'h-full' }) + '</div></div></section>';

      /* 측정 상태 / AI 조언 */
      var measure =
        '<section class="rounded-2xl bg-[#f2f4f1] p-3"><div class="flex h-full min-h-[330px] flex-col rounded-xl bg-white p-5">' +
        '<h2 class="text-xl font-bold text-[#1d2924]">측정 상태</h2><p class="mt-1 text-[13px] text-[#6b7570]">센서가 보내는 측정값의 수집 상태예요.</p>' +
        '<dl class="mt-6 space-y-4">' + measurementRow('측정 주기', '1시간') + measurementRow('빠진 측정값', offline ? '13%' : '0%') + measurementRow('마지막 수신 시각', pot.received) + '</dl>' +
        '<button data-action="detail-reconnect" class="mt-auto h-10 w-full rounded-xl border border-[#cfd6d1] text-[13px] font-bold text-[#46554d]">센서 다시 연결</button></div></section>';

      var advice =
        '<section class="rounded-2xl bg-[#f2f4f1] p-3"><div class="flex h-full min-h-[330px] flex-col rounded-xl bg-white p-5">' +
        '<div class="flex items-center justify-between"><div><h2 class="text-xl font-bold text-[#1d2924]">AI 조언</h2><p class="mt-1 text-[13px] text-[#6b7570]">최근 받은 조언을 아래로 내려 확인하세요.</p></div>' +
        '<span class="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-ink">최근</span></div>' +
        '<div class="advice-scroll mt-4 max-h-[200px] space-y-2 overflow-y-auto pr-2">' +
        recentAdvice(pot).map(function (a) {
          return '<div class="rounded-xl bg-[#f5f7f4] p-3.5"><p class="text-pretty text-[15px] font-semibold leading-6 text-[#2f3b35]">' + esc(a.text) + '</p><p class="mt-2 text-xs text-[#6b7570]">' + esc(a.time) + '</p></div>';
        }).join('') + '</div>' +
        '<button data-action="advice-request" class="mt-auto h-10 w-full rounded-xl bg-brand text-[13px] font-bold text-white">' + (state.adviceRequested ? '새 조언을 받았어요' : '새 조언 받기') + '</button></div></section>';

      return (
        '<div class="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-7 lg:px-10 lg:pb-12 lg:pt-8">' + header +
        '<div class="mt-4 grid gap-3 2xl:gap-4"><div class="grid gap-3 lg:grid-cols-12 2xl:gap-4"><div class="grid lg:col-span-4">' + current + '</div>' +
        '<div class="grid min-w-0 lg:col-span-8">' + history + '</div></div>' +
        '<div class="grid gap-3 lg:grid-cols-2 2xl:gap-4">' + measure + advice + '</div></div></div>'
      );
    }
  };

  function skeleton() {
    var card = function (h) { return '<section class="rounded-2xl bg-[#f2f4f1] p-3"><div class="rounded-xl bg-white p-5" style="min-height:' + h + 'px">' + ui.Skeleton('h-4 w-28') + ui.Skeleton('mt-4 h-8 w-48') + ui.Skeleton('mt-6 h-24 w-full') + '</div></section>'; };
    return (
      '<div class="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-7 lg:px-10 lg:pb-12 lg:pt-8"><div class="flex items-center gap-3">' + ui.Skeleton('h-12 w-12 rounded-2xl') + '<div>' + ui.Skeleton('h-8 w-56') + ui.Skeleton('mt-2 h-4 w-40') + '</div></div>' +
      '<div class="mt-4 grid gap-3 lg:grid-cols-12"><div class="grid lg:col-span-4">' + card(460) + '</div><div class="grid lg:col-span-8">' + card(460) + '</div></div>' +
      '<div class="mt-3 grid gap-3 lg:grid-cols-2">' + card(330) + card(330) + '</div></div>'
    );
  }

  GL.on('detail-back', function () { GL.go('/pots'); });
  GL.on('detail-period', function (el) { state.period = el.dataset.value; GL.refresh(); });
  GL.on('advice-request', function () { state.adviceRequested = true; GL.refresh(); });
  GL.on('detail-reconnect', function () { GL.toast('센서 다시 연결 안내는 준비 중이에요.'); });

  /* 슬라이더: 끄는 중에는 다시 그리지 않고 숫자와 초록 막대만 바꿔요 */
  function paintRange() {
    var fill = document.getElementById('rng-fill');
    var lo = document.getElementById('rng-lower-val');
    var up = document.getElementById('rng-upper-val');
    if (fill) { fill.style.left = state.lower + '%'; fill.style.right = (100 - state.upper) + '%'; }
    if (lo) lo.textContent = state.lower;
    if (up) up.textContent = state.upper;
  }
  GL.onInput('range-lower', function (el) {
    state.lower = Math.min(Number(el.value), state.upper - 5);
    el.value = state.lower;
    paintRange();
  });
  GL.onInput('range-upper', function (el) {
    state.upper = Math.max(Number(el.value), state.lower + 5);
    el.value = state.upper;
    paintRange();
  });
  GL.on('range-reset', function () {
    state.lower = RECOMMENDED.lower; state.upper = RECOMMENDED.upper;
    var pot = currentPot();
    if (pot) GL.modal.set(rangeModalHtml(pot));
  });
  GL.on('range-save', function () {
    state.savedLower = state.lower; state.savedUpper = state.upper;
    GL.modal.close();
    GL.refresh(); // 그래프의 초록 영역도 새 기준으로 바꿔요
    GL.toast('적정 범위를 ' + state.savedLower + '–' + state.savedUpper + '%로 저장했어요.');
  });
})();
