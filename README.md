# g-log_design

화분에 꽂은 토양 수분 센서 값을 보여 주는 **실내 식물 수분 관리 서비스**의 화면이에요.
React 같은 프레임워크 없이 순수 JavaScript로 만들었고, 브라우저에서 바로 돌아가요. 지금은 예시 데이터로 동작하고, 백엔드가 준비되면 주소만 바꿔 연결할 수 있어요.

## 바로 실행하기

```bash
python3 -m http.server 5176
```

브라우저에서 `http://localhost:5176`을 열면 돼요. `css/style.css`가 이미 빌드되어 있어서 따로 빌드할 필요는 없어요.
로그인은 시연용이라 카카오 버튼을 누르거나 형식만 맞춰 입력하면 들어가져요.

### 스타일을 고쳤다면

디자인 클래스는 Tailwind CSS v4를 써요. `css/input.css`나 JS 안의 클래스 이름을 바꿨다면 `css/style.css`를 다시 만들어야 해요. (Node.js 필요)

```bash
npm install
```

```bash
npm run build:css
```

고치는 동안 계속 반영하려면 `npm run watch:css`를 써요.

> **주의** Tailwind는 파일 안에 **글자 그대로 적힌** 클래스만 CSS로 만들어요. `'h-' + size`처럼 이어 붙인 클래스는 빠져요. 값마다 다른 클래스는 통째로 적어 두세요. (`ui.js`의 `SEG_COLS`, `BAR_COLS` 참고)

## 화면

| 주소 | 화면 | 파일 | 하는 일 |
|---|---|---|---|
| (로그인 전) | 로그인 · 랜딩 | `login.js`, `css/login.css` | 첫 화면 + 서비스 소개(아래로 스크롤), 카카오/이메일 로그인, 회원가입·찾기 모달 |
| `#/` | 대시보드 | `dashboard.js` | 먼저 볼 화분, 상태 요약, 수분 그래프, 물주기 일정, 오늘 챙길 일 (1920×1080 한 화면) |
| `#/pots` | 내 식물 | `pots.js` | 화분 목록·상태 필터, 수집 상태 펼치기/접기, 화분 추가(센서 연결) 모달 |
| `#/pots/번호` | 화분 상세 | `pot-detail.js` | 현재 토양 수분, 수분 변화 그래프(24시간·7일), **적정 범위 설정 모달**, 측정 상태, AI 조언, 화분 이미지 바꾸기 |
| `#/notifications` | 알림함 | `notifications.js` | 내 화분의 건조·과습·오프라인·조언 알림, 필터, 알림 설정 |
| `#/advice` | 조언 기록 | `advice.js` | 받은 조언 목록, 화분 필터, 도움이 된 조언만 보기 |
| `#/community` | 커뮤니티 | `community.js` | 글 목록(분류·유형 필터, 검색), 글쓰기 모달(그래프·사진 첨부) |
| `#/community/글번호` | 글 상세 | `community.js` | 공감, 댓글, 삭제, 카카오톡 공유(안내) |
| `#/account` | 계정 | `account.js` | 프로필·이름 바꾸기, **커뮤니티 활동 모달**(내가 쓴 글·내 댓글·공감한 글), 카카오 연결, 로그아웃·탈퇴 |

화면 공통 요소:
- **사이드바** (데스크톱): 메뉴, 계정 버튼(누르면 계정 화면으로 이동), 로그아웃. 로고 옆 버튼으로 접고 펼 수 있고 상태는 브라우저에 기억돼요. 모바일에서는 위쪽 줄 + 아래 메뉴로 바뀌어요.
- **위쪽 줄**: 기능 찾기(`finder.js`, `Ctrl+K` / `⌘K`), 공지사항 팝오버(`announcements.js`).

## 폴더 구조

