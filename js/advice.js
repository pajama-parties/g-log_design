/* 조언 기록 화면 (#/advice) */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;
  var pages = (GL.pages = GL.pages || {});

  var GROUPS = ['오늘', '어제', '이번 주'];
  var state = { potFilter: '전체', helpfulOnly: false, openId: null, requesting: false };

  function adviceCard(a) {
    var open = String(state.openId) === String(a.id);
    return (
      '<article class="rounded-2xl bg-[#f2f4f1] p-3"><div class="rounded-xl bg-white p-5"><div class="flex flex-wrap items-center gap-2">' +
      '<button data-action="advice-open-pot" data-pot="' + esc(a.pot) + '" class="text-sm font-bold text-[#26322d] hover:underline">' + esc(a.pot) + '</button>' + ui.ToneChip(a.tone) +
      (a.helpful === true ? '<span class="flex items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 text-xs font-bold text-brand-ink">' + icon('thumb', 12) + '도움됨</span>' : '') +
      '<span class="ml-auto text-[13px] text-[#6b7570]">' + esc(a.time) + '</span></div>' +
      '<p class="mt-3 max-w-[62ch] text-pretty break-keep text-base font-semibold leading-7 tracking-[-0.01em] text-[#2f3b35]">' + esc(a.text) + '</p>' +
      (open ? '<div class="mt-3 rounded-xl bg-[#f4f7f4] px-4 py-3 text-sm leading-6 text-[#4f5b55]"><p class="font-bold text-[#3f4b45]">이 조언의 근거</p><p class="mt-1">' + esc(a.basis) + '</p></div>' : '') +
      '<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-[#edf0ec] pt-3">' +
      '<button data-action="advice-basis" data-id="' + a.id + '" aria-expanded="' + open + '" class="text-sm font-bold text-brand-ink hover:underline">' + (open ? '근거 접기' : '근거 보기') + '</button>' +
      '<div class="ml-auto flex items-center gap-2">' +
      '<button data-action="advice-helpful" data-id="' + a.id + '" data-value="up" aria-pressed="' + (a.helpful === true) + '" class="flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition ' + (a.helpful === true ? 'bg-brand-tint text-brand-ink' : 'border border-[#dfe4df] text-[#66716b]') + '">' + icon('thumb', 14) + '도움이 됐어요</button>' +
      '<button data-action="advice-helpful" data-id="' + a.id + '" data-value="down" aria-pressed="' + (a.helpful === false) + '" class="h-9 rounded-full px-3.5 text-[13px] font-bold transition ' + (a.helpful === false ? 'bg-[#eff0ef] text-[#505852]' : 'border border-[#dfe4df] text-[#66716b]') + '">아쉬워요</button>' +
      '</div></div></div></article>'
    );
  }

  function skeletonList() {
    var row = '<div class="rounded-2xl bg-[#f2f4f1] p-3"><div class="rounded-xl bg-white p-5">' + ui.Skeleton('h-4 w-40') + ui.Skeleton('mt-4 h-3 w-full') + ui.Skeleton('mt-2 h-3 w-3/4') + '</div></div>';
    return '<div class="space-y-3">' + row + row + row + '</div>';
  }

  function sidePanels(items, loading) {
    var helpful = items.filter(function (a) { return a.helpful === true; }).length;
    var summary = ui.Card({
      body:
        '<h2 class="text-lg font-bold text-[#1d2924]">이번 주 요약</h2><div class="mt-5 grid grid-cols-2 gap-3">' +
        '<div class="rounded-xl bg-[#f4f5f3] p-4"><p class="text-[13px] text-[#6b7570]">받은 조언</p><p class="mt-1 text-2xl font-bold text-[#1d2924]">' + (loading ? ui.Skeleton('h-7 w-10') : items.length + '개') + '</p></div>' +
        '<div class="rounded-xl bg-[#f4f5f3] p-4"><p class="text-[13px] text-[#6b7570]">도움이 됐어요</p><p class="mt-1 text-2xl font-bold text-[#1d2924]">' + (loading ? ui.Skeleton('h-7 w-10') : helpful + '개') + '</p></div></div>' +
        '<p class="mt-4 text-[13px] leading-5 text-[#5f6964]">남겨 주신 반응은 이후 조언을 다듬는 데 쓰여요.</p>'
    });
    var how = ui.Card({
      body:
        '<h2 class="text-lg font-bold text-[#1d2924]">조언은 이렇게 만들어져요</h2><p class="mt-3 text-sm leading-6 text-[#68736d]">센서가 기록한 수분 변화, 작물과 흙 종류, 설정한 경보 기준을 함께 보고 만들어요. 식물의 겉모습까지 알 수는 없으니, 중요한 판단은 흙 상태를 직접 확인한 뒤에 해 주세요.</p>'
    });
    return '<aside class="grid gap-4 lg:sticky lg:top-6 lg:col-span-4 lg:self-start">' + summary + how + '</aside>';
  }

  pages.advice = {
    need: ['advices', 'managedPots'],

    enter: function () { state.potFilter = '전체'; state.helpfulOnly = false; state.openId = null; state.requesting = false; },

    render: function () {
      var loading = !GL.isLoaded(this.need);
      var items = GL.store.advices;
      var names = ['전체'];
      items.forEach(function (a) { if (names.indexOf(a.pot) < 0) names.push(a.pot); });
      var counts = {};
      names.forEach(function (n) { counts[n] = n === '전체' ? items.length : items.filter(function (a) { return a.pot === n; }).length; });
      var helpfulCount = items.filter(function (a) { return a.helpful === true && (state.potFilter === '전체' || a.pot === state.potFilter); }).length;
      var visible = items.filter(function (a) {
        if (state.potFilter !== '전체' && a.pot !== state.potFilter) return false;
        if (state.helpfulOnly && a.helpful !== true) return false;
        return true;
      });

      var body;
      if (loading) body = skeletonList();
      else if (!visible.length) body = ui.Empty({ icon: state.helpfulOnly ? 'thumb' : 'note', title: state.helpfulOnly ? '도움이 됐다고 표시한 조언이 없어요.' : '아직 받은 조언이 없어요.', sub: state.helpfulOnly ? '조언 아래 "도움이 됐어요"를 누르면 여기에 모여요.' : '' });
      else {
        body = '<div class="space-y-6">' + GROUPS.map(function (g) {
          var list = visible.filter(function (a) { return a.group === g; });
          if (!list.length) return '';
          return '<div><p class="mb-2 px-1 text-[13px] font-bold text-[#5f6964]">' + g + '</p><div class="space-y-3">' + list.map(adviceCard).join('') + '</div></div>';
        }).join('') + '</div>';
      }

      /* '도움이 된 조언만' 스위치 버튼: 화분 필터와 함께 쓸 수 있어요 */
      var helpfulBtn = loading ? '' :
        '<button data-action="advice-helpful-only" aria-pressed="' + state.helpfulOnly + '" class="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2.5 text-sm font-bold transition ' +
        (state.helpfulOnly ? 'border-brand bg-brand-tint text-brand-ink' : 'border-[#d8ded9] bg-white text-[#4b5751] hover:border-brand-bright') + '">' +
        icon(state.helpfulOnly ? 'check' : 'thumb', 15) + '도움이 된 조언만<span class="' + (state.helpfulOnly ? 'text-brand-ink/70' : 'text-[#6b7570]') + '">' + helpfulCount + '</span></button>';

      var spinner = '<span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>';
      return ui.Page({
        header: ui.PageHeader({
          eyebrow: '관리 조언', title: '조언 기록',
          actionHtml: ui.PrimaryButton({ action: 'advice-new', label: state.requesting ? '조언을 만드는 중' : '새 조언 받기', iconHtml: state.requesting ? spinner : icon('sparkle', 17), disabled: loading || state.requesting })
        }),
        body:
          '<div class="mt-6 flex flex-wrap items-start gap-x-3 gap-y-1"><div class="min-w-0 flex-1">' + ui.FilterChips({ items: names, value: state.potFilter, action: 'advice-filter', counts: loading ? {} : counts }) + '</div>' + helpfulBtn + '</div>' +
          '<div class="mt-4 grid items-start gap-4 lg:grid-cols-12"><section class="lg:col-span-8">' +
          ui.SectionHead({ title: state.helpfulOnly ? '도움이 된 조언' : '받은 조언', sub: state.potFilter === '전체' ? '모든 화분' : state.potFilter, count: visible.length, loading: loading }) +
          body + '</section>' + sidePanels(items, loading) + '</div>'
      });
    }
  };

  GL.on('advice-filter', function (el) { state.potFilter = el.dataset.value; GL.refresh(); });
  GL.on('advice-helpful-only', function () { state.helpfulOnly = !state.helpfulOnly; GL.refresh(); });
  GL.on('advice-basis', function (el) { state.openId = String(state.openId) === el.dataset.id ? null : el.dataset.id; GL.refresh(); });
  GL.on('advice-open-pot', function (el) { GL.openPotByName(el.dataset.pot); });
  GL.on('advice-helpful', function (el) {
    var a = GL.store.advices.find(function (x) { return String(x.id) === el.dataset.id; });
    if (!a) return;
    var v = el.dataset.value === 'up';
    a.helpful = a.helpful === v ? null : v;
    GL.refresh();
  });
  GL.on('advice-new', function () {
    if (state.requesting) return;
    state.requesting = true;
    GL.refresh();
    setTimeout(function () {
      var pot = state.potFilter === '전체' ? '거실 몬스테라' : state.potFilter;
      GL.store.advices.unshift({
        id: Date.now(), pot: pot, tone: '적정', value: null,
        text: '새 측정값을 확인했어요. 지금은 변화가 안정적이니 오늘은 상태를 더 지켜보세요.',
        basis: '가장 최근 측정값 기준', time: '방금', group: '오늘', helpful: null
      });
      state.requesting = false;
      if (GL.route && GL.route.name === 'advice') GL.refresh();
    }, 900);
  });
})();
