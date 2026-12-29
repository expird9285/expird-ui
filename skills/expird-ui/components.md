# 부품

모양과 전체 HTML은 저장소의 `index.html`에서 본다. 여기에는 구조와, 보기만 해서는 알 수 없는 약속을 적는다.
React에서도 같은 class와 속성을 쓴다(`class` → `className`, `for` → `htmlFor`).

## 1. 버튼

```html
<button class="ex-button" data-variant="primary">저장</button>
```

- `data-variant`: 없음(기본), `primary`(한 화면에 하나), `quiet`(표와 목록 안), `danger`(위험한 동작을 여는 버튼), `danger-solid`(확인 창에서 확정하는 버튼)
- 아이콘만 있으면 `data-icon-only`와 `aria-label`. 처리 중이면 `aria-busy="true"`(원이 돌고, 초점은 남은 채 click과 Enter 제출이 막힌다). `requestSubmit()`처럼 코드로 보내는 것은 막지 않으므로 서비스에서도 중복 요청을 막는다.
- 아이콘: `<span class="ex-icon ex-icon-add" aria-hidden="true"></span>`. 이름은 `icons.css`에 있다.

## 2. 입력창, 3. 선택 상자

```html
<div class="ex-field">
  <label class="ex-label" for="days">대여 기간</label>
  <input class="ex-input" id="days" aria-describedby="days-hint">
  <p class="ex-hint" id="days-hint">30일까지 입력할 수 있습니다.</p>
</div>
```

- `input`, `textarea`, `select` 모두 `ex-input`. 여러 개는 `ex-form`으로 감싸면 두 열이 되고, `data-wide`인 칸은 한 줄을 다 쓴다.
- 오류는 `aria-invalid="true"`와 `<p class="ex-error">`. 정적 화면에서는 `setError(input, '이름을 입력하세요.')`가 둘을 함께 처리하고, 빈 글자를 주면 지운다. 불러오기: bundler는 `import { setError } from 'expird-ui'`, 정적 HTML은 `<script type="module">` 안에서 `import { setError } from 'https://cdn.jsdelivr.net/gh/expird9285/expird-ui@v0.2.0/expird-ui.js'`.
- 선택지가 5개 이하면 선택 상자 대신 라디오로 모두 보여 준다.

## 4. 체크·스위치

```html
<label class="ex-check"><input type="checkbox">알림 받기</label>
<label class="ex-switch"><input type="checkbox" role="switch">대여 받기</label>
```

라디오도 `ex-check`. 체크는 저장할 때, 스위치는 누르는 즉시 적용되는 설정에 쓴다.

## 5. 탭

```html
<div class="ex-tabs" role="tablist" aria-label="장비 정보">
  <button role="tab" aria-selected="true" aria-controls="p1">정보</button>
  <button role="tab" aria-selected="false" aria-controls="p2" tabindex="-1">기록</button>
</div>
```

- 선택 배경은 저절로 따라 움직인다(CSS anchor를 모르는 브라우저에서는 바로 바뀐다). 좌우 화살표 이동도 들어 있다(이동하면 바로 click을 보낸다).
- `data-auto`를 붙이면 `aria-controls`가 가리키는 영역까지 바꿔 준다. React에서는 붙이지 말고 상태로 바꾼다.
- 목록을 거르는 단추 묶음은 `role="group"`과 `aria-current="true"`로 같은 모양을 쓴다.

## 6. 메뉴

- 화면 이동: `<nav class="ex-nav" aria-label="주 메뉴"><a aria-current="page">…</a></nav>`. 개수는 `<span class="ex-count" aria-label="확인할 대여 2건">2</span>`.
- 동작 모음: 버튼의 `popovertarget="id"`와 `<div class="ex-menu" id="id" popover>`. 위치, 화살표 이동, 고른 뒤 닫기가 들어 있다. 위험한 동작은 `<hr>` 아래에 `data-variant="danger"`로 둔다.
- 좁은 화면에서 `ex-nav`와 `ex-tabs`가 옆으로 넘치면 가려진 쪽이 흐려지고 화살표가 저절로 생긴다(0.3.0부터). 배경이 `--ex-bg`가 아닌 곳에 두면 감싼 요소에 `--ex-ground`로 그 배경색을 알려 준다.
- 화면이 6개 이상이면 아래쪽 메뉴 `ex-dock`을 더한다(0.3.0부터). `ex-app` 바로 안, `ex-main` 뒤에 둔다. 820px보다 좁을 때만 보이고, 그때 위쪽 `ex-nav`는 숨는다.

