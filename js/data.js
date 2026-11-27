/* 데이터 계층
   - 화면은 서버(백엔드)에서 받은 데이터를 항상 "배열([])"로 다뤄요. 한 건이어도 [ {...} ] 형태예요.
   - 지금은 GL.config.useMock = true 라서 아래 MOCK 예시 데이터를 돌려줘요.
   - 백엔드가 준비되면 useMock을 false로 바꾸고, ENDPOINTS의 주소만 맞추면 됩니다.
   - 화면은 GL.load([...]) 로 데이터를 받아오는 동안 스켈레톤을 보여주고, 끝나면 다시 그려요. */
(function () {
  'use strict';

  var GL = (window.GL = window.GL || {});

  GL.config = {
    useMock: true, // false로 바꾸면 fetch(baseUrl + 주소)로 서버에서 받아와요
    baseUrl: '/api',
    mockDelay: 800 // 예시 데이터를 불러오는 척하는 시간(ms). 스켈레톤이 보여요
  };

  /* 데이터 이름 → 서버 주소. 서버 응답은 항상 배열이어야 해요 */
  var ENDPOINTS = {
    pots: '/pots', // 대시보드용 화분 요약 + 시간별/주간 수분값 + watering { lastAt, intervalDays }
    managedPots: '/pots/managed', // 화분 목록/상세용
    notices: '/notices', // 알림함 (내 화분의 건조·과습·오프라인·조언 알림)
    announcements: '/announcements', // 공지사항 (운영자가 올리는 서비스 안내, 최신순)
    advices: '/advices', // 조언 기록
    posts: '/community/posts', // 커뮤니티 글 (댓글 comments[] 포함, 최신순)
    weekly: '/notices/weekly', // 알림함 '지난 7일 요약' (화분별 경보 횟수)
    user: '/me' // 내 정보 (배열의 첫 번째 값을 사용)
  };

  var MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, NOW = Date.now();
  /* 예시 글에 붙는 24시간 그래프 (시간별 24개 값) */
  function snapshot(label, fn, lower, upper) {
    var pts = [];
    for (var h = 0; h < 24; h++) pts.push(Math.round(Math.max(3, Math.min(99, fn(h))) * 10) / 10);
    return { label: label, period: '24시간', points: pts, lower: lower, upper: upper };
  }

  var MOCK = {
    pots: [
      {
        id: 1, name: '거실 몬스테라', short: '몬스테라', watering: { lastAt: NOW - 5 * DAY, intervalDays: 8 }, place: '거실 창가', value: 66, status: '적정', received: '18분 전 수신', range: [45, 75],
        hourly: [74, 74, 73, 72, 72, 71, 71, 70, 70, 69, 68, 68, 67, 68, 68, 67, 67, 66, 66, 65, 65, 66, 66, 66],
        weekly: [73, 69, 65, 72, 68, 64, 66]
      },
      {
        id: 2, name: '베란다 바질', short: '바질', watering: { lastAt: NOW - 8 * DAY, intervalDays: 7 }, place: '남향 베란다', value: 22, status: '건조', received: '12분 전 수신', range: [40, 70],
        hourly: [51, 50, 49, 48, 47, 45, 44, 43, 42, 40, 39, 37, 36, 35, 33, 32, 30, 29, 28, 27, 26, 24, 23, 22],
        weekly: [62, 56, 49, 41, 35, 29, 22]
      },
      {
        id: 3, name: '방울토마토 텃밭', short: '토마토', watering: { lastAt: NOW - 2 * DAY, intervalDays: 5 }, place: '주방 창가', value: 94, status: '과습', received: '36분 전 수신', range: [50, 80],
        hourly: [70, 71, 72, 74, 75, 76, 78, 80, 81, 83, 85, 87, 89, 91, 93, 94, 95, 96, 96, 95, 95, 95, 94, 94],
        weekly: [64, 68, 72, 79, 87, 96, 94]
      },
      {
        id: 4, name: '침실 스투키', short: '스투키', watering: { lastAt: NOW - 12 * DAY, intervalDays: 14 }, place: '침실 선반', value: 47, status: '오프라인', received: '3시간 전 수신', range: [25, 55],
        hourly: [53, 53, 52, 52, 52, 51, 51, 51, 50, 50, 50, 50, 49, 49, 49, 48, 48, 48, 48, 47, 47],
        weekly: [52, 51, 50, 50, 49, 48, 47]
      }
    ],

    managedPots: [
      { id: 1, sensorId: 'GL-0012', growingDays: 32, name: '거실 몬스테라', value: 66, status: '적정', received: '18분 전 수신', plantType: '몬스테라', soil: '실내식물용 배양토' },
      { id: 2, sensorId: 'GL-0027', growingDays: 30, name: '베란다 바질', value: 22, status: '건조', received: '12분 전 수신', plantType: '바질', soil: '허브용 상토' },
      { id: 3, sensorId: 'GL-0031', growingDays: 27, name: '방울토마토 텃밭', value: 94, status: '과습', received: '36분 전 수신', plantType: '방울토마토', soil: '채소용 배양토' },
      { id: 4, sensorId: 'GL-0045', growingDays: 19, name: '침실 스투키', value: 47, status: '오프라인', received: '3시간 전 마지막 수신', plantType: '스투키', soil: '다육식물용 흙' }
    ],

    notices: [
      { id: 1, tone: '건조', pot: '베란다 바질', title: '수분이 건조 기준 아래로 내려갔어요', body: '현재 22%로 건조 기준(35%)보다 낮아요. 오늘 안에 흙 상태를 직접 확인해 주세요.', time: '12분 전', group: '오늘', unread: true },
      { id: 2, tone: '과습', pot: '방울토마토 텃밭', title: '수분이 과습 기준을 넘었어요', body: '현재 94%로 과습 기준(80%)을 넘었어요. 배수 구멍이 막히지 않았는지 확인하고 물주기를 미뤄 주세요.', time: '36분 전', group: '오늘', unread: true },
      { id: 3, tone: '조언', pot: '거실 몬스테라', title: '새 조언이 도착했어요', body: '수분 변화가 완만하게 이어지고 있어요. 지금의 물주기 간격을 유지해 주세요.', time: '오전 8:10', group: '오늘', unread: false },
      { id: 4, tone: '오프라인', pot: '침실 스투키', title: '센서 신호가 끊겼어요', body: '3시간 넘게 측정값이 오지 않았어요. 센서 전원과 2.4GHz 와이파이 연결을 확인해 주세요.', time: '오후 9:42', group: '어제', unread: true },
      { id: 5, tone: '적정', pot: '베란다 바질', title: '수분이 적정 범위로 돌아왔어요', body: '물을 준 뒤 수분이 62%까지 회복됐어요. 당분간 지금처럼 지켜보면 돼요.', time: '화요일', group: '이번 주', unread: false },
      { id: 6, tone: '안내', pot: '방울토마토 텃밭', title: '센서 연결이 완료됐어요', body: '첫 측정값을 받았어요. 이제 1시간마다 토양 수분이 기록돼요.', time: '월요일', group: '이번 주', unread: false }
    ],

    /* 공지사항: 서비스 점검, 기능 변경 같은 운영 안내. at은 올린 시각(ms) */
    announcements: [
      { id: 'a4', at: NOW - 1 * DAY, title: '정기 서버 점검 안내 (새벽 2시~4시)',
        body: '점검하는 동안에는 센서 값을 받지 못하고, 점검이 끝나면 센서가 그동안 모아 둔 값을 다시 보내요. 점검 시간에는 알림이 늦게 갈 수 있어요.' },
      { id: 'a3', at: NOW - 3 * DAY, title: '화분 등록 방식이 바뀌었어요',
        body: '이제 센서 설정 화면에 집 Wi-Fi와 등록 코드만 넣으면 등록이 끝나요. 등록 코드는 내 식물 화면의 \'화분 등록\'에서 받을 수 있고, 10분 동안 쓸 수 있어요.' },
      { id: 'a2', at: NOW - 6 * DAY, title: '카카오 알림톡은 준비 중이에요',
        body: '카카오 공식 딜러사와 계약하고 메시지 양식 심사를 마치면 알림톡으로도 알림을 보내 드릴게요. 그전까지는 웹 알림함에서 확인해 주세요.' },
      { id: 'a1', at: NOW - 14 * DAY, title: 'g-log 6차 화면을 열었어요',
        body: '왼쪽 사이드바와 기능 찾기(Ctrl+K)가 생겼어요. 내 화분의 알림은 알림함에서, 서비스 소식은 오른쪽 위 공지사항에서 확인할 수 있어요.' }
    ],

    advices: [
      { id: 1, pot: '베란다 바질', tone: '건조', value: 22, text: '흙이 빠르게 마르고 있어요. 오늘 안에 흙 상태를 직접 확인하고, 말라 있으면 물을 주세요.', basis: '받은 시점 수분 22% · 건조 기준 35% · 최근 6시간 동안 6%p 하락', time: '오늘 오전 9:20', group: '오늘', helpful: null },
      { id: 2, pot: '방울토마토 텃밭', tone: '과습', value: 94, text: '수분이 적정 범위보다 높아요. 배수 상태를 확인하고 물주기를 미뤄 주세요.', basis: '받은 시점 수분 94% · 과습 기준 80% · 최근 24시간 동안 24%p 상승', time: '오늘 오전 8:45', group: '오늘', helpful: null },
      { id: 3, pot: '거실 몬스테라', tone: '적정', value: 66, text: '수분 변화가 완만하게 이어지고 있어요. 지금의 물주기 간격을 유지해 주세요.', basis: '받은 시점 수분 66% · 적정 범위 35–80% 안', time: '오늘 오전 8:10', group: '오늘', helpful: true },
      { id: 4, pot: '침실 스투키', tone: '오프라인', value: 47, text: '센서 연결을 먼저 확인해 주세요. 다시 연결되면 현재 수분에 맞는 조언을 받을 수 있어요.', basis: '마지막 수신 3시간 전 · 마지막 값 47%', time: '어제 오후 9:42', group: '어제', helpful: null },
      { id: 5, pot: '거실 몬스테라', tone: '적정', value: 69, text: '화분 위치의 햇빛과 통풍이 평소와 같은지 함께 확인해 보세요.', basis: '받은 시점 수분 69% · 최근 7일 변화 폭 9%p', time: '어제 오전 8:05', group: '어제', helpful: true },
      { id: 6, pot: '베란다 바질', tone: '건조', value: 35, text: '수분이 건조 기준에 가까워지고 있어요. 내일까지 물주기를 준비해 주세요.', basis: '받은 시점 수분 35% · 건조 기준 35% · 최근 24시간 동안 14%p 하락', time: '화요일 오전 9:00', group: '이번 주', helpful: false }
    ],

    /* 커뮤니티 글. category: 질문 | 기록 공유 | 팁
       at: 올린 시각(ms 또는 날짜 문자열) · attach: 올릴 때 고정된 그래프 { label, points[], lower, upper, period } (없으면 null)
       센서 번호/등록 코드는 글에 담지 않아요. */
    posts: [
      {
        id: 'p1', category: '질문', crop: '바질', author: '바질집사', at: NOW - 2 * HOUR,
        title: '물 준 다음 날이면 지표가 30 아래로 떨어져요',
        body: '베란다 남향이고 원예용 상토를 써요. 아침에 물을 주면 다음 날 저녁쯤 건조 경보가 떠요.\n화분이 작아서 그런 걸까요, 아니면 기준을 낮춰야 할까요?',
        attach: snapshot('바질 화분 · 최근 24시간', function (h) { return 74 - h * 2.05; }, 30, 80), likes: 12, liked: false,
        comments: [
          { id: 'c1', author: '허브정원', at: NOW - 90 * MIN, text: '저도 작은 토분에서 그랬어요. 한 치수 큰 화분으로 옮기니 하루 반 정도 버티더라고요.' },
          { id: 'c2', author: '흙박사', at: NOW - 70 * MIN, text: '기울기가 일정한 걸 보면 센서 문제는 아닌 것 같아요. 기준을 낮추기 전에 흙을 직접 만져 보시는 걸 추천해요.' },
          { id: 'c3', author: '김지은', at: NOW - 55 * MIN, text: '저희 집 바질도 남향 베란다인데, 오후에 그늘막을 쳐 주니 하루쯤 더 버텼어요.', mine: true },
          { id: 'c4', author: '바질집사', at: NOW - 40 * MIN, text: '둘 다 해 볼게요, 감사합니다!' }
        ]
      },
      {
        id: 'p2', category: '기록 공유', crop: '몬스테라', author: '초록손', at: NOW - 9 * HOUR,
        title: '3주째 기준 범위 안에서 유지하고 있어요',
        body: '물주기를 지표 45 근처에서 하기로 정했더니 경보 없이 3주가 지났어요. 새 잎도 하나 나왔습니다.',
        attach: snapshot('몬스테라 화분 · 최근 24시간', function (h) { return 66 - h * 0.45; }, 35, 80), likes: 31, liked: true,
        comments: [
          { id: 'c1', author: '선인장러버', at: NOW - 7 * HOUR, text: '그래프가 정말 고르네요. 물 주는 양은 매번 같게 하세요?' },
          { id: 'c2', author: '김지은', at: NOW - 6 * HOUR, text: '저도 몬스테라 키우는데 45% 근처에서 물 주는 방법 따라 해 볼게요.', mine: true }
        ]
      },
      {
        id: 'p3', category: '팁', crop: '다육식물', author: '선인장러버', at: NOW - 20 * HOUR,
        title: '스투키·산세베리아는 건조 기준을 낮게 잡아요',
        body: '다육식물은 흙이 충분히 말라야 물을 주는 게 좋아서 저는 건조 기준을 15 정도로 둬요. 기본값 30으로 두면 경보가 너무 자주 떠서 오히려 과습이 되기 쉬워요.\n다만 화분과 흙에 따라 다르니 한두 주 지켜보면서 맞추세요.',
        attach: null, likes: 18, liked: false, comments: []
      },
      {
        id: 'p4', category: '질문', crop: '방울토마토', author: '베란다농부', at: NOW - 28 * HOUR,
        title: '물 준 직후에 과습 경보가 떠요. 괜찮은 건가요?',
        body: '물을 주고 나면 지표가 95까지 올라가서 과습 경보가 생기고, 한두 시간 지나면 해소돼요. 매번 이러는데 신경 써야 할까요?',
        attach: snapshot('방울토마토 화분 · 최근 24시간', function (h) { return h < 21 ? 62 - h * 0.9 : 95 - (h - 21) * 2.2; }, 40, 85), likes: 7, liked: false,
        comments: [
          { id: 'c1', author: '흙박사', at: NOW - 26 * HOUR, text: '물이 빠지는 동안 잠깐 높게 나오는 건 자연스러워요. 몇 시간이 지나도 85 아래로 안 내려오면 배수를 확인해 보세요.' },
          { id: 'c2', author: '초록손', at: NOW - 25 * HOUR, text: '받침에 고인 물을 바로 비우면 해소가 빨라지더라고요.' }
        ]
      },
      {
        id: 'p5', category: '기록 공유', crop: '스투키', author: '김지은', at: NOW - 40 * HOUR, mine: true,
        title: '스투키는 2주에 한 번이면 충분했어요',
        body: '침실 스투키를 건조 기준 15%로 두고 지켜봤더니 물을 준 뒤 2주쯤 지나야 기준 아래로 내려갔어요. 생각보다 훨씬 천천히 마르네요.',
        attach: null, likes: 5, liked: false,
        comments: [{ id: 'c1', author: '선인장러버', at: NOW - 36 * HOUR, text: '맞아요, 겨울에는 3주까지도 가더라고요.' }]
      },
      {
        id: 'p6', category: '기록 공유', crop: '로즈마리', author: '허브정원', at: NOW - 2 * DAY,
        title: '센서 위치를 옮겼더니 값이 안정됐어요',
        body: '처음엔 센서를 화분 가장자리에 꽂았는데 값이 들쭉날쭉했어요. 뿌리 근처, 화분 깊이의 절반쯤으로 옮긴 뒤로는 훨씬 고르게 나와요. 그래프 앞부분이 옮기기 전이에요.',
        attach: snapshot('로즈마리 화분 · 최근 24시간', function (h) { return h < 10 ? 52 + Math.sin(h * 2.6) * 14 : 56 - (h - 10) * 0.6; }, 25, 75), likes: 22, liked: false, comments: []
      },
      {
        id: 'p7', category: '팁', crop: '공통', author: '흙박사', at: NOW - 4 * DAY,
        title: '센서를 꽂는 깊이를 매번 같게 해 주세요',
        body: '정전용량식 센서는 꽂힌 깊이와 흙에 닿는 면적에 따라 값이 달라져요. 분갈이하거나 센서를 다시 꽂았다면 보정을 다시 하는 게 좋아요.\n장치 화면의 보정 기록과 함께 메모해 두면 나중에 그래프를 해석하기 쉬워요.',
        attach: null, likes: 40, liked: false, comments: []
      }
    ],

    /* 지난 7일 요약: 화분마다 한 줄. 건조/과습/오프라인 경보 횟수 */
    weekly: [
      { pot: '거실 몬스테라', dry: 0, wet: 0, offline: 0 },
      { pot: '베란다 바질', dry: 4, wet: 0, offline: 0 },
      { pot: '방울토마토 텃밭', dry: 0, wet: 1, offline: 0 },
      { pot: '침실 스투키', dry: 0, wet: 0, offline: 1 }
    ],

    user: [
      { name: '김지은', role: '식물 집사', email: 'jieun@example.com', connectedAt: '10월 30일', potCount: 4, sensorOnline: 3, sensorTotal: 4, recordedDays: 32 }
    ]
  };

  // 화분 목록/상세용 데이터에도 같은 시간별 수분값과 물주기 정보를 붙여요 (서버에서는 한 번에 내려주면 돼요)
  MOCK.managedPots.forEach(function (m, i) {
    m.hourly = MOCK.pots[i].hourly.slice();
    m.watering = MOCK.pots[i].watering;
    m.weekly = MOCK.pots[i].weekly.slice();
    m.range = MOCK.pots[i].range.slice();
  });

  /* ---------- 서버/예시 데이터 가져오기: 항상 배열을 돌려줘요 ---------- */
  function toArray(data) {
    if (Array.isArray(data)) return data;
    return data == null ? [] : [data];
  }

  function request(name) {
    if (GL.config.useMock) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          resolve(toArray(JSON.parse(JSON.stringify(MOCK[name]))));
        }, GL.config.mockDelay);
      });
    }
    return fetch(GL.config.baseUrl + ENDPOINTS[name], { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .then(toArray)
      .catch(function () { return []; }); // 실패해도 빈 배열 [] 로 받아서 화면이 깨지지 않게 해요
  }

  /* ---------- 화면이 쓰는 저장소 ---------- */
  GL.store = {
    pots: [], managedPots: [], notices: [], announcements: [], advices: [], posts: [], weekly: [],
    user: null, // 내 정보(객체). 서버에서는 [ {...} ] 로 받아 첫 번째 값을 써요
    visuals: {}, // 화분별 이미지 설정 { 화분id: { icon, color, photo } }
    loaded: {}, // 이름별 로딩 완료 여부
    loading: {}
  };

  /* 알림 설정 (알림함의 '알림 설정'과 계정 패널이 같은 값을 써요) */
  GL.settings = { dry: true, wet: true, offline: true, advice: false, kakaoConsent: false };

  /* 화면 옵션: 이 브라우저에만 기억해요 (저장이 안 되는 환경이면 기본값을 써요) */
  var PREF_KEY = 'glog.prefs';
  var DEFAULT_PREFS = {};
  GL.prefs = (function () {
    try { return Object.assign({}, DEFAULT_PREFS, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return Object.assign({}, DEFAULT_PREFS); }
  })();
  GL.setPref = function (key, value) {
    GL.prefs[key] = value;
    try { localStorage.setItem(PREF_KEY, JSON.stringify(GL.prefs)); } catch (e) { /* 저장할 수 없어도 화면은 바뀌어요 */ }
  };

  /* 공지사항 읽음 표시: 읽은 공지 id는 이 브라우저에만 기억해요 (서버가 생기면 서버에 저장해도 돼요) */
  var ANN_KEY = 'glog.announcementsRead';
  GL.readAnnouncements = function () {
    try { return JSON.parse(localStorage.getItem(ANN_KEY) || '[]'); } catch (e) { return []; }
  };
  GL.unreadAnnouncements = function () {
    var read = GL.readAnnouncements();
    return GL.store.announcements.filter(function (a) { return read.indexOf(a.id) < 0; }).length;
  };
  GL.markAnnouncementsRead = function () {
    var read = GL.readAnnouncements();
    GL.store.announcements.forEach(function (a) { if (read.indexOf(a.id) < 0) read.push(a.id); });
    try { localStorage.setItem(ANN_KEY, JSON.stringify(read)); } catch (e) { /* 저장할 수 없어도 계속해요 */ }
  };

  /* names를 모두 받아오면 done()을 불러요. 이미 받은 데이터는 다시 받지 않아요. */
  var waiters = [];
  function flush() {
    waiters = waiters.filter(function (w) {
      if (!GL.isLoaded(w.names)) return true;
      w.done();
      return false;
    });
  }
  GL.load = function (names, done) {
    if (GL.isLoaded(names)) return true;
    waiters.push({ names: names, done: done });
    names.forEach(function (n) {
      if (GL.store.loaded[n] || GL.store.loading[n]) return;
      GL.store.loading[n] = true;
      request(n).then(function (rows) {
        if (n === 'user') GL.store.user = rows[0] || { name: '', role: '', email: '' };
        else GL.store[n] = rows;
        GL.store.loaded[n] = true;
        GL.store.loading[n] = false;
        flush();
      });
    });
    return false;
  };

  GL.isLoaded = function (names) {
    return names.every(function (n) { return GL.store.loaded[n]; });
  };

  GL.resetData = function () {
    ['pots', 'managedPots', 'notices', 'announcements', 'advices', 'posts', 'weekly'].forEach(function (n) { GL.store[n] = []; });
    GL.store.user = null;
    GL.store.visuals = {};
    GL.store.loaded = {};
    GL.store.loading = {};
    waiters = [];
  };
})();
