# g-log 프론트엔드 (6차)

5차(g-log_5th)를 바탕으로 팀 피드백(5차·sh 비교)을 반영한 버전이에요. React 없이 브라우저에서 바로 돌아가요.

## 6차에서 바뀐 점
- 전체: 위쪽 메뉴 → **왼쪽 사이드바**(모바일은 위쪽 줄 + 아래 메뉴, 데스크톱은 로고 옆 버튼으로 **접기/펴기** — 접으면 아이콘만, 고른 상태는 브라우저에 기억), **브랜드 로고 복원**(`img/logo.png`, 파비콘 `img/mark.png`), **밝은 초록 브랜드 색**(`css/input.css`의 `@theme`), 작은 글씨 키움(9~11px → 12~13px, 흐린 회색 글자 진하게), 모든 화면을 `ui.Page` + `ui.PageHeader` + `ui.SectionHead`로 같은 여백·정렬, 한국어 줄바꿈(`word-break: keep-all`). 로그인 화면은 디자인 유지, 로고만 교체.
- 대시보드: **1920×1080 한 화면 배치**(g-log_5th 참고). 1줄: 확인할 화분 + **가로 스크롤 빠른 선택** | 상태 요약 5칸(건조·과습·적정·**오프라인(보라)**·센서 연결, 누르면 내 식물 필터로 이동) | **수분 그래프**(Y축 %, 적정 범위 띠 + 점선 경계 + 라벨). 2줄: **모든 화분 물주기 일정 표**(다음 예상 날짜·남은 날) | 오늘 챙길 일. 배치는 `css/input.css`의 `.dash-*` 규칙.
- 내 식물: 수집 상태 요약 유지, **식물별 수집 상태 펼치기/접기**(모두 펼치기·접기).
- 알림함: 위쪽 종 버튼 → **읽지 않은 알림 팝오버(논모달)**, 버튼은 오른쪽 아래 `읽음`(테두리) · `화분 보기`(초록)으로 통일, 알림 설정 유지.
- 조언 기록: 5차 디자인 유지 + **도움이 된 조언만** 필터, 기록 개수 표시, 조언 문장 줄바꿈 개선.
- 커뮤니티: **글 접기(3줄 + 더 보기)**, **유형 필터**(모든 글·그래프 첨부·사진 첨부·내가 쓴 글), 글쓰기의 그래프 첨부를 **식물 선택 / 기간 선택**으로 분리(미리보기 포함).
- 계정: 사이드바(모바일은 위쪽)의 계정 버튼 → **계정 패널**(프로필·알림 설정·계정 관리·로그아웃). `#/account` 화면도 그대로 있어요.

## 실행
`index.html`을 서버로 띄우면 돼요. (예: `python3 -m http.server`) 별도 빌드 없이 `css/style.css`가 이미 들어 있어요.
디자인 클래스(Tailwind)를 고쳤다면 `npm install` 후 `npm run build:css`로 `css/style.css`를 다시 만들어요.

