/* 커뮤니티: 글 목록(#/community) · 글 상세(#/community/글번호) · 글쓰기 모달
   - 글은 GL.store.posts 배열이에요 (data.js 참고). 댓글은 각 글의 comments 배열이에요.
   - 글쓰기/공감/댓글/삭제는 지금 화면 안에서만 바뀌어요. 백엔드가 생기면 아래 "저장소 변경" 함수 안에서 서버로 보내면 돼요.
   - 그래프는 글을 올리는 시점의 값으로 고정해서 붙이고, 센서 번호/등록 코드는 글에 담지 않아요.
   - GL.community.openWrite({ potId, category }) 로 어디서든 글쓰기 창을 열 수 있어요. (대시보드, 화분 상세에서 써요) */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;
  var pages = (GL.pages = GL.pages || {});

  var CATEGORIES = ['질문', '기록 공유', '팁'];
  var TYPES = ['모든 글', '그래프 첨부', '사진 첨부', '내가 쓴 글']; // 게시글 유형 필터 (분류와 함께 써요)
  var list = { category: '전체', type: '모든 글', q: '', open: {} }; // 목록 화면 상태. open: 펼친 글 { id: true }
  var detail = { id: null, draft: '' }; // 상세 화면 상태
  var write = null; // 글쓰기 모달 상태

  /* ---------- 저장소 변경 (백엔드 연결 시 여기서 서버로 보내요) ---------- */
  var seq = 100;
  function findPost(id) {
    return GL.store.posts.find(function (p) { return String(p.id) === String(id); });
  }
  function myName() { return GL.store.user ? GL.store.user.name : ''; }

  function toggleLike(id) {
    var p = findPost(id);
    if (!p) return;
    p.liked = !p.liked;
    p.likes = Math.max(0, (p.likes || 0) + (p.liked ? 1 : -1));
  }
  function addComment(id, text) {
    var p = findPost(id);
    if (!p || !text) return;
    p.comments = p.comments || [];
    p.comments.push({ id: 'c' + (++seq), author: myName(), at: Date.now(), text: text, mine: true });
  }
  function deleteComment(id, cid) {
    var p = findPost(id);
    if (p) p.comments = (p.comments || []).filter(function (c) { return c.id !== cid; });
  }
  function deletePost(id) {
    GL.store.posts = GL.store.posts.filter(function (p) { return String(p.id) !== String(id); });
  }
  function addPost(o) {
    var post = {
      id: 'n' + (++seq), category: o.category, crop: o.crop || '공통', author: myName(), at: Date.now(), mine: true,
      title: o.title, body: o.body, attach: o.attach || null, photo: o.photo || null, likes: 0, liked: false, comments: []
    };
    GL.store.posts.unshift(post);
    return post;
  }

  /* ---------- 작은 조각들 ---------- */
  function sorted() {
    return GL.store.posts.slice().sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
  }
  function matches(p) {
    if (list.category !== '전체' && p.category !== list.category) return false;
    if (list.type === '그래프 첨부' && !p.attach) return false;
    if (list.type === '사진 첨부' && !p.photo) return false;
    if (list.type === '내가 쓴 글' && !p.mine) return false;
    var q = list.q.trim().toLowerCase();
    if (!q) return true;
    return (p.title + ' ' + p.body + ' ' + (p.crop || '') + ' ' + p.author).toLowerCase().indexOf(q) >= 0;
  }

  function listBody() {
    var rows = sorted().filter(matches);
    if (!rows.length) {
      return ui.Empty({ icon: 'people', title: list.q ? '"' + list.q + '"에 맞는 글이 없어요.' : '조건에 맞는 글이 없어요.', sub: '분류나 유형을 바꾸거나 첫 이야기를 올려 보세요.', py: 16 });
    }
    return '<div class="divide-y divide-[#e4e1d9]">' + rows.map(function (p) { return ui.PostItem({ post: p, variant: 'feed', toggleAction: 'feed-toggle', expanded: !!list.open[p.id] }); }).join('') + '</div>';
  }

  function listSkeleton() {
    return '<div class="divide-y divide-[#e4e1d9]">' + [1, 2, 3].map(function () {
      return '<div class="py-6 first:pt-0"><div class="flex items-center gap-3">' + ui.Skeleton('h-10 w-10 rounded-full') + '<div>' + ui.Skeleton('h-4 w-24') + ui.Skeleton('mt-2 h-3 w-32') + '</div></div>' +
        ui.Skeleton('mt-4 h-5 w-4/5') + ui.Skeleton('mt-3 h-4 w-full') + ui.Skeleton('mt-2 h-4 w-3/5') + ui.Skeleton('mt-4 h-[190px] w-full rounded-2xl') + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 목록 화면 ---------- */
  function typeSelect() {
    return (
      '<label class="relative block shrink-0"><span class="sr-only">게시글 유형</span>' +
      '<span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5f6964]">' + icon('filter', 15) + '</span>' +
      '<select data-change="community-type" class="h-11 cursor-pointer appearance-none rounded-full border border-[#dbd7cc] bg-white pl-9 pr-9 text-sm font-bold text-[#334039] outline-none focus:border-brand">' +
      TYPES.map(function (t) { return '<option' + (list.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
      '<span class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rotate-90 text-[#5f6964]">' + icon('chevron', 14) + '</span></label>'
    );
  }

  function sideCards(all) {
    var mine = all.filter(function (p) { return p.mine; }).length;
    var write = '<section class="rounded-2xl bg-brand p-5 text-white"><h2 class="text-lg font-bold">내 화분 이야기 나누기</h2>' +
      '<p class="mt-2 text-sm leading-6 text-white/85">그래프를 붙이면 같은 작물을 키우는 사람과 수분 변화를 비교할 수 있어요.</p>' +
      '<button data-action="community-write" class="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-brand-ink">' + icon('pencil', 16) + '글쓰기</button></section>';
    var rules = ui.Card({
      body: '<h2 class="text-lg font-bold text-[#1d2924]">커뮤니티 약속</h2><ul class="mt-3 space-y-2 text-sm leading-6 text-[#4f5b55]">' +
        ['주소·연락처 같은 개인 정보는 쓰지 않아요.', '그래프는 올린 시점 값으로 고정되고 센서 번호는 공개되지 않아요.', '다른 사람의 화분 환경은 나와 다를 수 있어요.'].map(function (t) {
          return '<li class="flex gap-2"><span class="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-bright"></span>' + t + '</li>';
        }).join('') + '</ul>' +
        '<p class="mt-4 border-t border-[#e4e1d9] pt-3 text-[13px] text-[#5f6964]">내가 쓴 글 ' + mine + '개</p>'
    });
    return '<aside class="hidden space-y-4 lg:sticky lg:top-6 lg:col-span-4 lg:block lg:self-start">' + write + rules + '</aside>';
  }

  pages.community = {
    need: ['posts', 'user', 'managedPots'],
    enter: function () { list = { category: '전체', type: '모든 글', q: '', open: {} }; },
    render: function () {
      var loaded = GL.isLoaded(this.need);
      var all = GL.store.posts;
      var cnt = { '전체': all.length };
      CATEGORIES.forEach(function (c) { cnt[c] = all.filter(function (p) { return p.category === c; }).length; });
      var shown = loaded ? sorted().filter(matches).length : 0;
      return ui.Page({
        header: ui.PageHeader({
          eyebrow: '함께 키우기', title: '커뮤니티',
          actionHtml: ui.PrimaryButton({ action: 'community-write', label: '글쓰기', iconHtml: icon('pencil', 16) })
        }),
        body:
          '<div class="mt-6">' + (loaded
            ? ui.FilterChips({ items: ['전체'].concat(CATEGORIES), value: list.category, action: 'community-cat', counts: cnt })
            : '<div class="flex gap-2">' + [1, 2, 3, 4].map(function () { return ui.Skeleton('h-10 w-20 rounded-full'); }).join('') + '</div>') + '</div>' +
          '<div class="mt-4 grid items-start gap-4 lg:grid-cols-12"><section class="min-w-0 lg:col-span-8">' +
          '<div class="flex flex-col gap-2 sm:flex-row">' +
          '<label class="relative block flex-1"><span class="sr-only">글 검색</span><span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7570]">' + icon('search', 16) + '</span>' +
          '<input data-input="community-search" value="' + esc(list.q) + '" placeholder="제목, 내용, 식물 이름 검색" class="h-11 w-full rounded-full border border-[#dbd7cc] bg-white pl-10 pr-4 text-[15px] outline-none placeholder:text-[#8a928e] focus:border-brand focus:ring-3 focus:ring-brand/10"></label>' +
          typeSelect() + '</div>' +
          '<div class="mt-5">' + ui.SectionHead({ title: list.category === '전체' ? '전체 글' : list.category, sub: list.type === '모든 글' ? '최신순' : list.type + ' · 최신순', count: shown, loading: !loaded }) + '</div>' +
          '<div id="community-list" class="rounded-2xl bg-white p-5 ring-1 ring-[#e4e1d9] sm:p-6">' + (loaded ? listBody() : listSkeleton()) + '</div>' +
          '</section>' + sideCards(all) + '</div>'
      });
    }
  };

  GL.on('feed-like', function (el) { toggleLike(el.dataset.id); GL.refresh(); });
  GL.on('community-cat', function (el) { list.category = el.dataset.value; GL.refresh(); });
  GL.onChange('community-type', function (el) { list.type = el.value; GL.refresh(); });
  GL.on('feed-toggle', function (el) { list.open[el.dataset.id] = !list.open[el.dataset.id]; GL.refresh(); });
  /* 검색칸에 입력 중에는 목록만 바꿔서 입력이 끊기지 않게 해요 */
  GL.onInput('community-search', function (el) {
    list.q = el.value;
    var box = document.getElementById('community-list');
    if (box) box.innerHTML = listBody();
  });
  GL.on('community-open', function (el) { GL.go('/community/' + encodeURIComponent(el.dataset.id)); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-action="community-open"]')) GL.go('/community/' + encodeURIComponent(e.target.dataset.id));
  });
  /* 기능 찾기의 '커뮤니티 글 검색': 커뮤니티로 가서 검색칸에 커서를 둬요 */
  GL.goCommunitySearch = function () {
    GL.go('/community');
    setTimeout(function () { var i = document.querySelector('[data-input="community-search"]'); if (i) i.focus(); }, 60);
  };
  GL.on('community-search-go', GL.goCommunitySearch);

  /* ---------- 상세 화면 ---------- */
  function detailSkeleton() {
    return (
      '<div class="mx-auto w-full max-w-[920px] px-4 pb-28 pt-5 sm:px-7 lg:pb-12 lg:pt-8">' + ui.Skeleton('h-5 w-16') +
      '<div class="mt-5 rounded-2xl border border-[#e4e1d9] bg-white p-6">' + ui.Skeleton('h-5 w-28') + ui.Skeleton('mt-5 h-8 w-4/5') + ui.Skeleton('mt-5 h-4 w-full') + ui.Skeleton('mt-2 h-4 w-full') + ui.Skeleton('mt-2 h-4 w-2/3') +
      ui.Skeleton('mt-6 h-[220px] w-full rounded-2xl') + '</div></div>'
    );
  }

  function commentHtml(p, c) {
    return (
      '<li class="flex gap-3 py-4 first:pt-0 last:pb-0">' + ui.Avatar({ name: c.author }) +
      '<div class="min-w-0 flex-1"><div class="flex items-center gap-2 text-[13px]"><span class="font-bold text-[#334039]">' + esc(c.author) + '</span>' +
      (c.mine ? '<span class="rounded bg-[#e9e7e1] px-1.5 py-0.5 text-xs font-bold text-[#59665f]">나</span>' : '') +
      '<span class="text-[#6b7570]">' + esc(GL.timeAgo(c.at)) + '</span>' +
      (c.mine ? '<button data-action="comment-delete" data-pid="' + esc(p.id) + '" data-cid="' + esc(c.id) + '" class="ml-auto text-[#a0a7a3] hover:text-[#bc493f]" aria-label="댓글 삭제">' + icon('trash', 14) + '</button>' : '') + '</div>' +
      '<p class="mt-1 whitespace-pre-line text-sm leading-6 text-[#4a5750]">' + esc(c.text) + '</p></div></li>'
    );
  }

  pages.communityPost = {
    need: ['posts', 'user'],
    enter: function (params) { detail = { id: params.id, draft: '' }; },
    render: function () {
      if (!GL.isLoaded(this.need)) return detailSkeleton();
      var p = findPost(detail.id);
      var back = '<a href="#/community" class="inline-flex items-center gap-1 text-sm font-bold text-brand-ink hover:underline"><span class="rotate-180">' + icon('chevron', 15) + '</span>커뮤니티</a>';
      if (!p) {
        return '<div class="mx-auto w-full max-w-[920px] px-4 pb-28 pt-5 sm:px-7 lg:pt-8">' + back + '<div class="mt-5">' + ui.Empty({ title: '찾을 수 없는 글이에요.', sub: '삭제되었거나 주소가 바뀌었을 수 있어요.' }) + '</div></div>';
      }
      var comments = p.comments || [];
      return (
        '<div class="mx-auto w-full max-w-[920px] px-4 pb-28 pt-5 sm:px-7 lg:pb-12 lg:pt-8">' + back +
        '<article class="mt-4 rounded-2xl border border-[#e4e1d9] bg-white p-5 sm:p-7">' +
        '<div class="flex flex-wrap items-center gap-2">' + ui.Tag({ label: p.category, tone: p.category }) +
        (p.crop ? ui.Tag({ label: p.crop }) : '') + '</div>' +
        '<h1 class="mt-3 text-[24px] font-bold leading-8 tracking-[-0.03em] text-[#18231e] sm:text-[28px] sm:leading-9">' + esc(p.title) + '</h1>' +
        '<div class="mt-4 flex items-center gap-3">' + ui.Avatar({ name: p.author, size: 'lg' }) + '<div><p class="text-sm font-bold text-[#334039]">' + esc(p.author) + '</p><p class="text-[13px] text-[#6b7570]">' + esc(GL.timeAgo(p.at)) + '</p></div>' +
        (p.mine ? '<button data-action="post-delete" class="ml-auto flex h-9 items-center gap-1.5 rounded-full bg-[#eeede9] px-3 text-[13px] font-bold text-[#78827d] hover:text-[#bc493f]">' + icon('trash', 14) + '삭제</button>' : '') + '</div>' +
        '<p class="mt-6 whitespace-pre-line text-[15px] leading-7 text-[#3c4943]">' + esc(p.body) + '</p>' +
        (p.photo ? '<img src="' + esc(p.photo) + '" alt="첨부 사진" class="mt-6 max-h-[420px] w-full rounded-2xl object-cover">' : '') +
        (p.attach ? '<div class="mt-6">' + GL.chart.snapshot(p.attach) + '</div>' : '') +
        '<div class="mt-7 flex flex-wrap items-center gap-2 border-t border-[#e9e7e1] pt-5">' +
        '<button data-action="post-like" aria-pressed="' + !!p.liked + '" class="flex h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition ' + (p.liked ? 'bg-[#fbe9e7] text-[#bc493f]' : 'bg-[#e9e7e1] text-[#59655f] hover:bg-[#e4e1d9]') + '">' + icon('heart', 17) + '공감 ' + (p.likes || 0) + '</button>' +
        '<span class="flex h-11 items-center gap-2 rounded-full px-3 text-sm text-[#5f6964]">' + icon('comment', 17) + '댓글 ' + comments.length + '</span>' +
        '<button data-action="post-kakao" class="ml-auto flex h-11 items-center gap-2 rounded-full bg-[#FEE500] px-5 text-sm font-bold text-[#191600] hover:bg-[#f4dc00]">' + icon('share', 16) + '카카오톡 공유</button></div></article>' +

        '<section class="mt-4 rounded-2xl border border-[#e4e1d9] bg-white p-5 sm:p-7"><h2 class="text-base font-bold text-[#1d2924]">댓글 ' + comments.length + '</h2>' +
        (comments.length
          ? '<ul class="mt-4 divide-y divide-[#e9e7e1]">' + comments.map(function (c) { return commentHtml(p, c); }).join('') + '</ul>'
          : '<p class="mt-4 rounded-xl bg-[#faf9f7] py-8 text-center text-sm text-[#6b7570]">첫 댓글을 남겨 보세요.</p>') +
        '<form data-submit="comment-submit" class="mt-5 flex items-end gap-2">' +
        '<textarea data-input="comment-draft" rows="2" required placeholder="댓글을 입력하세요" class="min-h-[52px] flex-1 resize-y rounded-xl border border-[#dbd7cc] px-4 py-3 text-sm leading-6 outline-none placeholder:text-[#a0a7a3] focus:border-[#789087] focus:ring-3 focus:ring-[#789087]/10">' + esc(detail.draft) + '</textarea>' +
        '<button type="submit" class="h-[52px] shrink-0 rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover">등록</button></form></section></div>'
      );
    }
  };

  GL.on('post-like', function () { toggleLike(detail.id); GL.refresh(); });
  GL.on('post-kakao', function () {
    // 사용자가 직접 누를 때만 공유해요. 실제 공유는 카카오 SDK를 연결할 때 이 자리에서 호출해요.
    GL.toast('카카오톡 공유창이 열리는 자리예요. (예시)');
  });
  GL.onInput('comment-draft', function (el) { detail.draft = el.value; });
  GL.onSubmit('comment-submit', function () {
    var text = detail.draft.trim();
    if (!text) return;
    addComment(detail.id, text);
    detail.draft = '';
    GL.refresh();
    GL.toast('댓글을 남겼어요.');
  });
  GL.on('comment-delete', function (el) { deleteComment(el.dataset.pid, el.dataset.cid); detail.draft = (document.querySelector('[data-input="comment-draft"]') || {}).value || ''; GL.refresh(); });
  GL.on('post-delete', function () {
    GL.modal.open(ui.ModalShell({
      labelledby: 'post-delete-title',
      body:
        '<div class="w-full max-w-[400px] rounded-[26px] bg-white p-7 shadow-[0_32px_100px_rgba(22,31,27,0.28)]">' +
        '<h2 id="post-delete-title" class="text-xl font-bold text-[#1d2924]">글을 삭제할까요?</h2>' +
        '<p class="mt-2 text-sm leading-6 text-[#727d77]">삭제한 글과 댓글은 되돌릴 수 없어요.</p>' +
        '<div class="mt-6 flex justify-end gap-2"><button data-action="modal-close" class="h-11 rounded-xl bg-[#e9e7e1] px-5 text-sm font-bold text-[#536159]">취소</button>' +
        '<button data-action="post-delete-ok" class="h-11 rounded-xl bg-[#bc493f] px-5 text-sm font-bold text-white">삭제</button></div></div>'
    }));
  });
  GL.on('post-delete-ok', function () {
    deletePost(detail.id);
    GL.modal.close();
    GL.go('/community');
    GL.toast('글을 삭제했어요.');
  });

  /* ---------- 글쓰기 모달 ---------- */
  /* 그래프 첨부: 식물(화분)과 기간을 따로 골라요. write.attachPot = 화분 id('' = 첨부 안 함), write.attachPeriod = '24시간' | '7일' */
  function potOptions() {
    return [['', '그래프 첨부 안 함']].concat(GL.store.managedPots.map(function (pot) { return [String(pot.id), pot.name]; }));
  }

  /* 선택한 화분의 값을 지금 시점으로 복사해서 고정해요 */
  function buildAttach(potId, period) {
    if (!potId) return null;
    var pot = GL.store.managedPots.find(function (p) { return String(p.id) === String(potId); });
    var live = GL.store.pots.find(function (p) { return String(p.id) === String(potId); }) || {};
    if (!pot) return null;
    var hourly = pot.hourly || live.hourly || [];
    var weekly = pot.weekly || live.weekly || [];
    var points = (period === '7일' ? weekly : hourly).slice();
    if (!points.length) return null;
    var range = pot.range || live.range || [35, 80];
    return { label: pot.name + ' · 최근 ' + period, period: period, points: points, lower: range[0], upper: range[1] };
  }

  function attachBlock(w) {
    var on = !!w.attachPot;
    var preview = on ? buildAttach(w.attachPot, w.attachPeriod) : null;
    return (
      '<fieldset class="mt-5"><legend class="text-sm font-bold text-[#45524b]">그래프 첨부 <span class="font-medium text-[#6b7570]">(선택)</span></legend>' +
      '<div class="mt-2 grid gap-3 sm:grid-cols-[1fr_220px]">' +
      ui.Field({ type: 'select', cls: 'mt-0', label: '식물', name: 'write-attach-pot', value: w.attachPot, options: potOptions() }) +
      '<div><span class="mb-2 block text-sm font-bold text-[#45524b]">기간</span><div class="grid h-12 grid-cols-2 rounded-xl bg-[#e9e7e1] p-1 ' + (on ? '' : 'opacity-50') + '">' +
      ['24시간', '7일'].map(function (pd) {
        return '<button type="button" data-action="write-attach-period" data-value="' + pd + '"' + (on ? '' : ' disabled') + ' class="rounded-lg text-sm font-bold transition ' + (w.attachPeriod === pd && on ? 'bg-white text-brand shadow-sm' : 'text-[#5f6964]') + '">' + pd + '</button>';
      }).join('') + '</div></div></div>' +
      '<p class="mt-2 text-[13px] leading-5 text-[#5f6964]">글을 올리는 시점의 그래프가 고정되어 붙어요. 센서 번호와 등록 코드는 공개되지 않아요.</p>' +
      (preview ? '<div class="mt-3">' + GL.chart.snapshot(preview) + '</div>' : on ? '<p class="mt-3 rounded-xl bg-[#faf9f7] px-4 py-3 text-sm text-[#5f6964]">이 화분은 아직 측정값이 없어 그래프를 붙일 수 없어요.</p>' : '') +
      '</fieldset>'
    );
  }

  function writeHtml() {
    var w = write;
    return ui.ModalShell({
      bg: 'bg-[#17211d]/40',
      labelledby: 'write-title',
      body:
        '<form data-submit="write-submit" class="max-h-[94vh] w-full max-w-[760px] overflow-y-auto rounded-[30px] bg-white p-6 shadow-[0_32px_100px_rgba(22,31,27,0.28)] sm:p-9">' +
        '<div class="flex items-start justify-between"><div><p class="text-[13px] font-semibold text-[#5f6964]">커뮤니티</p>' +
        '<h2 id="write-title" class="mt-1 text-[26px] font-bold tracking-[-0.04em] text-[#1d2924]">글쓰기</h2></div>' + ui.ModalClose({ size: 'lg' }) + '</div>' +
        ui.Segmented({ legend: '분류', items: CATEGORIES, value: w.category, action: 'write-cat' }) +
        ui.Field({ label: '식물', optional: true, name: 'write-crop', value: w.crop, maxlength: 20, placeholder: "예: 바질 (비워 두면 '공통')" }) +
        ui.Field({ label: '제목', name: 'write-title', value: w.title, required: true, maxlength: 80, tall: true, placeholder: '예: 물 준 다음 날이면 건조 경보가 떠요' }) +
        ui.Field({ type: 'textarea', label: '내용', name: 'write-body', value: w.body, required: true, placeholder: '화분 환경과 궁금한 점을 적어 주세요. 주소나 연락처는 쓰지 않아요.' }) +
        attachBlock(w) +
        ui.PhotoPicker({ photo: w.photo, optional: true, changeName: 'write-photo', clearAction: 'write-photo-clear' }) +
        ui.FormActions({ submitLabel: '올리기' }) + '</form>'
    });
  }

  /* 글쓰기 창 열기. 옵션: { category, potId(그 화분의 24시간 그래프를 미리 선택), crop } */
  function openWrite(o) {
    o = o || {};
    GL.load(['managedPots', 'user'], function () { openWrite(o); });
    if (!GL.isLoaded(['managedPots', 'user'])) { GL.toast('불러오는 중이에요. 잠시만요.'); return; }
    var pot = o.potId != null ? GL.store.managedPots.find(function (p) { return String(p.id) === String(o.potId); }) : null;
    write = {
      category: o.category || '질문', crop: o.crop || (pot ? pot.plantType : ''), title: '', body: '',
      attachPot: pot ? String(pot.id) : '', attachPeriod: '24시간', photo: null
    };
    GL.modal.open(writeHtml(), function () { write = null; });
  }
  GL.community = { openWrite: openWrite };

  GL.on('community-write', function () { openWrite({}); });
  GL.on('write-cat', function (el) { write.category = el.dataset.value; GL.modal.set(writeHtml()); });
  GL.onInput('write-crop', function (el) { write.crop = el.value; });
  GL.onInput('write-title', function (el) { write.title = el.value; });
  GL.onInput('write-body', function (el) { write.body = el.value; });
  GL.onChange('write-attach-pot', function (el) { write.attachPot = el.value; GL.modal.set(writeHtml()); });
  GL.on('write-attach-period', function (el) { write.attachPeriod = el.dataset.value; GL.modal.set(writeHtml()); });
  GL.onChange('write-photo', function (el) {
    var file = el.files && el.files[0];
    if (!file) return;
    write.photo = URL.createObjectURL(file);
    GL.modal.set(writeHtml());
  });
  GL.on('write-photo-clear', function () { write.photo = null; GL.modal.set(writeHtml()); });
  GL.onSubmit('write-submit', function () {
    var title = write.title.trim(), body = write.body.trim();
    if (!title || !body) { GL.toast('제목과 내용을 입력해 주세요.'); return; }
    var post = addPost({ category: write.category, crop: write.crop.trim(), title: title, body: body, attach: buildAttach(write.attachPot, write.attachPeriod), photo: write.photo });
    write.photo = null; // 올린 사진은 글이 가지고 있으니 모달이 닫혀도 지우지 않아요
    GL.modal.close();
    GL.go('/community/' + encodeURIComponent(post.id));
    GL.toast('글을 올렸어요.');
  });
})();
