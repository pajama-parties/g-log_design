/* 아이콘: GL.icon('plant', 20) 처럼 호출하면 SVG 문자열을 돌려줘요.
   새 아이콘이 필요하면 PATHS에 한 줄만 추가하면 됩니다. (24x24, 선 아이콘) */
(function () {
  'use strict';

  var GL = (window.GL = window.GL || {});

  var PATHS = {
    grid:
      '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/>' +
      '<rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    plant: '<path d="M12 21v-9"/><path d="M12 13C8 13 5 10 5 6c4 0 7 2 7 7Z"/><path d="M12 16c0-4 3-7 7-7 0 4-2 7-7 7Z"/>',
    megaphone: '<path d="M4 10v4a1 1 0 0 0 1 1h3l7 4V5L8 9H5a1 1 0 0 0-1 1Z"/><path d="m8 15 1.5 5"/><path d="M18.5 9.5a3.5 3.5 0 0 1 0 5"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    note: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 2-6 6-6s6 2 6 6"/><path d="M16 5a3 3 0 0 1 0 6M17 14c3 0 4 2 4 5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
    logout: '<path d="M10 5H5v14h5M14 8l4 4-4 4M9 12h9"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    drop: '<path d="M12 3S6 10 6 15a6 6 0 0 0 12 0c0-5-6-12-6-12Z"/>',
    /* 화분 아이콘으로 고를 수 있는 식물 모양들 (ui.POT_ICONS) */
    pot: '<path d="M5 11h14l-1.6 9H6.6L5 11Z"/><path d="M12 11V6"/><path d="M12 8c-1.5-2-3.5-2.6-5.2-2 .6 2 2.6 3 5.2 2Z"/><path d="M12 7c1.5-2 3.5-2.6 5.2-2-.6 2-2.6 3-5.2 2Z"/>',
    leaf: '<path d="M5 20C5 11 10 5 20 4c0 10-6 15-15 16Z"/><path d="m5 20 8-8"/>',
    flower: '<circle cx="12" cy="8" r="1.8"/><circle cx="12" cy="4.6" r="2"/><circle cx="15.4" cy="8" r="2"/><circle cx="12" cy="11.4" r="2"/><circle cx="8.6" cy="8" r="2"/><path d="M12 13.4V21"/><path d="M12 18c-1.5-2-3.5-2.5-5-2.5 0 1.8 2 3 5 2.5Z"/>',
    cactus: '<path d="M10 20V6a2 2 0 0 1 4 0v14"/><path d="M10 13H8a2 2 0 0 1-2-2V9"/><path d="M14 11h2a2 2 0 0 0 2-2V7"/><path d="M6 20h12"/>',
    tree: '<path d="M12 21v-5"/><path d="M12 3 6.5 10H9l-4 6h14l-4-6h2.5L12 3Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    warning: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v4M12 17h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 8 9 6 9-6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/>',
    heart: '<path d="M12 20S4 15 4 9a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z"/>',
    comment: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
    share: '<path d="M12 3v12M8 7l4-4 4 4M5 13v7h14v-7"/>',
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    chart: '<path d="M4 4v16h16"/><path d="m7 15 4-4 3 3 5-6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    filter: '<path d="M4 5h16l-6 8v5l-4 2v-7L4 5Z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    thumb: '<path d="M7 11v9H4v-9h3Zm0 0 4-7c1.5 0 2.5 1 2.5 2.5V9h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7"/>'
  };

  GL.icon = function (name, size) {
    size = size || 20;
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (PATHS[name] || '') +
      '</svg>'
    );
  };
})();
