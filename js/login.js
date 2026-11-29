/* 로그인 화면 (랜딩 포함)
   첫 화면: 잎사귀 사진 + 로고, 제목, 카카오/이메일 로그인 버튼
   아래로 내리면: '이런 적 있으셨나요?' → 센서 그래프 소개 → 커뮤니티 소개 → '지금 시작하세요'
   이메일 로그인, 회원가입, 아이디·비밀번호 찾기는 창(모달)으로 열어요. 시연용이라 형식만 검사해요.
   스타일은 css/login.css에 있어요.

   app.js에서 이렇게 불러요.
     GL.loginScreen.mount(document.getElementById('login'), onLogin)   // 그리기
     GL.loginScreen.unmount()                                          // 로그인한 뒤 정리 */
(function () {
  'use strict';

  var GL = window.GL;
  var esc = GL.esc;

  /* 로그인 화면 전용 아이콘 (선 굵기 1.8) */
  var STROKE = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    kakao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.9 4 3 7.2 3 11.1c0 2.5 1.6 4.7 4.1 5.9l-.9 3.4c-.1.3.3.6.6.4l4-2.6c.4 0 .8.1 1.2.1 5.1 0 9-3.2 9-7.2S17.1 4 12 4z" fill="#191919"/></svg>',
    send: '<path d="M4 11.5 20 4l-6.5 16-2.5-6.5z"/><path d="M11 13.5 20 4"/>',
    chevron: '<svg viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>',
    drop: '<path d="M12 3.5c3.6 4.3 5.5 7.6 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.6 1.9-5.9 5.5-10.2z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    waves: '<path d="M3 9c2 0 2-1.5 4.5-1.5S9.5 9 12 9s2-1.5 4.5-1.5S18.5 9 21 9"/><path d="M3 14c2 0 2-1.5 4.5-1.5S9.5 14 12 14s2-1.5 4.5-1.5S18.5 14 21 14"/><path d="M3 19c2 0 2-1.5 4.5-1.5S9.5 19 12 19s2-1.5 4.5-1.5S18.5 19 21 19"/>',
    chat: '<path d="M4 5.5h12a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H9l-4 3.5V15.5H4A1.5 1.5 0 0 1 2.5 14V7A1.5 1.5 0 0 1 4 5.5z"/><path d="M17.5 9H20a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5h-1V21l-3.2-2.5H11"/>',
    leaf: '<path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z"/><path d="M5 19l7.5-7.5"/>',
    tomato: '<circle cx="12" cy="13.5" r="7"/><path d="M8.5 7.5 12 9l3.5-1.5M12 9V4.5"/>',
    bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z"/><path d="M10 21.5h4"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    comment: '<path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-8l-5 4v-4H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  function ic(name) {
    var s = ICONS[name];
    return s.indexOf('<svg') === 0 ? s : '<svg viewBox="0 0 24 24" aria-hidden="true" ' + STROKE + '>' + s + '</svg>';
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- 화면 HTML ---------- */
  function loginButtons() {
    return (
      '<button class="kakao-btn" type="button" data-login="kakao">' + ic('kakao') + '<span>카카오로 시작하기</span></button>' +
      '<button class="email-open" type="button" data-login="email" aria-haspopup="dialog">' + ic('send') + '이메일로 로그인</button>'
    );
  }

  function pain(icon, title, text) {
    return '<li><span class="pain-ico">' + ic(icon) + '</span><b>' + title + '</b><p>' + text + '</p></li>';
  }

  function html() {
    return (
      '<nav class="login-dots" id="loginDots" aria-label="소개 구역"></nav>' +

      '<div class="login-hero" id="landingHero">' +
        '<section class="login-art" aria-hidden="true"></section>' +
        '<section class="login-panel"><div class="login-box">' +
          '<img class="login-logo" src="img/logo.png" alt="g-log">' +
          '<div class="login-copy"><h1>물주기<br>감이 아닌 숫자로</h1></div>' +
          loginButtons() +
        '</div></section>' +
        '<a class="scroll-cue" href="#landingPain" data-scroll="landingPain"><span class="cue-label">서비스 둘러보기</span>' +
          '<span class="cue-arrows" aria-hidden="true"><span>' + ic('chevron') + '</span><span>' + ic('chevron') + '</span></span></a>' +
      '</div>' +

      '<section class="landing-sec pain" id="landingPain" aria-labelledby="lpTitle"><div class="pain-inner">' +
        '<h2 id="lpTitle">이런 적 있으셨나요?</h2>' +
        '<ul class="pain-list">' +
          pain('drop', '“물을 줬던가?”', '며칠 전에 줬는지 어제 줬는지 기억이 안 나서, 또 줘도 되는지 망설였어요.') +
          pain('clock', '“며칠 비웠더니 말라 있었어요”', '여행이나 출장에서 돌아오니 잎이 축 처져 있었어요.') +
          pain('waves', '“겉흙은 말랐는데 속은 젖어 있었어요”', '겉만 보고 물을 줬다가 과습으로 뿌리가 상했어요.') +
          pain('chat', '“다른 사람은 어떻게 키울까?”', '같은 작물을 키우는 사람의 물주기 간격이 궁금했어요.') +
        '</ul>' +
        '<p class="pain-answer">g-log는 흙 속 수분을 센서로 재서, <b>물 줄 때를 숫자와 그래프로</b> 알려 드려요.</p>' +
      '</div></section>' +

      '<section class="landing-sec" id="landingGraph" aria-labelledby="lgTitle"><div class="landing-inner">' +
        '<div class="landing-text"><span class="landing-kicker">센서 그래프</span><h2 id="lgTitle">흙이 마르는 흐름을<br>그래프로 확인해요</h2></div>' +
        '<div class="landing-visual" aria-hidden="true">' +
          '<div class="la-card">' +
            '<div class="la-top"><span class="chip s-dry">건조</span><span>적정량 30% 미만 3회 연속</span></div>' +
            '<div class="la-head"><b>지금 물을 주는 게<br>좋아요</b><strong>24<small>%</small></strong></div>' +
            '<div class="la-plot" id="landingPlot"></div>' +
            '<p class="la-cap">최근 48시간 · 적정량 30~80%</p>' +
            '<div class="la-stats">' +
              '<div><span>마지막 급수</span><b>1일 전</b></div>' +
              '<div><span>물주기 간격</span><b>평균 1.2일</b></div>' +
              '<div><span>적정량 만족</span><b>7일 중 86%</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="lf-card lf-plant lf-a"><span class="plant-av av-green">' + ic('leaf') + '</span><div><span>거실 몬스테라</span><b>63%</b></div><i class="s-ok">적정</i></div>' +
          '<div class="lf-card lf-plant lf-b"><span class="plant-av av-peach">' + ic('tomato') + '</span><div><span>방울토마토 텃밭</span><b>91%</b></div><i class="s-wet">과습</i></div>' +
          '<div class="lf-card lf-alert lf-c"><span class="lf-bell">' + ic('bell') + '</span><div><b>베란다 바질 · 건조</b><span>수분이 적정량 30% 아래로 3번 연속 측정됐어요</span></div></div>' +
        '</div>' +
      '</div></section>' +

      '<section class="landing-sec alt" id="landingCommunity" aria-labelledby="lcTitle"><div class="landing-inner reverse">' +
        '<div class="landing-text"><span class="landing-kicker">커뮤니티</span><h2 id="lcTitle">같은 작물을 키우는 사람과<br>그래프로 이야기해요</h2></div>' +
        '<div class="landing-visual" aria-hidden="true">' +
          '<article class="lc-post">' +
            '<header class="post-head"><span class="p-avatar">바</span><div class="p-who"><b>바질집사</b><span>바질 · 2시간 전</span></div><span class="cat">질문</span></header>' +
            '<b class="lc-title">물 준 다음 날이면 지표가 30 아래로 떨어져요</b>' +
            '<p class="lc-body">베란다 남향이고 원예용 상토를 써요. 아침에 물을 주면 다음 날 저녁쯤 건조 경보가 떠요.</p>' +
            '<div class="lc-chart"><span class="pc-plot" id="landingPostPlot"></span><span class="pc-cap">24시간 · 적정량 30~80%</span></div>' +
            '<footer class="post-foot"><span class="react">' + ic('heart') + '공감 12</span><span class="react">' + ic('comment') + '댓글 4</span></footer>' +
          '</article>' +
          '<div class="lc-comments">' +
            '<div class="lc-comment"><span class="p-avatar">허</span><div class="lc-bubble"><b>허브정원 <small>1시간 전</small></b><p>저도 작은 토분에서 그랬어요. 한 치수 큰 화분으로 옮기니 하루 반 정도 버티더라고요.</p></div></div>' +
            '<div class="lc-comment"><span class="p-avatar">초</span><div class="lc-bubble"><b>초록손 <small>40분 전</small></b><p>그래프를 보니 물 준 직후에 72%까지밖에 안 올라가요. 받침으로 물이 나올 때까지 듬뿍 줘 보세요.</p></div></div>' +
          '</div>' +
        '</div>' +
      '</div></section>' +

      '<section class="landing-cta" id="landingStart" aria-labelledby="ctaTitle"><div class="cta-inner">' +
        '<span class="landing-kicker on-dark">지금 시작하세요</span>' +
        '<h2 id="ctaTitle">오늘부터 물 줄 때를<br>놓치지 마세요</h2>' +
        '<div class="cta-buttons">' + loginButtons() + '</div>' +
      '</div></section>' +

      '<div class="modal-layer" id="loginModalLayer" hidden><div class="modal" id="loginModal" role="dialog" aria-modal="true" aria-labelledby="loginModalTitle"></div></div>'
    );
  }

  /* ---------- 예시 그래프 ----------
     축이 있는 그래프는 0~100 전체를, 작은 그래프는 값과 적정 범위가 보이는 구간만 그려요. */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  function drawPlot(host, o) {
    host.innerHTML = '';
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    var lo = 0, hi = 100;
    if (!o.axis) {
      lo = o.lower; hi = o.upper;
      o.points.forEach(function (p) { lo = Math.min(lo, p.v); hi = Math.max(hi, p.v); });
      var padV = (hi - lo) * 0.08;
      lo = Math.max(0, lo - padV); hi = Math.min(100, hi + padV);
    }
    var from = o.now - o.span, pad = o.pad;
    function x(t) { return pad.left + ((t - from) / o.span) * (w - pad.left - pad.right); }
    function y(v) { return pad.top + (1 - (v - lo) / (hi - lo)) * (h - pad.top - pad.bottom); }
    var x0 = pad.left, x1 = w - pad.right;

    var svg = svgEl('svg', { class: 'chart-svg', viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden': 'true' });
    var labels = document.createElement('div');
    labels.className = 'chart-labels';

    if (o.axis) {
      var grid = svgEl('g', { class: 'chart-grid' });
      [0, 50, 100].forEach(function (v) {
        grid.appendChild(svgEl('line', { x1: x0, x2: x1, y1: y(v), y2: y(v) }));
        labels.insertAdjacentHTML('beforeend', '<span class="y-label" style="top:' + y(v) + 'px">' + v + '%</span>');
      });
      svg.appendChild(grid);
      var ticks = 6;
      for (var i = 0; i <= ticks; i++) {
        var t = from + (o.span * i) / ticks, d = new Date(t);
        var cls = 'x-label' + (i === 0 ? ' first' : i === ticks ? ' last' : '');
        labels.insertAdjacentHTML('beforeend', '<span class="' + cls + '" style="left:' + x(t) + 'px">' + two(d.getHours()) + ':' + two(d.getMinutes()) + '</span>');
      }
    }

    var yU = y(o.upper), yL = y(o.lower);
    svg.appendChild(svgEl('rect', { class: 'chart-band', x: x0, y: yU, width: Math.max(0, x1 - x0), height: Math.max(0, yL - yU) }));
    (o.waterings || []).forEach(function (t) {
      svg.appendChild(svgEl('line', { class: 'chart-water', x1: x(t), x2: x(t), y1: pad.top, y2: h - pad.bottom }));
    });
    [yU, yL].forEach(function (yy) { svg.appendChild(svgEl('line', { class: 'chart-limit', x1: x0, x2: x1, y1: yy, y2: yy })); });

    var d = o.points.map(function (p, i) { return (i ? 'L' : 'M') + x(p.t).toFixed(1) + ' ' + y(p.v).toFixed(1); }).join('');
    svg.appendChild(svgEl('path', { class: 'chart-line', d: d }));
    o.points.forEach(function (p) {
      var out = p.v < o.lower || p.v > o.upper;
      svg.appendChild(svgEl('circle', { class: 'chart-mark' + (out ? ' out' : ''), cx: x(p.t).toFixed(1), cy: y(p.v).toFixed(1), r: 2.6 }));
    });

    host.appendChild(svg);
    host.appendChild(labels);
    var last = o.points[o.points.length - 1];
    var dot = document.createElement('span');
    dot.className = 'chart-dot' + (last.v < o.lower || last.v > o.upper ? ' out' : '');
    dot.style.left = x(last.t) + 'px';
    dot.style.top = y(last.v) + 'px';
    host.appendChild(dot);
  }

  function drawLanding(root) {
    var now = Date.now(), H = 3600000;
    // 30시간 전에 물을 줘서 74%로 오른 뒤, 지금은 적정량 최소(30%) 아래로 내려온 모습
    var pts = [[48, 58], [40, 47], [31, 35], [30, 74], [20, 57], [10, 40], [0, 24]].map(function (p) { return { t: now - p[0] * H, v: p[1] }; });
    drawPlot(root.querySelector('#landingPlot'), { points: pts, lower: 30, upper: 80, span: 48 * H, now: now, axis: true, waterings: [now - 30 * H], pad: { top: 10, right: 8, bottom: 22, left: 32 } });
    var post = [[24, 64], [20, 58], [16, 51], [12, 45], [8, 39], [4, 33], [0, 27]].map(function (p) { return { t: now - p[0] * H, v: p[1] }; });
    drawPlot(root.querySelector('#landingPostPlot'), { points: post, lower: 30, upper: 80, span: 24 * H, now: now, pad: { top: 8, right: 6, bottom: 6, left: 6 } });
  }

  /* ---------- 창(모달) ---------- */
  var state = null; // { root, onLogin, io, onResize, lastFocus }

  function openModal(inner, setup) {
    var layer = state.root.querySelector('#loginModalLayer');
    var m = state.root.querySelector('#loginModal');
    if (layer.hidden) state.lastFocus = document.activeElement;
    m.innerHTML = '<button type="button" class="modal-x" data-close aria-label="닫기">' + ic('close') + '</button>' + inner;
    layer.hidden = false;
    setup(m);
  }
  function closeModal() {
    if (!state) return;
    var layer = state.root.querySelector('#loginModalLayer');
    if (layer.hidden) return;
    layer.hidden = true;
    state.root.querySelector('#loginModal').innerHTML = '';
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }
  function fieldError(err, input, msg) {
    err.textContent = msg;
    err.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    input.addEventListener('input', function () { err.hidden = true; input.removeAttribute('aria-invalid'); }, { once: true });
  }
  function maskEmail(e) {
    var p = e.split('@');
    return p[0].slice(0, 2) + '***@' + p[1];
  }

  function openEmailLogin() {
    openModal(
      '<h2 id="loginModalTitle">이메일로 로그인</h2>' +
      '<form class="form" id="emailLogin" novalidate>' +
        '<label class="field"><span>이메일</span><input type="email" name="email" autocomplete="email" placeholder="name@example.com" required></label>' +
        '<label class="field"><span>비밀번호</span><input type="password" name="password" autocomplete="current-password" placeholder="8자 이상" minlength="8" required></label>' +
        '<p class="form-error" id="emailError" role="alert" hidden></p>' +
        '<button class="login-submit" type="submit">로그인</button>' +
        '<p class="modal-links"><button type="button" class="text-link" data-to="findId">아이디 찾기</button><span aria-hidden="true">·</span>' +
        '<button type="button" class="text-link" data-to="findPw">비밀번호 찾기</button><span aria-hidden="true">·</span>' +
        '<button type="button" class="text-link" data-to="signup">회원가입</button></p>' +
      '</form>',
      function (m) {
        var f = m.querySelector('#emailLogin'), err = m.querySelector('#emailError');
        f.email.focus();
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!EMAIL_RE.test(f.email.value.trim())) { fieldError(err, f.email, '이메일 주소를 확인해 주세요. 예: name@example.com'); return; }
          if (f.password.value.length < 8) { fieldError(err, f.password, '비밀번호는 8자 이상이에요.'); return; }
          var b = f.querySelector('.login-submit');
          b.disabled = true; b.textContent = '로그인하고 있어요';
          setTimeout(function () { finish(); }, 600);
        });
      }
    );
  }

  function openSignup() {
    openModal(
      '<h2 id="loginModalTitle">회원가입</h2>' +
      '<form class="form" id="signupForm" novalidate>' +
        '<label class="field"><span>닉네임</span><input name="nickname" maxlength="12" autocomplete="nickname" placeholder="커뮤니티에 보이는 이름이에요" required></label>' +
        '<label class="field"><span>이메일</span><input type="email" name="email" autocomplete="email" placeholder="name@example.com" required></label>' +
        '<label class="field"><span>비밀번호</span><input type="password" name="password" autocomplete="new-password" placeholder="8자 이상" required></label>' +
        '<label class="field"><span>비밀번호 확인</span><input type="password" name="password2" autocomplete="new-password" placeholder="한 번 더 입력" required></label>' +
        '<label class="check-line"><input type="checkbox" name="agree"><span>(필수) 이용약관과 개인정보 수집·이용에 동의해요</span></label>' +
        '<p class="form-error" id="signupError" role="alert" hidden></p>' +
        '<button class="login-submit" type="submit">가입하기</button>' +
        '<p class="modal-switch">이미 계정이 있나요? <button type="button" class="text-link" data-to="email">로그인</button></p>' +
      '</form>',
      function (m) {
        var f = m.querySelector('#signupForm'), err = m.querySelector('#signupError');
        f.nickname.focus();
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var nick = f.nickname.value.trim();
          if (nick.length < 2) { fieldError(err, f.nickname, '닉네임은 2자 이상 입력해 주세요.'); return; }
          if (!EMAIL_RE.test(f.email.value.trim())) { fieldError(err, f.email, '이메일 주소를 확인해 주세요. 예: name@example.com'); return; }
          if (f.password.value.length < 8) { fieldError(err, f.password, '비밀번호는 8자 이상이에요.'); return; }
          if (f.password2.value !== f.password.value) { fieldError(err, f.password2, '비밀번호가 서로 달라요. 다시 확인해 주세요.'); return; }
          if (!f.agree.checked) { fieldError(err, f.agree, '필수 항목에 동의해야 가입할 수 있어요.'); return; }
          var b = f.querySelector('.login-submit');
          b.disabled = true; b.textContent = '가입하고 있어요';
          setTimeout(function () { finish(nick + '님, 가입을 환영해요'); }, 600);
        });
      }
    );
  }

  function openFindId() {
    openModal(
      '<h2 id="loginModalTitle">아이디 찾기</h2>' +
      '<p class="lead">가입할 때 쓴 닉네임을 넣으면, 로그인에 쓰는 이메일을 일부 가려서 알려 드려요.</p>' +
      '<form class="form" id="findIdForm" novalidate>' +
        '<label class="field"><span>닉네임</span><input name="nickname" maxlength="12" placeholder="예: 하린" required></label>' +
        '<p class="form-error" id="findIdError" role="alert" hidden></p>' +
        '<div class="find-result" id="findIdResult" role="status" hidden></div>' +
        '<div class="modal-actions"><button type="button" class="pill" data-to="email">로그인으로</button><button class="btn-dark" type="submit">찾기</button></div>' +
      '</form>',
      function (m) {
        var f = m.querySelector('#findIdForm');
        f.nickname.focus();
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var nick = f.nickname.value.trim();
          if (nick.length < 2) { fieldError(m.querySelector('#findIdError'), f.nickname, '닉네임을 2자 이상 입력해 주세요.'); return; }
          var r = m.querySelector('#findIdResult');
          r.innerHTML = '<b>' + esc(nick) + '</b>님의 아이디는 <b>' + esc(maskEmail('glog.user@example.com')) + '</b>이에요.<small>시연용 화면이라 실제 가입 정보가 아닌 예시예요.</small>';
          r.hidden = false;
        });
      }
    );
  }

  function openFindPw() {
    openModal(
      '<h2 id="loginModalTitle">비밀번호 찾기</h2>' +
      '<p class="lead">가입한 이메일을 넣으면 비밀번호를 새로 정하는 링크를 보내 드려요. 링크는 30분 동안 쓸 수 있어요.</p>' +
      '<form class="form" id="findPwForm" novalidate>' +
        '<label class="field"><span>이메일</span><input type="email" name="email" autocomplete="email" placeholder="name@example.com" required></label>' +
        '<p class="form-error" id="findPwError" role="alert" hidden></p>' +
        '<div class="find-result" id="findPwResult" role="status" hidden></div>' +
        '<div class="modal-actions"><button type="button" class="pill" data-to="email">로그인으로</button><button class="btn-dark" type="submit">링크 받기</button></div>' +
      '</form>',
      function (m) {
        var f = m.querySelector('#findPwForm');
        f.email.focus();
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var email = f.email.value.trim();
          if (!EMAIL_RE.test(email)) { fieldError(m.querySelector('#findPwError'), f.email, '이메일 주소를 확인해 주세요. 예: name@example.com'); return; }
          var r = m.querySelector('#findPwResult');
          r.innerHTML = '<b>' + esc(maskEmail(email)) + '</b>으로 비밀번호 재설정 링크를 보냈어요. 메일이 안 보이면 스팸함도 확인해 주세요.<small>시연용 화면이라 실제로 메일을 보내지는 않아요.</small>';
          r.hidden = false;
          f.querySelector('button[type=submit]').textContent = '다시 보내기';
        });
      }
    );
  }

  var OPEN = { email: openEmailLogin, signup: openSignup, findId: openFindId, findPw: openFindPw };

  function finish(msg) {
    if (!state) return;
    var onLogin = state.onLogin;
    closeModal();
    onLogin();
    if (msg && GL.toast) GL.toast(msg);
  }

  /* ---------- 이벤트 ---------- */
  function onClick(e) {
    var t = e.target;
    var close = t.closest('[data-close]');
    if (close || t.id === 'loginModalLayer') { closeModal(); return; }

    var to = t.closest('[data-to]');
    if (to) { OPEN[to.getAttribute('data-to')](); return; }

    var cue = t.closest('[data-scroll]');
    if (cue) {
      e.preventDefault();
      var target = state.root.querySelector('#' + cue.getAttribute('data-scroll'));
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    var btn = t.closest('[data-login]');
    if (!btn) return;
    if (btn.getAttribute('data-login') === 'email') { openEmailLogin(); return; }
    // 카카오: 잠깐 확인 중 문구를 보여 준 뒤 들어가요
    var label = btn.querySelector('span');
    btn.disabled = true;
    label.textContent = '카카오 계정을 확인하고 있어요';
    setTimeout(function () { finish(); }, 700);
  }

  function onKey(e) {
    if (e.key === 'Escape') closeModal();
  }

  function watchSections(root) {
    var secs = [['landingHero', '첫 화면'], ['landingPain', '이런 적 있으셨나요'], ['landingGraph', '센서 그래프'], ['landingCommunity', '커뮤니티'], ['landingStart', '지금 시작하세요']];
    var nav = root.querySelector('#loginDots');
    nav.innerHTML = secs.map(function (s) { return '<button type="button" data-scroll="' + s[0] + '" aria-label="' + s[1] + '"></button>'; }).join('');
    if (!('IntersectionObserver' in window)) return null;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        Array.prototype.forEach.call(nav.children, function (b) { b.setAttribute('aria-current', String(b.getAttribute('data-scroll') === en.target.id)); });
        nav.classList.toggle('on-dark', en.target.id === 'landingStart');
      });
    }, { root: root, threshold: 0.6 });
    secs.forEach(function (s) { io.observe(root.querySelector('#' + s[0])); });
    return io;
  }

  GL.loginScreen = {
    mount: function (root, onLogin) {
      this.unmount();
      root.classList.add('login');
      root.innerHTML = html();
      root.scrollTop = 0;
      state = { root: root, onLogin: onLogin, lastFocus: null };
      root.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);
      state.io = watchSections(root);
      var timer;
      state.onResize = function () { clearTimeout(timer); timer = setTimeout(function () { drawLanding(root); }, 100); };
      window.addEventListener('resize', state.onResize);
      drawLanding(root);
    },
    unmount: function () {
      if (!state) return;
      state.root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', state.onResize);
      if (state.io) state.io.disconnect();
      state.root.innerHTML = '';
      state = null;
    }
  };
})();
