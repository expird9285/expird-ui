---
name: expird-ui
description: expird-ui, the user's own design system (monochrome, dense, Wanted Sans, ex- classes). Use when building, restyling or reviewing any UI in the user's services, and when writing Korean text that appears on those screens.
---

# expird-ui

모든 서비스가 한 가족으로 보이게 하는 디자인 시스템. 1순위 목표는 **AI slop 탈피**, 2순위는 서비스 사이의 통일이다.
판단이 갈리면 장식을 빼고 내용과 정렬로 해결한다.

저장소: https://github.com/expird9285/expird-ui

## 순서

1. **연결한다.** 서비스에 expird-ui가 있으면 그 버전을 쓴다. 없으면 아래 중 하나로 넣고 `<body class="ex">`로 시작한다.
   - 정적 HTML:
     ```html
     <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/expird9285/expird-ui@v0.1.0/expird-ui.css">
     <script type="module" src="https://cdn.jsdelivr.net/gh/expird9285/expird-ui@v0.1.0/expird-ui.js"></script>
     ```
   - bundler: `npm i github:expird9285/expird-ui#v0.1.0` 후 `import 'expird-ui/expird-ui.css'`, `import 'expird-ui'`
   - CSP가 있으면 정적 HTML은 `style-src`·`font-src`·`script-src`에 `https://cdn.jsdelivr.net`을, 두 방법 모두 `img-src`에 `data:`를 허용해야 한다(아이콘).
2. **화면의 일을 한 문장으로 정한다.** 관리·편집이면 도구 화면, 소개·전시면 공개 화면이다. 아래 표의 틀을 쓴다.
3. **[components.md](components.md)를 읽고** 있는 부품으로 짠다. 서비스 CSS에는 배치와 개성 있는 요소만 남기고, 값은 모두 `--ex-` token으로 쓴다.
4. **문구를 쓴다.** 화면에 보이는 모든 글자를 아래 "문구"에 맞춘다.
5. **검사한다.** `npx github:expird9285/expird-ui#v0.1.0 <src 폴더>`가 통과하고, 실제 브라우저에서 light·dark, 너비 390px, Tab 키만으로 하는 조작, 빈 화면·로딩·오류 상태를 모두 본 뒤에 끝난 것으로 한다.

| | 도구 화면 | 공개 화면 |
|---|---|---|
| 틀 | `ex-app` + `ex-side` + `ex-main` | `ex-page` |
| 밀도 | 기본(32px) | `<html data-density="regular">`(40px) |
| 제목 | `ex-title` 20px | `ex-display` 28px |
| 본문 | 14px | `ex-prose` 16px |

터치 기기에서는 둘 다 44px로 저절로 커진다.

## 규칙

**색은 흑백이다.** 빨강(`--ex-bad`)은 오류와 되돌릴 수 없는 동작에만 쓴다. 주의는 아이콘과 굵은 글자, 성공은 "저장했습니다." 같은 글, 개수는 흑백 `ex-count`로 보여 준다. 사진, 제품 이미지, 개성 있는 요소 안에서는 원래 색을 지킨다.

**구역은 여백과 1px 선으로 나눈다.** 상자는 사용자가 하나씩 고르거나 옮기는 대상과 떠 있는 것(대화상자, 메뉴, 달력)에만 쓴다. 상자 안에 상자가 필요해 보이면 안쪽을 목록으로 바꾼다.

**여러 항목은 목록이나 표로 보여 준다.** `ex-grid`는 모습을 견줘야 하는 같은 종류의 실제 항목에만 쓴다. 기능 소개를 "아이콘 + 제목 + 설명" 칸으로 늘어놓고 싶어지면, 실제 화면 하나를 보여 주거나 문장으로 쓴다.

**제목이 먼저다.** 제조사, 분류, 날짜 같은 정보는 제목 아래에 흐린 보통 글자로 둔다.

**아이콘은 기능이 있는 곳에만 둔다.** 버튼, 이동 메뉴, 상태가 전부다. 구역 제목은 글자만 쓴다. 없는 아이콘은 비슷한 것으로 대신하지 말고 저장소의 `tools/icons.json`에 더한다.

**큰 숫자에는 근거를 붙인다.** 추이나 비교 기준이 화면에 함께 있을 때만 쓰고, 아니면 문장이나 `ex-facts`에 넣는다.

**내용이 첫 화면에 보인다.** 글자는 여섯 크기에서 고르고, 구역 사이는 32px이면 충분하다.

**선택은 회색 배경(`--ex-selected`)이고, 메뉴와 탭은 굵은 글자를 더한다.**

**움직임은 사용자의 조작에만, 0.2초 안에 반응한다.** 누름과 이동 표시는 부품에 이미 들어 있다.

**검은 버튼은 한 화면에 하나다.** 나머지는 기본이나 `quiet`을 쓴다.

**서비스마다 다른 것은 두 가지다.** 밀도, 그리고 그 서비스의 **실제 자료에서 나온 개성 있는 요소 하나**. 다른 서비스에 옮겨도 말이 되는 장식이면 개성이 아니다. 예: 대여 서비스의 기간 띠(`examples/manage.html`), 렌즈 서비스의 초점거리 축(`examples/public.html`).

규칙을 벗어나야 하면 그 줄에 `ex-allow: 이유`를 주석으로 남기고 사용자에게 알린다.

## 문구

짧은 합니다체로, 중립적으로 쓴다. 공개 화면도 같다.

- 쉬운 단어를 쓴다: "인증 토큰이 만료되었습니다" → "다시 로그인하세요."
- 화면에 이미 보이는 것은 설명하지 않는다. 지워도 뜻이 통하는 문장은 지운다.
- 버튼은 동작 이름이다: 저장, 삭제, 장비 추가. "확인"은 쓸 동작 이름이 없을 때만 쓴다.
- 상태는 명사형이다: 보관 중, 오늘 반납, 2일 연체.
- 오류에는 무슨 일인지와 할 일을 함께 쓴다: "저장하지 못했습니다. 인터넷 연결을 확인하고 다시 저장하세요."
- 빈 화면에는 상태와 다음 동작을 둔다: "등록한 장비가 없습니다." + [장비 추가]
- 확인 창의 제목에는 대상을 넣는다: "맨프로토 055를 삭제할까요?"
- 소개글에는 확인할 수 있는 사실을 쓴다: "혁신적인 경험" → "20mm부터 400mm까지 렌즈 6개입니다."

## 디자인 시스템을 고칠 때

저장소에서 고치고 `npm test`와 `npm run check`를 통과시킨다. 버전은 `package.json`, `expird-ui.css`, `expird-ui.js`, `README.md`, `index.html`, 이 파일에 함께 적혀 있고 테스트가 서로 같은지 확인한다. 배포는 `v0.1.0` 같은 tag이며, push와 tag는 사용자가 요청할 때 한다.