## 폴더
- `index.html` : 뼈대 (로그인 / 서비스 화면 / 모달 자리)
- `css/input.css` → `css/style.css` : 스타일 원본과 결과물
- `js/icons.js` 아이콘 · `js/data.js` 데이터(예시/서버) · `js/ui.js` 공통 컴포넌트 · `js/chart.js` 그래프
- `js/core.js` 클릭/입력 이벤트 연결 · `js/app.js` 로그인·사이드바·팝오버·주소(#/...) 이동
- `img/logo.png` 로고 · `img/mark.png` 새싹 표시(파비콘)
- 화면: `dashboard.js` `pots.js` `pot-detail.js` `notifications.js` `advice.js` `community.js` `account.js`

## 데이터를 [] 로 받는 방법 (js/data.js)
- 화면은 서버 데이터를 항상 배열로 받아요. 한 건이어도 `[ {...} ]` 형태예요. 배열이 아니거나 실패하면 `[]`로 처리해요.
- 지금은 `GL.config.useMock = true`라서 예시 데이터를 돌려줘요. 백엔드가 준비되면 `false`로 바꾸고 `ENDPOINTS` 주소만 맞추면 돼요.
- 데이터가 오는 동안에는 모든 화면이 스켈레톤을 보여줘요 (`GL.load` → `need` 목록).

## 컴포넌트 (js/ui.js)
모두 "옵션 객체를 받아 HTML 문자열을 돌려주는 함수"예요. 화면에서는 `GL.ui.이름({ 옵션 })`으로 써요. 클릭은 `data-action`, 입력은 `data-input`으로 연결해요.

| 이름 | 용도 | 주요 옵션 |
|---|---|---|
| Skeleton | 로딩 막대 | cls |
| Page / SectionHead / Logo | 화면 틀, 목록 위 제목+개수, 로고 | header, body / title, sub, count / size |
| Card | 회색 바깥 + 흰 안쪽 카드 | body, cls |
| CollapsibleCard | 접고 펴는 카드 | title, sub, open, action, body |
| Toggle | 스위치 | checked, action, key, label |
| StatusChip / ToneChip / ToneBadge / Tag | 상태·분류 라벨 | status / tone / label |
| FilterChips / Tabs / Segmented | 고르기 | items, value, action |
| PageHeader / PrimaryButton / Empty | 화면 제목, 버튼, 빈 화면 | eyebrow, title, action 등 |
| Avatar | 이름 첫 글자 동그라미 | name, size(sm·md·lg·xl) |
| ListRow / List | 목록 한 줄 / 목록 | icon, label, sub, value, right, action, chevron |
| BarRow | 막대 한 줄 | label, value, max, color |
| Stat / StatTile | 큰 숫자 | label, value, size / sub, status |
| PotSelectCard / CheckRow | 대시보드 화분 선택, 체크 줄 | pot, active / key, title, done |
| NavMenu | 사이드바/아래 메뉴 | items, active, variant(side·bottom), badges(숫자), collapsed(접힌 사이드바: 아이콘만) |
| PostItem | 커뮤니티 글 | post, variant(feed·row·compact), toggleAction, expanded |
| Field / PhotoPicker / FormActions / TextField | 입력 폼 | type, label, name, value, options |
| ModalShell / ModalClose | 모달 틀 | body, labelledby |

새 화면에서는 먼저 여기 있는 걸 쓰고, 없으면 `ui.js`에 추가해요. 화면 파일 안에는 그 화면에만 필요한 조립만 남겨요.
주의: Tailwind 클래스는 문자열을 이어 붙여 만들면 CSS에 안 들어가요. 값마다 다른 클래스는 통째로 적어 두세요(`SEG_COLS`, `BAR_COLS` 참고).

## 주소
`#/` 대시보드 · `#/pots` 화분 · `#/pots/번호` 화분 상세 · `#/notifications` 알림함 · `#/advice` 조언 기록 · `#/community` 커뮤니티 · `#/community/글번호` 글 상세 · `#/account` 계정

## 커뮤니티 (js/community.js)
- 목록(분류 탭·검색) / 글 상세(공감·댓글·삭제·카카오톡 공유 예시) / 글쓰기 창.
- 글 데이터는 `GL.store.posts` 배열(댓글은 글 안의 `comments` 배열)이에요. 주소는 `ENDPOINTS.posts`.
- 글쓰기·공감·댓글·삭제는 지금 화면 안에서만 바뀌어요. 백엔드가 생기면 community.js 위쪽 "저장소 변경" 함수에서 서버로 보내면 돼요.
- 그래프는 글을 올리는 시점의 값으로 고정해서 붙이고, 센서 번호/등록 코드는 글에 담지 않아요.
- 어디서든 `GL.community.openWrite({ potId, category })`로 글쓰기 창을 열 수 있어요. (화분 상세의 "커뮤니티에 기록 공유"가 이걸 써요)
- 카카오톡 공유는 사용자가 직접 버튼을 눌렀을 때만 동작하고, 지금은 안내 문구만 떠요.

## 물주기 계산 (js/ui.js `GL.watering`)
- 서버는 화분마다 `watering: { lastAt(마지막 물준 시각), intervalDays(평균 간격) }`만 주면 돼요.
- 화면은 `GL.watering(pot)`으로 `마지막 물주기 · 평균 간격 · 다음 예상 날짜 · 남은 날`을 계산해요.

## 설정 값
- `GL.settings` (data.js): 알림 설정 + 카카오톡 메시지 동의. 알림함 '알림 설정'과 계정 패널이 같이 써요.
- `GL.prefs` (data.js): 이 브라우저에만 기억하는 화면 옵션(대시보드 커뮤니티 글 보이기).
