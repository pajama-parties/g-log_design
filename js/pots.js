/* 화분 목록 화면 (#/pots) + 화분 추가(센서 연결) 모달 */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc, chart = GL.chart;
  var pages = (GL.pages = GL.pages || {});

  var FILTERS = ['전체', '건조', '과습', '적정', '오프라인'];
  var state = { filter: '전체', open: {}, allOpen: false }; // open: 수집 상태를 펼친 화분 { id: true }
  var add = null; // 화분 추가 모달 상태. null이면 닫힘
  var timers = { count: null, connect: null };

  /* ---------- 화분 카드 ---------- */
  function sparkBlock(pot) {
    if (pot.status === '수집 대기') {
      return (
        '<div class="flex h-12 items-center justify-center gap-2 text-[13px] text-[#6b7570]">' +
        '<span class="h-3 w-3 animate-spin rounded-full border-2 border-[#bdc6c0] border-t-[#40564c]"></span>측정값을 기다리고 있어요</div>'
      );
    }
    return chart.sparkline(pot.hourly || [], pot.status === '오프라인');
  }

  /* 꾸미기(아이콘·색)를 정한 화분은 그 모양으로, 아니면 상태 색 아이콘으로 보여줘요 */
  function potIcon(pot, size) {
    var v = GL.potVisual(pot.id);
    return v ? ui.PotImage({ visual: v, size: size }) : ui.PlantPictogram({ status: pot.status, size: size === 'sm' ? 'sm' : undefined });
  }

  function potCard(pot) {
    var offline = pot.status === '오프라인';
    var waiting = pot.status === '수집 대기';
    var pos = Math.min(98, Math.max(2, pot.value == null ? 0 : pot.value));
    return (
      '<button data-action="pots-open" data-id="' + pot.id + '" aria-label="' + esc(pot.name) + ' 상세 보기" ' +
      'class="group rounded-xl bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(39,55,47,0.08)]">' +
      '<div class="flex items-start justify-between gap-3"><div class="flex min-w-0 items-center gap-3">' + potIcon(pot, 'md') +
      '<div class="min-w-0"><h3 class="truncate text-base font-bold tracking-[-0.025em] text-[#1d2924]">' + esc(pot.name) + '</h3>' +
      '<p class="mt-1 truncate text-sm text-[#5f6964]">' + esc(pot.plantType) + ' · ' + esc(pot.soil) + '</p></div></div>' + ui.StatusChip(pot.status) + '</div>' +
      '<div class="mt-6 flex min-h-12 items-end justify-between gap-3">' +
      (waiting
        ? '<p class="pb-1 text-lg font-bold text-[#7f8883]">첫 수신 대기 중</p>'
        : '<div>' + (offline ? '<p class="mb-1 text-[13px] font-semibold text-[#919995]">마지막 값</p>' : '') +
          '<strong class="text-[36px] leading-none tracking-[-0.05em] ' + (offline ? 'text-[#9ba29e]' : 'text-[#17211d]') + '">' + pot.value + '<span class="ml-0.5 text-sm font-semibold">%</span></strong></div>') +
      '<p class="pb-1 text-right text-[13px] leading-5 text-[#5f6964]">' + esc(pot.received) + '</p></div>' +
      (waiting ? '' :
        '<div class="relative mt-5 h-2 rounded-full bg-[#e4e1d9]"><span class="absolute inset-y-0 rounded-full bg-brand-mint" style="left:' + (pot.range ? pot.range[0] : 35) + '%;right:' + (100 - (pot.range ? pot.range[1] : 80)) + '%"></span>' +
        '<span class="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm ' + (offline ? 'bg-offline' : 'bg-brand') + '" style="left:' + pos + '%"></span></div>') +
      '<div class="' + (waiting ? 'mt-5' : 'mt-4') + ' rounded-lg bg-[#faf9f7] px-3 py-2">' + sparkBlock(pot) + '</div>' +
      '<div class="mt-4 flex items-center justify-between border-t border-[#e4e1d9] pt-3"><span class="text-[13px] font-semibold text-[#5f6964]">최근 24시간</span>' +
      '<span class="flex items-center gap-1 text-sm font-semibold text-[#40544b]">상세 보기 ' + icon('chevron', 13) + '</span></div></button>'
    );
  }

  function potCardSkeleton() {
    return (
      '<div class="rounded-xl bg-white p-5"><div class="flex items-center gap-3">' + ui.Skeleton('h-11 w-11 rounded-xl') +
      '<div class="flex-1">' + ui.Skeleton('h-4 w-32') + ui.Skeleton('mt-2 h-3 w-24') + '</div></div>' +
      ui.Skeleton('mt-6 h-9 w-20') + ui.Skeleton('mt-5 h-1.5 w-full') + ui.Skeleton('mt-4 h-14 w-full') + ui.Skeleton('mt-4 h-4 w-full') + '</div>'
    );
  }

  /* ---------- 오른쪽 수집 상태 패널 ----------
     요약(진행 막대)은 그대로 두고, 화분 줄은 눌러서 자세한 수집 상태를 펼치거나 접어요. */
  function statusPanel(list) {
    var online = list.filter(function (p) { return p.status !== '오프라인' && p.status !== '수집 대기'; }).length;
    var anyOpen = list.some(function (p) { return state.open[p.id]; });
    return (
      '<aside class="rounded-2xl bg-[#eeede9] p-3 lg:sticky lg:top-6 lg:self-start"><div class="rounded-xl bg-brand p-5 text-white">' +
      '<div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-white/75">센서 연결 현황</p><h2 class="mt-1 text-lg font-bold">데이터 수집 상태</h2></div>' +
      '<span class="whitespace-nowrap rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-bold">' + online + ' / ' + list.length + ' 수신 중</span></div>' +
      '<div class="mt-5 h-2 overflow-hidden rounded-full bg-white/20"><div class="h-full rounded-full bg-brand-mint transition-all" style="width:' + (online / Math.max(1, list.length)) * 100 + '%"></div></div>' +
      '<p class="mt-3 text-[13px] leading-5 text-white/80">최근 2시간 안에 측정값을 보낸 센서를 수신 중으로 표시해요.</p></div>' +
      '<div class="mt-3 flex items-center justify-between px-1"><p class="text-sm font-bold text-[#3f4b45]">식물별 수집 상태</p>' +
      '<button data-action="pots-status-all" class="text-[13px] font-bold text-brand-ink hover:underline">' + (anyOpen ? '모두 접기' : '모두 펼치기') + '</button></div>' +
      '<ul class="mt-2 space-y-2">' +
      list.map(function (p) {
        var open = !!state.open[p.id];
        var missing = p.status === '오프라인' ? '13%' : p.status === '수집 대기' ? '-' : '0%';
        return (
          '<li class="rounded-xl bg-white">' +
          '<button data-action="pots-status-toggle" data-id="' + p.id + '" aria-expanded="' + open + '" class="flex w-full items-center gap-3 p-3.5 text-left">' +
          potIcon(p, 'sm') +
          '<span class="min-w-0 flex-1"><span class="block truncate text-[15px] font-bold text-[#26322d]">' + esc(p.name) + '</span>' +
          '<span class="mt-0.5 block truncate text-[13px] text-[#5f6964]">' + esc(p.received) + '</span></span>' + ui.StatusChip(p.status) +
          '<span class="shrink-0 text-[#7a847f] transition-transform ' + (open ? '-rotate-90' : 'rotate-90') + '">' + icon('chevron', 15) + '</span></button>' +
          (open
            ? '<div class="border-t border-[#e9e7e1] px-4 pb-4 pt-3"><dl class="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">' +
              '<dt class="text-[#5f6964]">센서 번호</dt><dd class="text-right font-bold text-[#334039]">' + esc(p.sensorId) + '</dd>' +
              '<dt class="text-[#5f6964]">측정 주기</dt><dd class="text-right font-bold text-[#334039]">1시간</dd>' +
              '<dt class="text-[#5f6964]">빠진 측정값</dt><dd class="text-right font-bold ' + (missing === '0%' ? 'text-[#334039]' : 'text-offline') + '">' + missing + '</dd>' +
              '<dt class="text-[#5f6964]">기록한 기간</dt><dd class="text-right font-bold text-[#334039]">' + p.growingDays + '일째</dd></dl>' +
              '<button data-action="pots-open" data-id="' + p.id + '" class="mt-3 flex h-9 w-full items-center justify-center gap-1 rounded-lg bg-brand-tint text-[13px] font-bold text-brand-ink">화분 상세 보기' + icon('chevron', 13) + '</button></div>'
            : '') +
          '</li>'
        );
      }).join('') + '</ul></aside>'
    );
  }

  /* ---------- 화분 추가 모달 ---------- */
  function addModalHtml() {
    var a = add;
    var mm = String(Math.floor(a.seconds / 60)).padStart(2, '0');
    var ss = String(a.seconds % 60).padStart(2, '0');
    var title = a.step === 1 ? '새 화분 등록' : a.connected ? '센서 연결 완료' : '센서 연결하기';

    var body;
    if (a.step === 1) {
      body =
        '<form class="mt-7 space-y-5" data-submit="add-step1">' +
        /* 아이콘·배경색: 고른 아이콘이 고른 색으로 칠해져서 미리보기 역할도 해요 */
        '<div data-picker>' + ui.VisualPicker({ visual: a.visual, iconAction: 'add-icon', colorAction: 'add-color', tintSelected: true }) + '</div>' +
        ui.TextField({ label: '화분 이름 <span class="text-[#a84832]">필수</span>', value: a.name, input: 'add-name', required: true, autofocus: true, placeholder: '예: 서재 필로덴드론' }) +
        ui.TextField({ label: '작물', value: a.plantType, input: 'add-plant', placeholder: '예: 필로덴드론' }) +
        ui.TextField({ label: '흙 종류', value: a.soil, input: 'add-soil', placeholder: '예: 실내식물용 배양토' }) +
        '<button type="submit" class="flex h-13 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-hover">등록 코드 받기</button></form>';
    } else {
      var steps = [
        '휴대폰의 와이파이 설정에서 센서의 "g-log-"로 시작하는 네트워크에 연결하세요.',
        '센서 설정 페이지에서 집 와이파이 정보와 위 등록 코드를 입력하세요.',
        '설정이 끝나면 휴대폰을 원래 사용하던 와이파이에 다시 연결하세요.'
      ];
      body =
        '<div class="mt-6"><div class="rounded-2xl bg-[#eeede9] p-5 text-center"><p class="text-[13px] font-semibold text-[#5f6964]">일회용 등록 코드</p>' +
        '<p class="mt-2 font-mono text-[30px] font-bold tracking-[0.12em] text-brand-hover">' + esc(a.code) + '</p>' +
        '<p class="mt-2 text-[13px] text-[#5f6964]">남은 시간 <span id="add-countdown">' + mm + ':' + ss + '</span></p></div>' +
        '<ol class="mt-6 space-y-4">' + steps.map(function (t, i) {
          return '<li class="flex gap-3"><span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">' + (i + 1) + '</span>' +
            '<p class="pt-0.5 text-sm leading-6 text-[#4e5a54]">' + esc(t) + '</p></li>';
        }).join('') + '</ol>' +
        '<div class="mt-6 rounded-xl border border-[#dfdbd1] bg-[#faf9f7] px-4 py-3 text-[13px] leading-5 text-[#68736d]">센서는 2.4GHz 와이파이에서만 연결할 수 있어요. 5GHz 네트워크는 사용할 수 없습니다.</div>' +
        '<div class="mt-5 flex items-center justify-center gap-3 rounded-xl px-4 py-4 text-sm font-bold ' + (a.connected ? 'bg-brand-tint text-brand-ink' : 'bg-[#eeede9] text-[#536159]') + '">' +
        (a.connected ? icon('check', 19) : '<span class="h-4 w-4 animate-spin rounded-full border-2 border-[#b8c1bc] border-t-brand"></span>') +
        (a.connected ? '연결됐어요' : '센서를 기다리고 있어요') + '</div>' +
        (a.connected ? '<button data-action="modal-close" class="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">내 화분에서 확인하기</button>' : '') + '</div>';
    }

    return ui.ModalShell({
      labelledby: 'add-pot-title',
      body:
        '<div class="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-[24px] bg-white p-6 shadow-[0_28px_80px_rgba(23,33,29,0.22)] sm:p-8">' +
        '<div class="flex items-start justify-between gap-4"><div><p class="text-[13px] font-semibold text-[#76817b]">' + a.step + ' / 2단계</p>' +
        '<h2 id="add-pot-title" class="mt-1 text-2xl font-bold tracking-[-0.04em] text-[#1c2822]">' + title + '</h2></div>' + ui.ModalClose() + '</div>' + body + '</div>'
    });
  }

  function stopTimers() {
    clearInterval(timers.count);
    clearTimeout(timers.connect);
    timers.count = timers.connect = null;
  }

  function openAdd() {
    add = { step: 1, name: '', plantType: '', soil: '', visual: Object.assign({}, ui.DEFAULT_VISUAL), seconds: 600, connected: false, code: 'K7P-3QX' };
    GL.modal.open(addModalHtml(), function () { stopTimers(); add = null; });
  }

  GL.pots = { openAdd: openAdd };
  GL.on('pots-add', openAdd);
  GL.onInput('add-name', function (el) { add.name = el.value; });
  GL.onInput('add-plant', function (el) { add.plantType = el.value; });
  GL.onInput('add-soil', function (el) { add.soil = el.value; });
  /* 입력한 글자가 지워지지 않게 모달 전체를 다시 그리지 않고, 미리보기와 고르기 버튼만 바꿔요 */
  function setAddVisual(patch, el) {
    Object.assign(add.visual, patch);
    var box = el.closest('[data-picker]');
    if (box) box.innerHTML = ui.VisualPicker({ visual: add.visual, iconAction: 'add-icon', colorAction: 'add-color', tintSelected: true });
  }
  GL.on('add-icon', function (el) { setAddVisual({ icon: el.dataset.value }, el); });
  GL.on('add-color', function (el) { setAddVisual({ color: el.dataset.value }, el); });

  GL.onSubmit('add-step1', function () {
    add.step = 2;
    GL.modal.set(addModalHtml());
    // 남은 시간은 1초마다 줄이고, 예시 화면에서는 6초 뒤에 센서가 연결된 것으로 처리해요
    timers.count = setInterval(function () {
      add.seconds = Math.max(0, add.seconds - 1);
      var el = document.getElementById('add-countdown');
      if (el) el.textContent = String(Math.floor(add.seconds / 60)).padStart(2, '0') + ':' + String(add.seconds % 60).padStart(2, '0');
    }, 1000);
    timers.connect = setTimeout(function () {
      stopTimers();
      add.connected = true;
      var newId = Date.now();
      GL.store.visuals[newId] = Object.assign({}, add.visual); // 등록할 때 고른 아이콘·색상
      GL.store.managedPots.push({
        id: newId,
        sensorId: 'GL-' + Math.floor(1000 + Math.random() * 9000),
        growingDays: 1,
        name: add.name,
        value: null,
        status: '수집 대기',
        received: '첫 수신 대기',
        plantType: add.plantType || '작물 미지정',
        soil: add.soil || '흙 미지정',
        hourly: [],
        watering: null
      });
      GL.modal.set(addModalHtml());
      GL.refresh(); // 모달 뒤의 목록에도 새 화분이 보이게 해요
    }, 6000);
  });

  /* ---------- 화면 ---------- */
  pages.pots = {
    need: ['managedPots'],

    presetFilter: null, // 대시보드 요약 타일에서 넘어올 때 고를 필터
    enter: function () { state.filter = this.presetFilter || '전체'; this.presetFilter = null; },

    render: function () {
      var loading = !GL.isLoaded(this.need);
      var list = GL.store.managedPots;
      var visible = state.filter === '전체' ? list : list.filter(function (p) { return p.status === state.filter; });
      var counts = {};
      FILTERS.forEach(function (f) { counts[f] = f === '전체' ? list.length : list.filter(function (p) { return p.status === f; }).length; });

      var addCard =
        '<button data-action="pots-add" class="flex min-h-[304px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#dbd7cc] bg-[#faf9f7] p-6 text-[#718078] transition hover:border-[#9eaaa3] hover:bg-[#eeede9]">' +
        '<span class="flex h-12 w-12 items-center justify-center rounded-full bg-[#e9e7e1] text-[#40554b]">' + icon('plus', 22) + '</span>' +
        '<span class="mt-4 text-sm font-bold text-[#425149]">화분 추가</span><span class="mt-1 text-[13px] text-[#6b7570]">새 센서를 연결해 보세요.</span></button>';

      var cards = loading
        ? potCardSkeleton() + potCardSkeleton()
        : visible.map(potCard).join('') + (state.filter === '전체' ? addCard : '');

      var panel = loading
        ? '<aside class="rounded-2xl bg-[#eeede9] p-4">' + ui.Skeleton('h-32 w-full rounded-xl') + '<div class="mt-3 space-y-2">' +
          [1, 2, 3, 4].map(function () { return ui.Skeleton('h-16 w-full rounded-xl'); }).join('') + '</div></aside>'
        : statusPanel(list);

      return ui.Page({
        header: ui.PageHeader({
          eyebrow: '화분 관리', title: '내 식물',
          actionHtml: ui.PrimaryButton({ action: 'pots-add', label: '화분 추가', iconHtml: icon('plus', 17) })
        }),
        body:
          '<div class="mt-6">' + ui.FilterChips({ items: FILTERS, value: state.filter, action: 'pots-filter', counts: loading ? {} : counts }) + '</div>' +
          '<div class="mt-4 grid items-start gap-4 lg:grid-cols-12"><section class="lg:col-span-8">' +
          /* 화분 카드는 회색 틀 하나에 모으고, 큰 화면에서는 창 높이에 맞춰 고정되고 틀 안에서만 스크롤돼요 (data-fit-height, .pots-scroll) */
          '<div class="rounded-2xl bg-[#eeede9] p-3">' +
          (!loading && visible.length === 0
            ? '<div class="rounded-xl bg-white">' + ui.Empty({ title: '해당 상태의 화분이 없어요.', py: 16 }) + '</div>'
            : '<div data-fit-height="60" class="advice-scroll pots-scroll grid gap-3 sm:grid-cols-2">' + cards + '</div>') +
          '</div>' +
          '</section><div class="lg:col-span-4">' + panel + '</div></div>'
      });
    }
  };

  GL.on('pots-filter', function (el) { state.filter = el.dataset.value; GL.refresh(); });
  GL.on('pots-open', function (el) { GL.go('/pots/' + el.dataset.id); });
  GL.on('pots-status-toggle', function (el) { state.open[el.dataset.id] = !state.open[el.dataset.id]; GL.refresh(); });
  GL.on('pots-status-all', function () {
    var list = GL.store.managedPots;
    var anyOpen = list.some(function (p) { return state.open[p.id]; });
    state.open = {};
    if (!anyOpen) list.forEach(function (p) { state.open[p.id] = true; });
    GL.refresh();
  });
})();