```
index.html            뼈대 (로그인 / 서비스 화면 / 모달·팝오버 자리)
css/
  input.css           스타일 원본 (Tailwind @theme 색 + 직접 쓴 규칙)
  style.css           빌드 결과물 (직접 고치지 않아요)
  login.css           로그인·랜딩 화면 전용 스타일
js/
  core.js             클릭·입력 이벤트 연결 (data-* 이름 → 함수)
  icons.js            아이콘 (GL.icon('plant', 20))
  data.js             데이터 계층 (예시 데이터 / 서버 주소 / 설정 값)
  ui.js               공통 컴포넌트, 모달, 토스트, 시간·물주기 계산
  chart.js            그래프 (SVG 문자열, 외부 라이브러리 없음)
  app.js              로그인 전환, 사이드바·위쪽 줄, 팝오버, 주소(#/...) 이동
  login.js            로그인·랜딩 화면
  announcements.js    공지사항 팝오버
  finder.js           기능 찾기
  dashboard.js pots.js pot-detail.js notifications.js advice.js community.js account.js   각 화면
img/                  로고(logo.png), 파비콘(mark.png), 로그인 배경(login-leaves.jpg)
DESIGN.md             색·글자·화면 구조 등 디자인 기준
```

`index.html`은 위 순서대로 스크립트를 불러오고, `app.js`가 마지막에 앱을 시작해요.

## 동작 방식

### 화면(page) 만들기
화면 하나는 `GL.pages`에 이런 모양으로 등록해요. 주소가 바뀌면 `app.js`가 해당 화면을 찾아 `#view`에 그려요.

```js
GL.pages.이름 = {
  need: ['pots', 'user'],              // 필요한 데이터 (data.js). 받는 동안 render가 스켈레톤을 그려요
  enter: function (params) {},         // 화면에 들어올 때 한 번 (선택)
  render: function () { return '<html 문자열>'; }
};
```

화면 안에서 값이 바뀌면 `GL.refresh()`로 다시 그려요. 사이드바·위쪽 줄은 `GL.renderChrome()`으로 다시 그려요.

### 이벤트
HTML에 `data-*` 이름을 적고, 같은 이름으로 함수를 등록하면 연결돼요. 다시 그려도 이벤트를 새로 붙일 필요가 없어요.

| HTML | 등록 |
|---|---|
| `data-action="이름"` (클릭) | `GL.on('이름', function (el, e) {})` |
| `data-input="이름"` (입력 중) | `GL.onInput('이름', fn)` |
| `data-change="이름"` (값 변경) | `GL.onChange('이름', fn)` |
| `data-submit="이름"` (폼 제출) | `GL.onSubmit('이름', fn)` |

### 모달 · 토스트
- `GL.modal.open(html, onClose)` / `GL.modal.set(html)`(내용만 바꾸기) / `GL.modal.close()` — 바깥을 누르거나 `Esc`로도 닫혀요. 틀은 `ui.ModalShell`, 닫기 버튼은 `ui.ModalClose`.
- `GL.toast('메시지')` — 아래쪽에 잠깐 뜨는 안내.

## 데이터 (js/data.js)

- 서버 응답은 **항상 배열**로 받아요. 한 건이어도 `[ {...} ]`이고, 배열이 아니거나 실패하면 `[]`로 처리해요.
- 지금은 `GL.config.useMock = true`라서 예시 데이터를 돌려줘요(`mockDelay` 동안 스켈레톤이 보여요). 백엔드가 준비되면 `false`로 바꾸고 `baseUrl`과 `ENDPOINTS` 주소만 맞추면 돼요.
- 받은 데이터는 `GL.store.이름`에 들어가고, 화면은 `GL.load([...], 콜백)` / `GL.isLoaded([...])`로 확인해요.

| 이름 | 주소 | 내용 |
|---|---|---|
| `pots` | `/pots` | 대시보드용 화분 요약 + 시간별/주간 수분값 + `watering` |
| `managedPots` | `/pots/managed` | 화분 목록·상세용 |
| `notices` | `/notices` | 알림함 알림 |
| `announcements` | `/announcements` | 공지사항 (최신순) |
| `advices` | `/advices` | 조언 기록 |
| `posts` | `/community/posts` | 커뮤니티 글 (댓글 `comments[]` 포함, 최신순) |
| `weekly` | `/notices/weekly` | 알림함 '지난 7일 요약' |
| `user` | `/me` | 내 정보 (배열의 첫 번째 값) |

