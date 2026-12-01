/* 그래프 (SVG를 문자열로 만들어요. 외부 라이브러리 없음)
   data 값은 모두 0~100(%) 수분값 배열이에요. */
(function () {
  'use strict';

  var GL = (window.GL = window.GL || {});
  var esc = GL.esc;
  var ui = GL.ui;

  var chart = (GL.chart = {});

  /* 점: 그래프 SVG는 가로세로가 늘어나서 <circle>이 타원이 돼요. 길이 0인 둥근 선으로 그리면 늘어나도 항상 동그래요. d = 지름(px) */
  function dot(cx, cy, d, color) {
    return '<path d="M' + cx + ' ' + cy + 'h0.01" fill="none" stroke="' + color + '" stroke-width="' + d + '" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
  }

  function pointsOf(data, x, y) {
    return data.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
  }

  /* ---------- 공통 선 그래프 ----------
     글자는 SVG 밖(HTML)에 두어서 그래프가 늘어나도 찌그러지지 않아요.
     o: { data[], range:[하한, 상한], xLabels[], ticks(Y축 %), heightCls, color, area(선 아래 채우기), faded(오프라인), ariaLabel, bandLabel, dotSize } */
  var LINE = '#588157';
  function lineChart(o) {
    var data = o.data || [];
    var W = 760, H = 240, PAD = 10;
    var x = function (i) { return PAD + (i * (W - PAD * 2)) / Math.max(1, data.length - 1); };
    var y = function (v) { return PAD + ((100 - v) / 100) * (H - PAD * 2); };
    var pct = function (v) { return (y(v) / H) * 100; };
    var color = o.faded ? '#9aa19d' : (o.color || LINE);
    var lo = o.range[0], hi = o.range[1];
    var ticks = o.ticks || [0, 25, 50, 75, 100];
    var pts = pointsOf(data, x, y);

    var grid = ticks.map(function (v) {
      return '<line x1="0" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (v === 0 || v === 100 ? '#dbd7cc' : '#e9ece8') + '" stroke-dasharray="' + (v === 0 || v === 100 ? '' : '4 6') + '" vector-effect="non-scaling-stroke"/>';
    }).join('');
    var band =
      '<rect x="0" y="' + y(hi) + '" width="' + W + '" height="' + (y(lo) - y(hi)) + '" fill="' + (o.faded ? '#eceeed' : '#d9e0d0') + '"/>' +
      [hi, lo].map(function (v) { return '<line x1="0" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (o.faded ? '#c3c8c5' : '#588157') + '" stroke-width="1.5" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/>'; }).join('');
    var area = o.area && data.length
      ? '<polygon points="' + x(0) + ',' + (H - PAD) + ' ' + pts + ' ' + x(data.length - 1) + ',' + (H - PAD) + '" fill="url(#areaFill' + o.id + ')"/>' +
        '<defs><linearGradient id="areaFill' + o.id + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + color + '" stop-opacity=".2"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>'
      : '';
    var size = o.dotSize || 7;
    var dots = (o.allDots === false ? [data.length - 1] : data.map(function (_, i) { return i; })).map(function (i) {
      return dot(x(i), y(data[i]), i === data.length - 1 ? size + 4 : size, color);
    }).join('');

    var yLabels = ticks.map(function (v) {
      return '<span class="absolute right-2 -translate-y-1/2 text-[13px] font-medium tabular-nums text-[#6b7570]" style="top:' + pct(v) + '%">' + v + '%</span>';
    }).join('');
    var bandTag = o.bandLabel === false ? '' :
      '<span class="absolute right-2 -translate-y-[calc(100%+4px)] rounded-md bg-white/90 px-2 py-0.5 text-xs font-bold ' + (o.faded ? 'text-[#7d8481]' : 'text-brand-ink') + '" style="top:' + pct(hi) + '%">적정 ' + lo + '–' + hi + '%</span>';

    return (
      '<div class="grid grid-cols-[48px_minmax(0,1fr)]">' +
      '<div class="relative ' + o.heightCls + '" aria-hidden="true">' + yLabels + '</div>' +
      '<div class="relative ' + o.heightCls + '">' +
      '<svg class="h-full w-full overflow-visible ' + (o.faded ? 'opacity-70' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(o.ariaLabel || '수분 그래프') + '">' +
      band + grid + area +
      '<polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      dots + '</svg>' + bandTag + '</div>' +
      '<div></div><div class="mt-2 flex justify-between text-[13px] text-[#6b7570]">' + o.xLabels.map(function (l, i) { return '<span' + (i % 2 ? ' class="max-sm:hidden"' : '') + '>' + esc(l) + '</span>'; }).join('') + '</div></div>'
    );
  }

  /* 대시보드의 수분 변화 그래프. pot: { name, status, range, hourly, weekly }, period: '24시간' | '7일' */
  /* opts: { heightCls(그래프 높이), legend(false면 아래 범례를 숨겨요 — 적정 범위는 그래프 안에도 적혀 있어요) } */
  chart.trend = function (pot, period, opts) {
    opts = opts || {};
    var offline = pot.status === '오프라인';
    return (
      '<div class="mt-5">' + lineChart({
        id: 'trend', data: period === '24시간' ? pot.hourly : pot.weekly, range: pot.range, area: true, faded: offline,
        heightCls: opts.heightCls || 'h-[240px] 2xl:h-[280px]', ariaLabel: pot.name + ' 수분 추이', dotSize: 7,
        xLabels: period === '24시간' ? ['24시간 전', '18시간 전', '12시간 전', '6시간 전', offline ? '3시간 전' : '지금'] : ['7일 전', '5일 전', '3일 전', '어제', '오늘']
      }) +
      (opts.legend === false ? '' :
      '<div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#4f5b55]">' +
      '<span class="flex items-center gap-2"><span class="h-3.5 w-6 rounded-sm border-y-2 border-dashed border-brand-bright bg-brand-band"></span>적정 범위 ' + pot.range[0] + '–' + pot.range[1] + '%</span>' +
      '<span class="flex items-center gap-2"><span class="h-[3px] w-6 rounded-full ' + (offline ? 'bg-[#9aa19d]' : 'bg-[#588157]') + '"></span>측정값(%)</span></div>') + '</div>'
    );
  };

  chart.trendSkeleton = function () {
    return (
      '<div class="rounded-2xl border border-[#e4e1d9] bg-white p-5 sm:p-6"><div class="flex justify-between"><div>' +
      ui.Skeleton('h-5 w-36') + ui.Skeleton('mt-3 h-8 w-20') + '</div>' + ui.Skeleton('h-9 w-28 rounded-xl') + '</div>' +
      ui.Skeleton('mt-8 h-[240px] w-full rounded-xl 2xl:h-[280px]') + '</div>'
    );
  };

  /* 화분 카드 안의 작은 선 그래프 */
  chart.sparkline = function (data, offline) {
    var width = 180, height = 48;
    var min = Math.min.apply(null, data) - 4;
    var max = Math.max.apply(null, data) + 4;
    var x = function (i) { return (i * width) / Math.max(1, data.length - 1); };
    var y = function (v) { return height - ((v - min) / (max - min)) * height; };
    var dots = data.map(function (v, i) {
      return dot(x(i), y(v), i === data.length - 1 ? 8 : 5, '#588157');
    }).join('');
    return (
      '<svg class="h-12 w-full ' + (offline ? 'opacity-35 grayscale' : '') + '" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="최근 24시간 수분 변화">' +
      '<polyline points="' + pointsOf(data, x, y) + '" fill="none" stroke="#2b6431" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' + dots + '</svg>'
    );
  };

  /* 화분 상세의 측정 이력 그래프.
     pot: { name, status, value, hourly } / opts: { period, lower, upper, heightCls } */
  chart.history = function (pot, opts) {
    var period = opts.period;
    var lower = opts.lower == null ? 35 : opts.lower;
    var upper = opts.upper == null ? 80 : opts.upper;

    if (pot.status === '수집 대기') {
      return (
        '<div class="flex ' + (opts.heightCls || 'h-[270px]') + ' flex-col items-center justify-center rounded-xl bg-[#faf9f7] text-center">' +
        '<span class="h-5 w-5 animate-spin rounded-full border-2 border-[#bcc5bf] border-t-brand"></span>' +
        '<p class="mt-3 text-sm font-semibold text-[#5d6962]">첫 측정값을 기다리고 있어요.</p></div>'
      );
    }

    // 7일 값이 없으면 예시 값으로 채워요. 서버가 weekly를 주면 그 값을 써요.
    var fallback = [52, 55, 51, 57, 54, 58, pot.value == null ? 50 : pot.value];
    return lineChart({
      id: 'history', data: period === '24시간' ? (pot.hourly || []) : (pot.weekly || fallback), range: [lower, upper],
      faded: pot.status === '오프라인', heightCls: opts.heightCls || 'h-[260px] 2xl:h-[300px]', ariaLabel: pot.name + ' 측정 이력',
      xLabels: period === '24시간' ? ['24시간 전', '18시간 전', '12시간 전', '6시간 전', '지금'] : ['7일 전', '5일 전', '3일 전', '어제', '오늘']
    });
  };

  /* 커뮤니티 글에 붙는 고정 그래프. attach: { label, period, points[], lower, upper } */
  chart.snapshot = function (a) {
    var data = a.points || [];
    if (!data.length) return '';
    return (
      '<figure class="rounded-2xl bg-[#faf9f7] p-4 sm:p-5"><figcaption class="mb-3 flex items-center justify-between gap-3 text-sm font-bold text-[#3f4b45]"><span>' + esc(a.label || '수분 그래프') + '</span>' +
      '<span class="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#5f6964]">올린 시점에 고정</span></figcaption>' +
      lineChart({
        id: 'snap', data: data, range: [a.lower, a.upper], ticks: [0, 50, 100], heightCls: 'h-[180px]', allDots: false, dotSize: 7, ariaLabel: '첨부한 수분 그래프',
        xLabels: a.period === '7일' ? ['7일 전', '5일 전', '3일 전', '어제', '오늘'] : ['24시간 전', '18시간 전', '12시간 전', '6시간 전', '올린 시점']
      }) + '</figure>'
    );
  };
})();
