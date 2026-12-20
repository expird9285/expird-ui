# expird-ui

흑백을 기본으로 하는 조밀한 웹 디자인 시스템입니다. CSS token, 부품 16종, 작은 JavaScript, AI agent용 Skill이 들어 있습니다.

## 쓰기

정적 HTML:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/expird9285/expird-ui@v0.2.0/expird-ui.css">
<script type="module" src="https://cdn.jsdelivr.net/gh/expird9285/expird-ui@v0.2.0/expird-ui.js"></script>
<body class="ex">
```

Vite 같은 bundler:

```sh
npm i github:expird9285/expird-ui#v0.2.0
```

```js
import 'expird-ui/expird-ui.css'
import 'expird-ui'
```

버전을 주소에 고정하므로 이 저장소가 바뀌어도 서비스는 그대로입니다. 새 버전은 서비스마다 번호를 바꿔 적용합니다.

## 문서

- 규칙과 문구: [skills/expird-ui/SKILL.md](skills/expird-ui/SKILL.md)
- 부품 사용법: [skills/expird-ui/components.md](skills/expird-ui/components.md)
- 실제 모습: 저장소를 받아 `python -m http.server` 실행 후 `index.html`

## AI agent에 설치

`skills/expird-ui` 폴더를 `~/.claude/skills/`에 복사하거나 연결합니다.

## 규칙 검사

```sh
npx github:expird9285/expird-ui#v0.2.0 src
```

## 개발

```sh
npm test
npm run check
npm run icons   # tools/icons.json을 고친 뒤
```

브라우저: Chrome, Edge, Firefox, Safari의 최근 버전. `light-dark()`와 popover를 지원해야 합니다.

## 라이선스

코드는 [MIT](LICENSE)입니다. [Wanted Sans](https://github.com/wanteddev/wanted-sans)는 [OFL 1.1](fonts/OFL.txt), [Fluent System Icons](https://github.com/microsoft/fluentui-system-icons)는 [MIT](tools/FLUENT-ICONS-LICENSE.txt)를 따릅니다.