```html
<nav class="ex-dock" aria-label="주요 화면">
  <a href="/" aria-current="page"><span class="ex-icon ex-icon-home" aria-hidden="true"></span><span>홈</span></a>
  <a href="/loans"><span class="ex-icon ex-icon-clipboard" aria-hidden="true"></span><span>대여</span><span class="ex-count" aria-label="확인할 대여 2건">2</span></a>
  <button type="button" data-open="all-menu" aria-haspopup="dialog"><span class="ex-icon ex-icon-more-horizontal" aria-hidden="true"></span><span>더보기</span></button>
</nav>
<dialog class="ex-dialog" id="all-menu" aria-labelledby="all-menu-title">
  <div class="ex-head">
    <h2 class="ex-heading" id="all-menu-title">메뉴</h2>
    <button type="button" class="ex-button" data-variant="quiet" data-icon-only data-close aria-label="닫기"><span class="ex-icon ex-icon-dismiss" aria-hidden="true"></span></button>
  </div>
  <nav class="ex-nav" aria-label="모든 메뉴"><a href="/" aria-current="page" data-close>홈</a>…</nav>
</dialog>
```

- `ex-dock`에는 자주 쓰는 화면 4개까지와 "더보기"를 둔다. 글자는 아이콘 다음에 `span`으로 감싼다. 지금 화면이 "더보기" 안에 있으면 그 버튼에 `aria-current="true"`를 붙이고 글자를 화면 이름으로 바꾼다.
- 주소의 `#`만 바뀌는 서비스에서는 "모든 메뉴"의 링크에 `data-close`를 붙여 고른 뒤 닫히게 한다.

## 7. 목록

```html
<ul class="ex-list">
  <li><button class="ex-row" aria-pressed="false">
    <span class="ex-row-main"><span>소니 A7 IV</span><span>카메라, 선반 1</span></span>
    <span class="ex-row-end"><span class="ex-state" data-kind="warn"><span class="ex-icon ex-icon-clock" aria-hidden="true"></span>오늘 반납</span></span>
  </button></li>
</ul>
```

- `ex-row`는 `a`, `button`, `label`, `div` 어디에나 붙인다. 안에 버튼을 둘 행은 `div`로 만든다.
- 고른 행: `aria-pressed`, `aria-current`, `aria-selected` 중 맞는 것을 `"true"`로.
- `ex-state`: 평소에는 글자만, `data-kind="warn"`과 `"error"`에는 아이콘을 함께 둔다.

## 8. 표

```html
<div class="ex-table-wrap"><table class="ex-table">…</table></div>
```

숫자 칸은 `th`와 `td` 모두 `data-num`. 순서를 바꾸는 열은 `<th aria-sort="ascending"><button class="ex-sort">이름</button></th>`이고, 실제 정렬은 서비스가 한다. 넓은 표는 감싼 요소 안에서만 옆으로 넘어간다.

## 9. 항목 격자

`<ul class="ex-grid"><li><a class="ex-item">` 안에 `ex-item-media`(이미지), `ex-item-name`, `ex-item-meta` 순서로 둔다. 휴대폰에서도 두 칸이 된다(0.3.0부터).

## 10. 대화상자

```html
<button class="ex-button" data-variant="danger" data-open="del">삭제</button>
<dialog class="ex-dialog" id="del" aria-labelledby="del-title">
  <h2 class="ex-heading" id="del-title">맨프로토 055를 삭제할까요?</h2>
  <p>대여 기록 104건도 함께 삭제되며 되돌릴 수 없습니다.</p>
  <form method="dialog" class="ex-actions">
    <button class="ex-button" autofocus>취소</button>
    <button class="ex-button" data-variant="danger-solid" value="delete">삭제</button>
  </form>
</dialog>
```

결과는 `close` event에서 `dialog.returnValue`로 읽는다. 다시 열기 전에 `returnValue = ''`로 비운다. 입력창이 있는 대화상자에서는 Enter가 첫 제출 버튼을 누르므로 취소를 `<button type="button" data-close>`로 만든다. React에서는 ref의 `showModal()`을 쓴다.

## 11. 알림 문구

`<p class="ex-message" role="status">`, 오류는 `role="alert" data-kind="error"`. 누른 버튼 가까이에 두고, 화면 전체에 해당하면 `data-wide`를 붙여 본문 맨 위에 둔다. 떠오르는 알림(toast)은 없다.

## 12. 빈 화면·로딩·오류

- 빈 화면: `<div class="ex-blank"><p>…</p><button class="ex-button">…</button></div>`, 오류는 `data-kind="error" role="alert"`와 "다시 시도" 버튼
- 로딩: `<p class="ex-loading" role="status"><span class="ex-spinner" aria-hidden="true"></span>장비 불러오는 중</p>`. 이미 자료가 보이면 새로 불러오는 동안 그대로 둔다.
- 진행률을 알면 `<progress class="ex-progress" max="100" value="64">`와 숫자를 함께 쓴다.

## 13. 차트

```html
<ex-chart type="line" label="월별 대여 횟수" unit="회" height="200">
  <table class="ex-table">
    <thead><tr><th>월</th><th data-num>올해</th><th data-num>작년</th></tr></thead>
    <tbody><tr><th>11월</th><td data-num>22</td><td data-num>15</td></tr></tbody>
  </table>
</ex-chart>
```

