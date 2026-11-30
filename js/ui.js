/* 공통 컴포넌트
   모두 "옵션 객체를 받아 HTML 문자열을 돌려주는 함수"예요. 화면에서는 이렇게 써요.
     GL.ui.Card({ body: '...', cls: 'lg:col-span-4' })
     GL.ui.FilterChips({ items: ['전체','건조'], value: '전체', action: 'pots-filter', counts: {전체: 4} })
   클릭 같은 동작은 data-action="이름" 으로 연결하고, app.js의 GL.on('이름', 함수)가 받아요. */
(function () {
  'use strict';

  var GL = (window.GL = window.GL || {});
  var icon = GL.icon;

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  GL.esc = esc;

  /* 시각(ms 또는 날짜 문자열) → "10분 전" */
  GL.timeAgo = function (at) {
    var t = typeof at === 'number' ? at : new Date(at).getTime();
    if (!t) return '';
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return '방금 전';
    if (m < 60) return m + '분 전';
    if (m < 60 * 24) return Math.floor(m / 60) + '시간 전';
    if (m < 60 * 24 * 7) return Math.floor(m / 1440) + '일 전';
    var d = new Date(t);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  };

  /* 물주기 계산: pot.watering = { lastAt(마지막으로 물 준 시각: ms 또는 날짜 문자열), intervalDays(평균 간격 일수) }
     → { last: '5일 전', interval: '8일', nextDate: Date, next: '11월 28일 (금)', dday: '3일 후' | '오늘' | '2일 지남', daysLeft } 
     물주기 기록이 없으면 null을 돌려줘요. 화면들은 이 값만 써요. */
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  GL.dateLabel = function (d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK[d.getDay()] + ')'; };
  GL.watering = function (pot) {
    var w = pot && pot.watering;
    if (!w || w.lastAt == null || !w.intervalDays) return null;
    var DAY = 86400000;
    var startOf = function (t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
    var last = startOf(typeof w.lastAt === 'number' ? w.lastAt : new Date(w.lastAt).getTime());
    var today = startOf(Date.now());
    var ago = Math.round((today - last) / DAY);
    var next = new Date(last + w.intervalDays * DAY);
    var left = Math.round((next.getTime() - today) / DAY);
    return {
      last: ago === 0 ? '오늘' : ago === 1 ? '어제' : ago + '일 전',
      interval: w.intervalDays + '일',
      nextDate: next,
      next: GL.dateLabel(next),
      daysLeft: left,
      dday: left === 0 ? '오늘' : left === 1 ? '내일' : left > 0 ? left + '일 후' : -left + '일 지남'
    };
  };

  var ui = (GL.ui = {});

  /* ---------- 스켈레톤: 로딩 중에는 항상 이걸 써요 ---------- */
  ui.Skeleton = function (cls) {
    return '<div class="skeleton ' + (cls || '') + '"></div>';
  };

  /* ---------- 카드: 바깥 연회색 + 안쪽 흰색 ----------
     o.body: 흰 카드 하나, o.bodies: 흰 카드 여러 개를 회색 틀 하나에 쌓을 때 (배열) */
  ui.Card = function (o) {
    if (o.bodies) {
      return (
        '<section class="space-y-3 rounded-2xl bg-[#f2f4f1] p-3 ' + (o.cls || '') + '">' +
        o.bodies.map(function (b) { return '<div class="rounded-xl bg-white p-5 ' + (o.innerCls || '') + '">' + b + '</div>'; }).join('') + '</section>'
      );
    }
    return (
      '<section class="rounded-2xl bg-[#f2f4f1] p-3 ' + (o.cls || '') + '">' +
      '<div class="h-full rounded-xl bg-white p-5 ' + (o.innerCls || '') + '">' + o.body + '</div></section>'
    );
  };

  /* ---------- 날짜 묶음 박스: 회색 틀 하나 + 흰 카드 하나, 항목은 줄로 나눠요 (알림함·조언 기록) ----------
     o.label: 묶음 이름(예: '오늘'), o.count: 개수(선택), o.labelHtml: 이름 자리를 직접 채울 때(스켈레톤 등), o.items: 항목 HTML 배열 */
  ui.GroupBox = function (o) {
    var label = o.labelHtml != null ? o.labelHtml :
      '<p class="flex items-center gap-1.5 px-1 pb-3 text-sm font-bold text-[#3f4b45]">' + o.label +
      (o.count != null ? '<span class="text-[13px] font-semibold text-[#6b7570]">' + o.count + '</span>' : '') + '</p>';
    return (
      '<div class="rounded-2xl bg-[#f2f4f1] p-3 ' + (o.cls || '') + '">' + label +
      '<div class="divide-y divide-[#eef0ed] overflow-hidden rounded-xl bg-white">' + [].concat(o.items || []).join('') + '</div></div>'
    );
  };

  /* ---------- 토글 스위치 ---------- */
  ui.Toggle = function (o) {
    var on = !!o.checked;
    return (
      '<button type="button" role="switch" aria-checked="' + on + '" aria-label="' + esc(o.label) + '" ' +
      'data-action="' + o.action + '" data-key="' + esc(o.key || '') + '" ' +
      'class="relative h-6 w-11 shrink-0 rounded-full transition-colors ' + (on ? 'bg-brand' : 'bg-[#d5dbd6]') + '">' +
      '<span class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ' + (on ? 'left-[22px]' : 'left-0.5') + '"></span></button>'
    );
  };

  /* ---------- 상태 칩 / 톤 칩 / 톤 배지 ---------- */
  ui.StatusChip = function (status) {
    var cls = status === '수집 대기' ? 'status-수집대기' : 'status-' + status;
    return '<span class="status-chip ' + cls + '">' + esc(status) + '</span>';
  };

  ui.ToneChip = function (tone) {
    var cls =
      tone === '조언' ? 'bg-brand-tint text-brand-ink' :
      tone === '안내' ? 'bg-[#f0f1ed] text-[#747970]' :
      'status-' + tone;
    return '<span class="status-chip ' + cls + '">' + esc(tone) + '</span>';
  };

  var TONE_STYLE = {
    '건조': ['bg-[#f5eddf] text-[#8a672e]', 'drop'],
    '과습': ['bg-[#e6eef7] text-[#446b93]', 'drop'],
    '적정': ['bg-brand-tint text-brand-ink', 'check'],
    '오프라인': ['bg-offline-tint text-offline', 'warning'],
    '조언': ['bg-brand-tint text-brand-ink', 'note'],
    '안내': ['bg-[#efefeb] text-[#747970]', 'bell']
  };
  ui.ToneBadge = function (tone) {
    var t = TONE_STYLE[tone] || TONE_STYLE['안내'];
    return '<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ' + t[0] + '">' + icon(t[1], 20) + '</span>';
  };

  /* 화분 상태별 식물 아이콘 */
  var PICTO = {
    '적정': 'bg-brand-tint text-brand-ink',
    '건조': 'bg-[#f5eddf] text-[#8a672e]',
    '과습': 'bg-[#e6eef7] text-[#446b93]',
    '오프라인': 'bg-offline-tint text-offline',
    '수집 대기': 'bg-[#efefeb] text-[#747970]'
  };
  /* ---------- 화분 꾸미기: 아이콘 + 배경색 (화분 등록 모달, 화분 상세의 이미지 모달에서 같이 써요) ---------- */
  ui.POT_ICONS = [
    ['plant', '식물'], ['pot', '화분'], ['leaf', '잎'], ['flower', '꽃'], ['cactus', '선인장'], ['tree', '나무'], ['drop', '물방울']
  ];
  ui.POT_COLORS = ['#2b8555', '#45a874', '#8a6f43', '#c27a3a', '#b85c5c', '#607b93', '#7a6a9e', '#8b6e76'];
  ui.DEFAULT_VISUAL = { icon: 'plant', color: '#2b8555', photo: null };
  /* 저장된 꾸미기 값. 없으면 null (목록에서는 상태 색 아이콘을 대신 보여줘요) */
  GL.potVisual = function (id) { return (GL.store.visuals && GL.store.visuals[id]) || null; };

  /* 화분 이미지: 사진이 있으면 사진, 없으면 색 배경 + 아이콘. size: 'sm' | 'md' | 'lg' | 'xl' */
  var POT_IMG = {
    sm: ['h-9 w-9 rounded-xl', 17], md: ['h-11 w-11 rounded-xl', 20],
    lg: ['h-12 w-12 rounded-2xl', 22], xl: ['h-24 w-24 rounded-2xl', 38]
  };
  ui.PotImage = function (o) {
    var v = o.visual || ui.DEFAULT_VISUAL;
    var sz = POT_IMG[o.size || 'md'];
    if (v.photo) return '<img src="' + esc(v.photo) + '" alt="화분 이미지" class="' + sz[0] + ' shrink-0 object-cover">';
    return '<span class="' + sz[0] + ' flex shrink-0 items-center justify-center text-white" style="background-color:' + esc(v.color) + '">' + icon(v.icon, sz[1]) + '</span>';
  };

  /* 아이콘·배경색 고르기. o.visual: 지금 값, o.iconAction / o.colorAction: 누를 때 보낼 data-action
     o.tintSelected: 고른 아이콘을 고른 배경색으로 칠해서 미리보기처럼 보여줘요 */
  ui.VisualPicker = function (o) {
    var v = o.visual || ui.DEFAULT_VISUAL;
    return (
      '<div><p class="text-[13px] font-bold text-[#526059]">아이콘</p><div class="mt-3 flex flex-wrap gap-2">' +
      ui.POT_ICONS.map(function (it) {
        var on = v.icon === it[0] && !v.photo;
        var tint = on && o.tintSelected;
        return '<button type="button" data-action="' + o.iconAction + '" data-value="' + it[0] + '" aria-label="' + it[1] + ' 아이콘" aria-pressed="' + on + '" title="' + it[1] + '" ' +
          'class="flex h-12 w-12 items-center justify-center rounded-xl border transition ' +
          (tint ? 'text-white' : on ? 'border-brand bg-[#eef3ef] text-brand' : 'border-[#e2e6e2] text-[#748079] hover:bg-[#f4f6f3]') + '"' +
          (tint ? ' style="background-color:' + esc(v.color) + ';border-color:' + esc(v.color) + '"' : '') + '>' + icon(it[0], 22) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="mt-5"><p class="text-[13px] font-bold text-[#526059]">배경색</p><div class="mt-3 flex flex-wrap gap-3">' +
      ui.POT_COLORS.map(function (c) {
        var on = v.color === c && !v.photo;
        return '<button type="button" data-action="' + o.colorAction + '" data-value="' + c + '" aria-label="배경색 ' + c + '" aria-pressed="' + on + '" ' +
          'class="h-9 w-9 rounded-full border-4 border-white shadow-sm ring-2 ' + (on ? 'ring-brand' : 'ring-[#e4e8e4]') + '" style="background-color:' + c + '"></button>';
      }).join('') + '</div></div>'
    );
  };

  ui.PlantPictogram = function (o) {
    var sm = o.size === 'sm';
    return (
      '<span class="flex shrink-0 items-center justify-center rounded-xl ' + PICTO[o.status] + ' ' + (sm ? 'h-9 w-9' : 'h-11 w-11') + '">' +
      icon('plant', sm ? 17 : 20) + '</span>'
    );
  };

  /* ---------- 필터 칩 ---------- */
  ui.FilterChips = function (o) {
    var counts = o.counts || {};
    return (
      '<div class="sensor-rail-scroll flex gap-2 overflow-x-auto pb-2">' +
      o.items.map(function (item) {
        var on = o.value === item;
        var count = counts[item] !== undefined
          ? '<span class="ml-1.5 ' + (on ? 'text-white/65' : 'text-[#6b7570]') + '">' + counts[item] + '</span>' : '';
        return (
          '<button data-action="' + o.action + '" data-value="' + esc(item) + '" ' +
          'class="whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition ' +
          (on ? 'bg-brand text-white' : 'bg-[#eef0ed] text-[#66716b] hover:bg-[#e5e9e5]') + '">' + esc(item) + count + '</button>'
        );
      }).join('') +
      '</div>'
    );
  };

  /* ---------- 24시간/7일 같은 작은 탭 ----------
     variant: 'white'(회색 카드 위) | 'gray'(흰 카드 위) */
  ui.Tabs = function (o) {
    var gray = o.variant === 'gray';
    return (
      '<div class="flex rounded-lg p-1 ' + (gray ? 'bg-[#f0f2ef]' : 'bg-white') + '">' +
      o.items.map(function (item) {
        var on = o.value === item;
        var cls = gray
          ? 'rounded-md px-3 py-1.5 text-sm font-bold ' + (on ? 'bg-white text-brand shadow-sm' : 'text-[#5f6964]')
          : 'rounded-md px-3 py-1.5 text-[13px] font-semibold 2xl:text-[13px] ' + (on ? 'bg-brand text-white' : 'text-[#5f6964]');
        return '<button data-action="' + o.action + '" data-value="' + esc(item) + '" class="whitespace-nowrap ' + cls + '">' + esc(item) + '</button>';
      }).join('') +
      '</div>'
    );
  };

  /* ---------- 화면 틀: 모든 화면이 같은 여백·최대 폭·제목 위치를 쓰도록 ----------
     { header(PageHeader HTML), body, cls } */
  ui.Page = function (o) {
    return '<div class="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-7 lg:px-10 lg:pb-12 lg:pt-8 ' + (o.cls || '') + '">' + (o.header || '') + o.body + '</div>';
  };

  /* ---------- 화면 맨 위 제목 영역 ----------
     { eyebrow, title(HTML 가능하면 titleHtml), desc, actionHtml, back: { action, label } } */
  ui.PageHeader = function (o) {
    return (
      '<header class="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div class="min-w-0">' +
      (o.back ? '<button data-action="' + o.back.action + '" class="mb-2 flex items-center gap-1 text-sm font-bold text-brand-ink hover:underline">' + '<span class="rotate-180">' + icon('chevron', 15) + '</span>' + esc(o.back.label) + '</button>' : '') +
      (o.eyebrow ? '<p class="text-sm font-semibold text-brand-ink">' + esc(o.eyebrow) + '</p>' : '') +
      '<h1 class="mt-1 text-[28px] font-bold tracking-[-0.045em] text-[#18231e] 2xl:text-[32px]">' + (o.titleHtml || esc(o.title)) + '</h1>' +
      (o.desc ? '<p class="mt-1.5 text-[15px] text-[#5f6964]">' + esc(o.desc) + '</p>' : '') + '</div>' +
      (o.actionHtml ? '<div class="flex shrink-0 flex-wrap gap-2">' + o.actionHtml + '</div>' : '') + '</header>'
    );
  };

  /* ---------- 목록 위 소제목 줄: 왼쪽 제목·설명, 오른쪽 개수 (모든 목록 화면이 같은 모양) ----------
     { title, sub, count(숫자 또는 글자), unit('개'), loading, rightHtml } */
  ui.SectionHead = function (o) {
    var right = o.loading ? ui.Skeleton('h-6 w-12 rounded-full')
      : o.count != null ? '<span class="shrink-0 rounded-full bg-[#eef0ed] px-3 py-1 text-[13px] font-bold text-[#46524c]">' + esc(o.count) + (o.unit == null ? '개' : o.unit) + '</span>' : '';
    return (
      '<div class="mb-3 flex items-end justify-between gap-3"><div class="min-w-0"><h2 class="text-lg font-bold text-[#1d2924]">' + esc(o.title) + '</h2>' +
      (o.sub ? '<p class="mt-0.5 text-sm text-[#5f6964]">' + esc(o.sub) + '</p>' : '') + '</div>' +
      '<div class="flex items-center gap-2">' + (o.rightHtml || '') + right + '</div></div>'
    );
  };

  /* ---------- 브랜드 로고 (img/logo.png) ----------
     { size: 'sm' | 'md' | 'lg', mark(true면 새싹 표시만) } */
  var LOGO_H = { sm: 'h-7', md: 'h-9', lg: 'h-12' };
  ui.Logo = function (o) {
    o = o || {};
    if (o.mark) return '<img src="img/mark.png" alt="g-log" class="' + (LOGO_H[o.size || 'md']) + ' w-auto">';
    return '<img src="img/logo.png" alt="g-log" class="' + (LOGO_H[o.size || 'md']) + ' w-auto select-none" draggable="false">';
  };

  /* 진한 초록 버튼 (제목 오른쪽 등) */
  ui.PrimaryButton = function (o) {
    return (
      '<button data-action="' + o.action + '"' + (o.disabled ? ' disabled' : '') + ' class="flex h-11 w-fit items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white transition hover:bg-brand-hover disabled:bg-[#d5dbd6] disabled:text-white/80">' +
      (o.iconHtml || '') + o.label + '</button>'
    );
  };

  /* ---------- 빈 화면 ---------- */
  /* 보조 버튼: PrimaryButton과 같은 크기, 흰 바탕 + 테두리 */
  ui.SecondaryButton = function (o) {
    return (
      '<button data-action="' + o.action + '"' + (o.disabled ? ' disabled' : '') + ' class="flex h-11 w-fit items-center gap-2 rounded-xl border border-[#d8ded9] bg-white px-4 text-sm font-bold text-[#3f4b45] transition hover:bg-[#f4f6f3]">' +
      (o.iconHtml || '') + o.label + '</button>'
    );
  };
  ui.Empty = function (o) {
    return (
      '<div class="rounded-2xl bg-[#f2f4f1] py-' + (o.py || 20) + ' text-center">' +
      (o.icon ? '<span class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#40554b]">' + icon(o.icon, 22) + '</span>' : '') +
      '<p class="' + (o.icon ? 'mt-4 ' : '') + 'text-sm font-semibold text-[#5f6b64]">' + esc(o.title) + '</p>' +
      (o.sub ? '<p class="mt-1 text-[13px] text-[#6b7570]">' + esc(o.sub) + '</p>' : '') + '</div>'
    );
  };

  /* ---------- 입력 칸 ---------- */
  ui.TextField = function (o) {
    return (
      '<label class="block"><span class="mb-2 block text-[13px] font-bold text-[#4c5952]">' + o.label + '</span>' +
      '<input value="' + esc(o.value || '') + '" data-input="' + o.input + '" placeholder="' + esc(o.placeholder || '') + '"' +
      (o.required ? ' required' : '') + (o.autofocus ? ' autofocus' : '') +
      ' class="h-12 w-full rounded-xl border border-[#dfe4df] px-4 text-sm outline-none placeholder:text-[#a3aaa6] focus:border-[#71847a] focus:ring-3 focus:ring-[#71847a]/10"></label>'
    );
  };

  /* ---------- 아바타(이름 첫 글자 동그라미) ----------
     { name, size: 'sm'|'md'|'lg'|'xl', cls } */
  var AVATAR_SIZE = { sm: 'h-8 w-8 text-[13px]', md: 'h-9 w-9 text-[13px]', lg: 'h-10 w-10 text-sm', xl: 'h-16 w-16 text-xl' };
  ui.Avatar = function (o) {
    return (
      '<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-mint font-bold text-brand-ink ' +
      (AVATAR_SIZE[o.size || 'sm'] || AVATAR_SIZE.sm) + ' ' + (o.cls || '') + '">' + esc((o.name || '?').slice(0, 1)) + '</span>'
    );
  };

  /* ---------- 작은 라벨 ----------
     { label, tone: 'neutral'|'질문'|'기록 공유'|'팁' (또는 직접 쓴 색 클래스) } */
  var TAG_TONE = {
    neutral: 'bg-[#eef1ee] font-semibold text-[#59665f]',
    '질문': 'bg-[#fdf1dc] font-bold text-[#8a672e]',
    '기록 공유': 'bg-brand-tint font-bold text-brand-ink',
    '팁': 'bg-[#e6eef7] font-bold text-[#446b93]'
  };
  ui.Tag = function (o) {
    return '<span class="rounded-md px-2 py-1 text-xs ' + (TAG_TONE[o.tone || 'neutral'] || o.tone) + '">' + esc(o.label) + '</span>';
  };

  /* ---------- 목록 한 줄 ----------
     { icon, tint(아이콘 칸 색), label, sub, value, right(HTML), action+data(누르면), chevron, pad, gap, labelCls, valueCls } 
     <ul>로 감싸려면 ui.List를 써요. */
  ui.ListRow = function (o) {
    var gap = o.gap || 'gap-3', pad = o.pad == null ? 'py-3.5' : o.pad;
    var box = o.icon
      ? '<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ' + (o.tint || 'bg-brand-tint text-brand-ink') + '">' + icon(o.icon, 18) + '</span>' : '';
    var labelCls = o.labelCls || 'text-sm text-[#3c4943]';
    var main = o.sub
      ? '<div class="min-w-0 flex-1"><p class="' + labelCls + '">' + o.label + '</p><p class="mt-0.5 text-[13px] text-[#6b7570]">' + o.sub + '</p></div>'
      : '<span class="min-w-0 flex-1 ' + labelCls + '">' + o.label + '</span>';
    var value = o.value != null ? '<span class="' + (o.valueCls || 'text-sm text-[#5f6964]') + '">' + o.value + '</span>' : '';
    var chev = o.chevron ? '<span class="text-[#b0b7b3]">' + icon('chevron', 15) + '</span>' : '';
    var inner = box + main + value + (o.right || '') + chev;
    if (o.action) {
      var data = Object.keys(o.data || {}).map(function (k) { return ' data-' + k + '="' + esc(o.data[k]) + '"'; }).join('');
      return '<li><button data-action="' + o.action + '"' + data + ' class="flex w-full items-center ' + gap + ' ' + pad + ' text-left">' + inner + '</button></li>';
    }
    return '<li class="flex items-center ' + gap + ' ' + pad + '">' + inner + '</li>';
  };

  /* 목록: { rows: [ListRow 옵션...], divide(기본 true), cls } */
  ui.List = function (o) {
    return '<ul class="' + (o.divide === false ? '' : 'divide-y divide-[#eceeeb] ') + (o.cls || '') + '">' + o.rows.map(ui.ListRow).join('') + '</ul>';
  };

  /* ---------- 접고 펼 수 있는 카드 ----------
     { title, sub(펼쳤을 때만), open, action, body } */
  ui.CollapsibleCard = function (o) {
    var head =
      '<button type="button" data-action="' + o.action + '" aria-expanded="' + !!o.open + '" class="flex w-full items-center justify-between gap-3 text-left">' +
      '<span><span class="block text-lg font-bold text-[#1d2924]">' + esc(o.title) + '</span>' +
      (o.open && o.sub ? '<span class="mt-1 block text-[13px] font-normal text-[#6b7570]">' + esc(o.sub) + '</span>' : '') + '</span>' +
      '<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f2ef] text-[#59655f] transition-transform ' + (o.open ? 'rotate-90' : '') + '">' + icon('chevron', 16) + '</span></button>';
    return ui.Card({ body: head + (o.open ? o.body : '') });
  };

  /* ---------- 막대 한 줄 ----------
     { label, value, max, valueLabel, color, labelWidth } */
  var BAR_COLS = { 64: 'grid-cols-[64px_1fr_36px]', 80: 'grid-cols-[80px_1fr_36px]', 96: 'grid-cols-[96px_1fr_44px]' }; // 클래스 이름은 통째로 적어야 CSS에 들어가요
  ui.BarRow = function (o) {
    var pct = o.max ? Math.round((o.value / o.max) * 100) : 0;
    return (
      '<li class="grid items-center gap-3 text-sm ' + (BAR_COLS[o.labelWidth] || BAR_COLS[64]) + '"><span class="text-[#3c4943]">' + esc(o.label) + '</span>' +
      '<span class="h-2 overflow-hidden rounded-full bg-[#efefef]"><span class="block h-full rounded-full" style="width:' + pct + '%;background:' + (o.color || '#3a9a67') + '"></span></span>' +
      '<span class="text-right font-bold text-[#1d2924]">' + esc(o.valueLabel != null ? o.valueLabel : o.value) + '</span></li>'
    );
  };

  /* ---------- 라벨 + 큰 값 ----------
     { label, value, size: 'md'(기본) | 'compact'(칸 나눔용), cls } */
  ui.Stat = function (o) {
    if (o.size === 'compact') {
      return (
        '<div class="px-2 first:pl-0 last:pr-0 ' + (o.cls || '') + '"><p class="whitespace-nowrap text-[13px] text-[#5f6964] 2xl:text-sm">' + esc(o.label) + '</p>' +
        '<p class="mt-2 text-base font-bold text-[#24312b] 2xl:text-xl">' + esc(o.value) + '</p></div>'
      );
    }
    return '<div class="' + (o.cls || '') + '"><p class="text-sm text-[#5f6964]">' + esc(o.label) + '</p><p class="mt-1 text-lg font-bold text-[#26322d]">' + esc(o.value) + '</p></div>';
  };

  /* 상태 요약 타일: { label, value, sub, status(건조·과습·적정·오프라인), action, value(눌렀을 때 필터 값) }
     상태마다 위쪽 색 선이 달라서 한눈에 구분돼요. 이름과 개수 사이 여백, 좁을 때 칩 숨기기는 css/input.css의 .stat-tile이 맡아요. */
  var TILE_BAR = { '건조': 'bg-[#e07a4f]', '과습': 'bg-[#4a7fc1]', '적정': 'bg-brand-bright', '오프라인': 'bg-offline' };
  ui.StatTile = function (o) {
    var tag = o.action ? 'button' : 'div';
    var act = o.action ? ' data-action="' + o.action + '" data-value="' + esc(o.filter || o.status) + '"' : '';
    return (
      '<' + tag + act + ' class="stat-tile relative overflow-hidden rounded-xl bg-white p-4 text-left transition 2xl:p-5 ' + (o.action ? 'hover:-translate-y-0.5 hover:shadow-sm' : '') + '">' +
      '<span class="absolute inset-x-0 top-0 h-1 ' + (TILE_BAR[o.status] || 'bg-offline') + '"></span>' +
      '<div class="flex items-center justify-between gap-2"><p class="stat-tile-label text-sm font-bold text-[#3f4b45]">' + esc(o.label) + '</p>' + ui.StatusChip(o.status) + '</div>' +
      '<p class="stat-tile-value text-[28px] font-bold leading-none tracking-[-0.04em] text-[#1a251f] 2xl:text-[32px]">' + esc(o.value) + '</p>' +
      (o.sub ? '<p class="mt-2 text-[13px] text-[#5f6964]">' + esc(o.sub) + '</p>' : '') + '</' + tag + '>'
    );
  };

  /* 화분 빠른 선택 카드: { pot, active, action }
     대시보드의 가로로 밀어 보는 줄(.dash-rail)에 들어가요. 남는 높이를 채우도록 위아래로 나눠요.
     위: 상태 점 + 이름 + 상태 / 가운데: 현재 수분 + 적정 범위 / 아래: 범위 막대(띠 = 적정 범위, 동그라미 = 지금 값) */
  var DOT = { '건조': 'bg-[#e07a4f]', '과습': 'bg-[#4a7fc1]', '적정': 'bg-brand-bright', '오프라인': 'bg-offline', '수집 대기': 'bg-[#a3aaa6]' };
  ui.PotSelectCard = function (o) {
    var pot = o.pot, active = o.active, offline = pot.status === '오프라인';
    var dot = DOT[pot.status] || DOT['수집 대기'];
    var clamp = function (v) { return Math.max(0, Math.min(100, v)); };
    var lo = clamp(pot.range[0]), hi = clamp(pot.range[1]);
    var bar = pot.value == null ? '' :
      '<span class="pot-pick-bar" aria-hidden="true"><span class="pot-pick-band" style="left:' + lo + '%;width:' + (hi - lo) + '%"></span>' +
      '<span class="pot-pick-mark ' + dot + '" style="left:' + clamp(pot.value) + '%"></span></span>';
    return (
      '<button data-action="' + (o.action || 'dash-select') + '" data-id="' + pot.id + '" aria-pressed="' + !!active + '" ' +
      'class="pot-pick flex min-w-0 flex-col justify-between rounded-xl border p-3 text-left transition ' +
      (active ? 'border-brand bg-brand text-white shadow-md' : 'border-[#e3e7e2] bg-white hover:border-brand-bright') + '">' +
      '<span class="flex w-full items-center gap-2"><span class="h-2.5 w-2.5 shrink-0 rounded-full ' + dot + (active ? ' ring-2 ring-white' : '') + '" aria-hidden="true"></span>' +
      '<span class="min-w-0 truncate text-sm font-bold ' + (active ? 'text-white' : 'text-[#1d2924]') + '">' + esc(pot.short || pot.name) + '</span>' +
      '<span class="ml-auto shrink-0 text-xs ' + (active ? 'text-white/80' : offline ? 'text-offline' : 'text-[#5f6964]') + '">' + esc(pot.status) + '</span></span>' +
      '<span class="flex w-full items-end justify-between gap-2"><span class="pot-pick-value ' + (active ? 'text-white' : offline ? 'text-[#9aa19d]' : 'text-[#17211d]') + '">' + (pot.value == null ? '-' : pot.value) + '<span class="pot-pick-unit">%</span></span>' +
      '<span class="shrink-0 text-xs ' + (active ? 'text-white/80' : 'text-[#6b7570]') + '">적정 ' + pot.range[0] + '–' + pot.range[1] + '%</span></span>' +
      bar + '</button>'
    );
  };

  /* 체크할 수 있는 할 일 한 줄(어두운 카드 위): { key, title, icon, done, action } */
  ui.CheckRow = function (o) {
    return (
      '<button type="button" data-action="' + (o.action || 'dash-task') + '" data-key="' + esc(o.key) + '" role="checkbox" aria-checked="' + !!o.done + '" class="flex w-full items-center gap-2.5 text-left">' +
      '<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ' + (o.done ? 'border-brand-mint bg-brand-mint text-brand' : 'border-white/70 bg-white/10 text-transparent hover:border-white') + '">' + icon('check', 14) + '</span>' +
      '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/75 2xl:h-9 2xl:w-9">' + icon(o.icon, 16) + '</span>' +
      '<span class="text-[13px] font-medium 2xl:text-sm ' + (o.done ? 'text-white/45 line-through' : 'text-white/85') + '">' + esc(o.title) + '</span></button>'
    );
  };

  /* ---------- 메뉴 ----------
     { items: [{label, path, icon}], active, variant: 'side'(데스크톱 왼쪽 사이드바) | 'bottom'(모바일 아래), badges: { 라벨: 숫자 }, collapsed(side에서 아이콘만) } */
  ui.NavMenu = function (o) {
    var bottom = o.variant === 'bottom', badges = o.badges || {};
    var links = o.items.map(function (m) {
      var on = m.label === o.active;
      var n = badges[m.label];
      if (bottom) {
        var cls = 'relative flex min-w-[58px] flex-col items-center gap-1 rounded-lg py-1.5 text-xs font-semibold ' + (on ? 'text-brand' : 'text-[#6b7570]');
        return '<a href="#' + m.path + '"' + (on ? ' aria-current="page"' : '') + ' class="' + cls + '">' + (on ? '<span class="absolute -top-2.5 h-1 w-8 rounded-full bg-brand-bright"></span>' : '') +
          '<span class="relative">' + icon(m.icon, 21) + (n ? '<span class="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-[#bc493f] ring-2 ring-white"></span>' : '') + '</span><span>' + esc(m.label) + '</span></a>';
      }
      if (o.collapsed) {
        // 접힌 사이드바: 아이콘만 보이고, 이름은 마우스를 올리면(title) / 화면 읽기 프로그램(aria-label)으로 알려줘요
        return (
          '<a href="#' + m.path + '"' + (on ? ' aria-current="page"' : '') + ' title="' + esc(m.label) + '" aria-label="' + esc(m.label) + (n ? ', 안 읽은 알림 ' + n + '개' : '') + '" class="side-link relative mx-auto flex h-12 w-12 items-center justify-center rounded-xl transition ' +
          (on ? 'bg-brand-tint text-brand' : 'text-[#7a847f] hover:bg-[#f0f3ef] hover:text-[#1d2924]') + '">' + icon(m.icon, 20) +
          (n ? '<span class="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#bc493f] ring-2 ring-white"></span>' : '') + '</a>'
        );
      }
      return (
        '<a href="#' + m.path + '"' + (on ? ' aria-current="page"' : '') + ' class="side-link relative flex h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] font-semibold transition ' +
        (on ? 'bg-brand-tint text-brand-deep' : 'text-[#4b5751] hover:bg-[#f0f3ef] hover:text-[#1d2924]') + '">' +
        '<span class="' + (on ? 'text-brand' : 'text-[#7a847f]') + '">' + icon(m.icon, 20) + '</span><span class="flex-1">' + esc(m.label) + '</span>' +
        (n ? '<span class="min-w-[22px] rounded-full bg-[#bc493f] px-1.5 py-0.5 text-center text-xs font-bold text-white" aria-label="안 읽은 알림 ' + n + '개">' + n + '</span>' : '') + '</a>'
      );
    }).join('');
    return bottom
      ? '<nav aria-label="주 메뉴" class="fixed inset-x-0 bottom-0 z-40 flex h-[76px] items-start justify-around border-t border-[#e1e5e0] bg-white/95 px-1 pt-2 backdrop-blur lg:hidden">' + links + '</nav>'
      : '<nav aria-label="주 메뉴" class="flex flex-col gap-1">' + links + '</nav>';
  };

  /* ---------- 커뮤니티 글 ----------
     { post, variant: 'feed'(본문·그래프까지 다 보여줌) | 'row'(표 한 줄) | 'compact'(모바일 작은 카드), timeAgo }
     feed에서 누르는 동작 이름은 openAction / likeAction / shareAction 으로 바꿀 수 있어요. */
  /* 글 본문: 접혀 있으면 3줄까지만 보이고, 사진·그래프는 "첨부" 표시만 남겨요. 펼치면 전부 보여요.
     o.expanded(true/false), o.toggleAction(접기·펼치기 동작 이름) */
  function bodyBlock(p, o) {
    var long = (p.body || '').length > 120 || /\n/.test(p.body || '');
    var hasMedia = !!(p.photo || p.attach);
    var foldable = o.toggleAction && (long || hasMedia);
    var open = !foldable || o.expanded;
    var html = '<p class="mt-2 whitespace-pre-line text-[15px] leading-7 text-[#3f4b45] ' + (open ? '' : 'clamp-3') + '">' + esc(p.body) + '</p>';
    if (open) {
      html += (p.photo ? '<img src="' + esc(p.photo) + '" alt="첨부 사진" class="mt-4 max-h-[380px] w-full rounded-2xl object-cover">' : '') +
        (p.attach ? '<div class="mt-4">' + GL.chart.snapshot(p.attach) + '</div>' : '');
    }
    if (foldable) {
      var chips = open ? '' :
        (p.attach ? '<span class="flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-ink">' + icon('chart', 13) + '그래프 첨부</span>' : '') +
        (p.photo ? '<span class="flex items-center gap-1 rounded-full bg-[#eef0ed] px-2.5 py-1 text-xs font-bold text-[#4b5751]">' + icon('image', 13) + '사진 첨부</span>' : '');
      html += '<div class="mt-2 flex flex-wrap items-center gap-2">' + chips +
        '<button data-action="' + o.toggleAction + '" data-id="' + esc(p.id) + '" aria-expanded="' + !!open + '" class="flex items-center gap-1 text-sm font-bold text-brand-ink hover:underline">' +
        (open ? '접기' : '더 보기') + '<span class="' + (open ? '-rotate-90' : 'rotate-90') + '">' + icon('chevron', 14) + '</span></button></div>';
    }
    return html;
  }

  ui.PostItem = function (o) {
    var p = o.post, when = esc(GL.timeAgo(p.at));
    var openA = o.openAction || 'community-open', likeA = o.likeAction || 'feed-like', shareA = o.shareAction || 'post-kakao';
    var open = ' data-action="' + openA + '" data-id="' + esc(p.id) + '"';
    var reaction = '공감 ' + (p.likes || 0) + ' · 댓글 ' + (p.comments || []).length;
    if (o.variant === 'compact') {
      return (
        '<article' + open + ' class="cursor-pointer rounded-xl bg-white p-[18px]"><div class="flex items-center justify-between gap-3">' + ui.Tag({ label: p.category }) +
        '<span class="text-xs text-[#6b7570]">' + when + '</span></div>' +
        '<h4 class="mt-2.5 text-sm font-bold leading-5 text-[#26322d]">' + esc(p.title) + '</h4>' +
        '<p class="mt-1.5 text-[13px] text-[#68736d]">' + esc(p.author) + ' · ' + reaction + '</p></article>'
      );
    }
    if (o.variant === 'row') {
      return (
        '<tr' + open + ' class="cursor-pointer border-b border-[#f0f2ef] last:border-0 hover:bg-[#fafbf9]"><td class="py-3.5">' + ui.Tag({ label: p.category }) + '</td>' +
        '<td class="max-w-[280px] truncate py-3.5 text-[13px] font-semibold text-[#26322d] 2xl:text-sm">' + esc(p.title) + '</td>' +
        '<td class="py-3.5 text-[13px] text-[#68736d] 2xl:text-[13px]">' + esc(p.author) + '</td>' +
        '<td class="py-3.5 text-[13px] text-[#68736d] 2xl:text-[13px]">' + reaction + '</td>' +
        '<td class="py-3.5 text-right text-[13px] text-[#6b7570] 2xl:text-[13px]">' + when + '</td></tr>'
      );
    }
    return (
      '<article class="py-6 first:pt-0">' +
      '<div class="flex items-center gap-3">' + ui.Avatar({ name: p.author, size: 'lg' }) +
      '<div class="min-w-0 flex-1"><p class="text-sm font-bold text-[#334039]">' + esc(p.author) + '</p>' +
      '<p class="text-[13px] text-[#6b7570]">' + (p.crop ? esc(p.crop) + ' · ' : '') + when + '</p></div>' + ui.Tag({ label: p.category, tone: p.category }) + '</div>' +
      '<h3' + open + ' class="mt-4 cursor-pointer text-lg font-bold leading-7 tracking-[-0.02em] text-[#1d2924] hover:underline">' + esc(p.title) + '</h3>' +
      bodyBlock(p, o) +
      '<div class="mt-4 flex items-center gap-1 text-sm text-[#68736d]">' +
      '<button data-action="' + likeA + '" data-id="' + esc(p.id) + '" aria-pressed="' + !!p.liked + '" class="flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold transition hover:bg-[#f0f2ef] ' + (p.liked ? 'text-[#bc493f]' : '') + '">' + icon('heart', 17) + '공감 ' + (p.likes || 0) + '</button>' +
      '<button' + open + ' class="flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold hover:bg-[#f0f2ef]">' + icon('comment', 17) + '댓글 ' + (p.comments || []).length + '</button>' +
      '<button data-action="' + shareA + '" class="flex h-10 items-center gap-1.5 rounded-full px-3 font-semibold hover:bg-[#f0f2ef]">' + icon('share', 17) + '카카오톡 공유</button></div></article>'
    );
  };

  /* ---------- 분류 고르기(세그먼트) ----------
     { legend, items, value, action } 누르면 data-value로 알려줘요 */
  var SEG_COLS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' }; // 클래스 이름은 통째로 적어야 CSS에 들어가요
  ui.Segmented = function (o) {
    return (
      '<fieldset class="' + (o.cls || 'mt-6') + '"><legend class="text-sm font-bold text-[#45524b]">' + esc(o.legend) + '</legend><div class="mt-3 grid ' + (SEG_COLS[o.items.length] || 'grid-cols-3') + ' rounded-xl bg-[#eef0ed] p-1">' +
      o.items.map(function (c) {
        return '<button type="button" data-action="' + o.action + '" data-value="' + esc(c) + '" class="rounded-lg py-3 text-sm font-bold transition ' + (o.value === c ? 'bg-white text-brand shadow-sm' : 'text-[#68736d]') + '">' + esc(c) + '</button>';
      }).join('') + '</div></fieldset>'
    );
  };

  /* ---------- 입력 칸(라벨 포함) ----------
     { type: 'input'|'textarea'|'select', label, optional, name(data-input/data-change 이름), value, placeholder, required, maxlength, rows, options: [[값, 글자]], hint } */
  var FIELD = 'w-full rounded-xl border border-[#d8ded9] px-4 text-sm outline-none placeholder:text-[#a0a7a3] focus:border-[#789087] focus:ring-3 focus:ring-[#789087]/10';
  ui.Field = function (o) {
    var type = o.type || 'input', control;
    var req = o.required ? ' required' : '';
    if (type === 'textarea') {
      control = '<textarea data-input="' + o.name + '"' + req + ' rows="' + (o.rows || 6) + '" placeholder="' + esc(o.placeholder || '') + '" class="resize-y py-3.5 leading-6 ' + FIELD + '">' + esc(o.value) + '</textarea>';
    } else if (type === 'select') {
      control = '<select data-change="' + o.name + '" class="h-12 w-full rounded-xl border border-[#d8ded9] bg-white px-4 text-sm font-semibold text-[#334039] outline-none focus:border-[#789087]">' +
        o.options.map(function (op) { return '<option value="' + esc(op[0]) + '"' + (o.value === op[0] ? ' selected' : '') + '>' + esc(op[1]) + '</option>'; }).join('') + '</select>';
    } else {
      control = '<input value="' + esc(o.value) + '" data-input="' + o.name + '"' + req + (o.maxlength ? ' maxlength="' + o.maxlength + '"' : '') + ' placeholder="' + esc(o.placeholder || '') + '" class="' + (o.tall ? 'h-13 py-3.5' : 'h-12') + ' ' + FIELD + '">';
    }
    return (
      '<label class="' + (o.cls || 'mt-5') + ' block"><span class="mb-2 block text-sm font-bold text-[#45524b]">' + esc(o.label) +
      (o.optional ? ' <span class="font-medium text-[#6b7570]">(선택)</span>' : '') + '</span>' + control +
      (o.hint ? '<p class="mt-2 text-[13px] leading-5 text-[#5f6964]">' + esc(o.hint) + '</p>' : '') + '</label>'
    );
  };

  /* ---------- 사진 고르기 ----------
     { label, photo(미리보기 주소), changeName, clearAction } */
  ui.PhotoPicker = function (o) {
    var body = o.photo
      ? '<div class="relative mt-3 overflow-hidden rounded-2xl bg-[#f3f5f2]"><img src="' + esc(o.photo) + '" alt="첨부 사진 미리보기" class="h-52 w-full object-cover">' +
        '<button type="button" data-action="' + o.clearAction + '" aria-label="첨부 사진 제거" class="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#59655f] shadow-sm">' + icon('close', 16) + '</button></div>'
      : '<label class="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#d9dfda] bg-[#fafbf9] px-5 py-5 text-sm font-bold text-[#4d5b53] hover:border-[#a9b5ae]">' +
        icon('plus', 17) + '사진 선택<input type="file" accept="image/*" class="sr-only" data-change="' + o.changeName + '"></label>';
    return '<div class="mt-5"><p class="text-sm font-bold text-[#45524b]">' + esc(o.label || '사진 첨부') + (o.optional ? ' <span class="font-medium text-[#6b7570]">(선택)</span>' : '') + '</p>' + body + '</div>';
  };

  /* ---------- 모달 아래 버튼 줄: { cancelLabel, submitLabel } ---------- */
  ui.FormActions = function (o) {
    return (
      '<div class="mt-7 flex justify-end gap-3"><button type="button" data-action="modal-close" class="h-12 rounded-xl bg-[#f0f2ef] px-6 text-sm font-bold text-[#536159]">' + esc(o.cancelLabel || '취소') + '</button>' +
      '<button type="submit" class="h-12 rounded-xl bg-brand px-7 text-sm font-bold text-white hover:bg-brand-hover">' + esc(o.submitLabel || '확인') + '</button></div>'
    );
  };

  /* ---------- 모달 ----------
     GL.modal.open({ html }) 로 열고 GL.modal.close() 로 닫아요. 바깥 어두운 곳을 누르거나 Esc로도 닫혀요.
     바깥 틀(어두운 배경)은 GL.ui.ModalShell, 안쪽 내용은 각 화면에서 만들어요. */
  ui.ModalShell = function (o) {
    return (
      '<div class="fixed inset-0 z-50 flex items-center justify-center ' + (o.bg || 'bg-[#17211d]/35') + ' p-4 backdrop-blur-sm" ' +
      'role="dialog" aria-modal="true" aria-labelledby="' + o.labelledby + '" data-modal-backdrop>' + o.body + '</div>'
    );
  };

  ui.ModalClose = function (o) {
    var size = (o && o.size) || 'sm';
    return (
      '<button type="button" data-action="modal-close" aria-label="닫기" class="flex ' +
      (size === 'lg' ? 'h-11 w-11 bg-[#f0f2ef] text-[#67716c]' : 'h-9 w-9 bg-[#f1f3f0] text-[#66716b]') + ' items-center justify-center rounded-full">' +
      icon('close', size === 'lg' ? 19 : 17) + '</button>'
    );
  };

  GL.modal = {
    root: null,
    onClose: null,
    isOpen: function () { return !!(this.root && this.root.innerHTML); },
    open: function (html, onClose) {
      this.root = this.root || document.getElementById('modal-root');
      this.onClose = onClose || null;
      this.root.innerHTML = html;
      document.body.classList.add('overflow-hidden');
    },
    /* 내용만 새로 그려요 (단계가 바뀔 때 등) */
    set: function (html) {
      if (this.isOpen()) this.root.innerHTML = html;
    },
    close: function () {
      if (!this.isOpen()) return;
      this.root.innerHTML = '';
      document.body.classList.remove('overflow-hidden');
      var cb = this.onClose;
      this.onClose = null;
      if (cb) cb();
    }
  };

  /* ---------- 토스트 ---------- */
  var toastTimer;
  GL.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('opacity-0', 'translate-y-2'); }, 2200);
  };
})();
