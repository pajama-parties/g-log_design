/* 공지사항 (위쪽 줄의 확성기 버튼)
   운영자가 올리는 서비스 안내를 보여줘요. 내 화분의 건조·과습·오프라인·조언 알림은 알림함(#/notifications)에서만 봐요.
   창을 열면 '새 공지' 표시는 그대로 보여 주고, 모두 읽은 것으로 기록해요. 다음에 열면 표시가 사라져요.
   모양은 css/input.css의 .ann-* 규칙이 맡아요. */
(function () {
  'use strict';

  var GL = window.GL;
  var ui = GL.ui, icon = GL.icon, esc = GL.esc;

  var seenAtOpen = []; // 창을 열기 전에 읽었던 공지 id (이 목록에 없으면 '새 공지')

  function fmtDate(ms) {
    var d = new Date(ms);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  GL.announcementPopoverHtml = function () {
    var loaded = GL.isLoaded(['announcements']);
    var list = GL.store.announcements;
    var body;
    if (!loaded) {
      body = '<div class="space-y-3 p-4">' + [1, 2, 3].map(function () { return ui.Skeleton('h-12 w-full rounded-xl'); }).join('') + '</div>';
    } else if (!list.length) {
      body = '<p class="ann-empty">아직 올라온 공지가 없어요.</p>';
    } else {
      body = '<ul class="ann-list">' + list.map(function (a, i) {
        var isNew = seenAtOpen.indexOf(a.id) < 0;
        return (
          '<li><details' + (i === 0 ? ' open' : '') + '><summary>' +
          '<span class="ann-title">' + (isNew ? '<span class="ann-new">새 공지</span>' : '') + '<b>' + esc(a.title) + '</b></span>' +
          '<time>' + fmtDate(a.at) + '</time><span class="ann-chevron">' + icon('chevron', 14) + '</span>' +
          '</summary><p>' + esc(a.body) + '</p></details></li>'
        );
      }).join('') + '</ul>';
    }
    return (
      '<div id="announce-pop" role="dialog" aria-label="공지사항" class="pop-in ann-pop">' +
      '<div class="ann-head"><p>공지사항</p></div>' + body + '</div>'
    );
  };

  /* 창을 열 때: 읽은 목록을 기억해 두고(새 공지 표시용), 공지를 받으면 모두 읽음으로 기록해요 */
  GL.onAnnouncementsOpen = function () {
    seenAtOpen = GL.readAnnouncements();
    function done() {
      GL.markAnnouncementsRead();
      GL.renderChrome();
    }
    if (GL.load(['announcements'], done)) done();
  };
})();