- 표가 원본이다. 첫 열은 이름, 나머지 열이 선이다. 표를 바꾸면 다시 그린다. JavaScript가 없으면 표가 보인다.
- 보이는 글자가 숫자로 읽히지 않으면(`1시간 5분`) `<td data-value="65">`로 값을 따로 준다. 이때 값 상자에는 칸의 글자가 그대로 보인다. 빈 칸은 선이 끊긴다.
- `type="line"`은 변화, `type="bar"`는 크기 비교. 선은 4개까지, 막대는 0 이상의 값이 든 열 하나만이다. 벗어나면 표만 보이므로 차트를 나눈다.
- 세로축은 0부터 시작한다. 온도처럼 0이 기준이 아닌 값만 `zero="false"`.

## 14. 날짜 선택

```html
<div class="ex-field">
  <label class="ex-label" for="due">반납일</label>
  <ex-date><input class="ex-input" id="due" name="due" min="2026-12-01" max="2027-03-31"></ex-date>
</div>
```

값은 항상 `YYYY-MM-DD`. 직접 쓴 값은 `change` 때 형식을 맞추고, 틀리면 오류 문구를 보이고 제출 버튼으로 하는 form 제출을 막는다. 코드로 값을 바꾼 뒤 바로 확인하려면 `document.querySelector('ex-date').validate()`(올바르면 `true`). 예약이 찼다는 것처럼 서비스가 `setCustomValidity`와 `setError`로 건 오류는 지우지 않으므로 서비스가 지운다. `input`은 `type`을 비워 둔다(`type="date"`를 쓰면 브라우저 달력이 겹친다).

## 15. 파일 업로드

```html
<ex-upload max-size="10">
  <label class="ex-upload-zone">
    <span class="ex-icon ex-icon-arrow-upload" aria-hidden="true"></span>
    <b>사진 선택</b><span>JPG, PNG, 10MB 이하</span>
    <input type="file" accept=".jpg,.jpeg,.png" multiple>
  </label>
</ex-upload>
```

- `change`에서 `input.files`를 읽으면 형식과 크기(MB)가 맞는 파일만 들어 있다. 모두 걸러지면 비어 있다. 서버에서도 다시 검사한다.
- 올린 뒤 `document.querySelector('ex-upload').clear()`로 비운다. 서비스가 목록을 직접 그리면 `no-list`를 붙인다.

## 16. 상태 요약 (0.2.0부터)

```html
<div class="ex-status" data-kind="error">
  <div class="ex-status-main">
    <p class="ex-status-name"><span class="ex-icon ex-icon-error-circle" aria-hidden="true"></span>대여 멈춤</p>
    <p>예약 목록을 저장할 공간이 없습니다. <a href="/storage">공간 늘리기</a></p>
  </div>
  <div class="ex-actions"><button class="ex-button">다시 시작</button></div>
</div>
```

- 화면이 다루는 대상이 하나일 때 맨 위에 한 번만 쓴다. 여러 대상의 상태는 목록의 `ex-state`로 보여 준다.
- 평소에는 `data-kind` 없이 글자만, `"warn"`과 `"error"`에는 아이콘을 함께 둔다. 오류의 설명에는 원인과 해결할 곳의 링크를 쓴다.
- 버튼은 지금 쓸 수 있는 것만 둔다. 드물거나 위험한 동작은 `ex-menu`에 넣는다.
- 화면을 보는 동안 상태가 바뀌면 `ex-status-name`에 `role="status"`를 붙인다.

## 틀과 글자

- 도구 화면: `ex-app` > `ex-side`(`ex-brand`, `ex-nav`) + `main.ex-main`. 820px보다 좁으면 메뉴가 위로 올라간다. 화면이 많으면 `ex-dock`을 쓴다.
- `ex-head`: 왼쪽 제목과 오른쪽 버튼. `ex-section`: 구역. `ex-toolbar`: 검색과 거르기 한 줄. `ex-savebar`: 바닥에 붙는 저장 줄. `ex-facts`: `dl`로 쓰는 이름과 값. 이름과 값을 `div`로 묶어도 된다.
- 짧은 수치 2~5개를 한 줄에 놓으려면 `<dl class="ex-facts" data-inline>`(0.2.0부터). 이때는 `<div><dt>메모리</dt><dd>6.8 / 12.0 GB</dd></div>`처럼 꼭 묶는다.
- `ex-facts`, `ex-tabs`, `ex-status` 아래에는 여백이 들어 있으므로 서비스 CSS에서 더하지 않는다(0.2.0부터).
- 글자: `ex-display`, `ex-title`, `ex-heading`, `ex-prose`, `ex-dim`, `ex-num`(숫자 자릿수 맞춤), `ex-code`, `ex-sr`(화면낭독기만)
- 테마를 고정하려면 `<html data-theme="dark">`, 밀도는 `data-density="regular"`. 일부 영역에만 붙여도 된다. `data-theme`을 붙인 영역은 바탕과 글자색도 함께 바뀐다(0.3.0부터).