### 물주기 계산
서버는 화분마다 `watering: { lastAt, intervalDays }`(마지막 물준 시각, 평균 간격)만 주면 돼요. 화면은 `GL.watering(pot)`으로 마지막 물주기 · 평균 간격 · 다음 예상 날짜 · 남은 날을 계산해요.

### 설정 값
- `GL.settings`: 알림 설정(건조·과습·센서 끊김·새 조언) + 카카오톡 메시지 동의. 알림함의 알림 설정과 계정 화면이 같이 써요.
- `GL.prefs` / `GL.setPref(키, 값)`: 이 브라우저에만 기억하는 화면 옵션.

### 아직 화면 안에서만 바뀌는 것
글쓰기·공감·댓글·삭제, 화분 이미지, 적정 범위 저장, 이름 바꾸기는 지금 화면 안에서만 바뀌어요(새로고침하면 처음으로). 백엔드가 생기면 각 화면 파일의 해당 함수에서 서버로 보내면 돼요. 커뮤니티는 `community.js` 위쪽 "저장소 변경" 함수가 그 자리예요.

## 커뮤니티 메모
- 그래프는 글을 올리는 시점의 값으로 **고정**해서 붙이고, 센서 번호·등록 코드는 글에 담지 않아요.
- 어디서든 `GL.community.openWrite({ potId, category })`로 글쓰기 창을 열 수 있어요. (화분 상세의 "커뮤니티에 기록 공유"가 이걸 써요)
- 카카오톡 공유는 사용자가 직접 버튼을 눌렀을 때만 동작하고, 지금은 안내 문구만 떠요.

## 공통 컴포넌트 (js/ui.js)

모두 "옵션 객체를 받아 HTML 문자열을 돌려주는 함수"예요. 화면에서는 `GL.ui.이름({ 옵션 })`으로 써요.
새 화면에서는 먼저 여기 있는 걸 쓰고, 없으면 `ui.js`에 추가해요. 화면 파일에는 그 화면에만 필요한 조립만 남겨요.

| 이름 | 용도 | 주요 옵션 |
|---|---|---|
| Page / PageHeader / SectionHead | 화면 틀, 화면 제목, 목록 위 제목+개수 | header, body / eyebrow, title / title, sub, count |
| Card / CollapsibleCard | 회색 바깥 + 흰 안쪽 카드 / 접고 펴는 카드 | body, cls / title, sub, open, action |
| Skeleton / Empty | 로딩 막대 / 빈 화면 | cls / title, sub |
| Logo / Avatar | 로고 / 이름 첫 글자 동그라미 | size, mark / name, size(sm·md·lg·xl) |
| PrimaryButton / Toggle | 주 버튼 / 스위치 | label, action / checked, action, key, label |
| StatusChip / ToneChip / ToneBadge / Tag | 상태·분류 라벨 | status / tone / label |
| FilterChips / Tabs / Segmented | 고르기 | items, value, action |
| ListRow / List | 목록 한 줄 / 목록 | icon, label, sub, value, right, action, data, chevron |
| BarRow / Stat / StatTile | 막대 한 줄 / 큰 숫자 | label, value, max / label, value, sub, status |
| PotSelectCard / CheckRow / PlantPictogram | 대시보드 화분 선택, 체크 줄, 식물 그림 | pot, active / key, title, done |
| NavMenu | 사이드바·아래 메뉴 | items, active, variant(side·bottom), badges, collapsed |
| PostItem | 커뮤니티 글 | post, variant(feed·row·compact), expanded |
| Field / TextField / PhotoPicker / FormActions | 입력 폼 | type, label, name, value, options |
| ModalShell / ModalClose | 모달 틀 / 닫기 버튼 | body, labelledby / size |

그래프는 `GL.chart`에 있어요: `trend`(대시보드), `history`(화분 상세), `snapshot`(커뮤니티 첨부), `sparkline`(화분 카드).

## 디자인 기준
색(`brand`, `offline` 등 Tailwind 색 이름), 글자 크기, 카드·격자 배치 기준은 [DESIGN.md](DESIGN.md)에 정리되어 있어요. 브랜드 색은 `css/input.css`의 `@theme`에서 바꿔요.
