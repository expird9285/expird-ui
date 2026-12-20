#!/usr/bin/env node
// 서비스의 CSS·HTML·JSX에서 expird-ui 규칙을 어긴 곳을 찾는다.
// 사용법: npx expird-ui <파일이나 폴더>...   예외로 둘 줄에는 주석으로 `ex-allow: 이유`를 단다.
import { readFile, readdir, realpath, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { argv, cwd, exit } from 'node:process'
import { pathToFileURL } from 'node:url'

const color = /#[0-9a-f]{3,8}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(/i

/** css: 선언 한 줄을 본다. markup: HTML·JSX·글자를 본다. */
export const rules = [
  { id: 'gradient', css: /\b(?:linear|radial|conic)-gradient\(/, say: '배경은 --ex-bg, --ex-surface, --ex-selected 같은 한 가지 색으로 칠합니다.' },
  { id: 'blur', css: /backdrop-filter\s*:(?!\s*none)/, say: '떠 있는 것은 --ex-overlay와 --ex-shadow로 구분합니다.' },
  { id: 'color', css: (line) => color.test(line.replace(/url\([^)]*\)/g, '')) && !/^\s*--ex-/.test(line), say: '색은 --ex- token으로 씁니다.' },
  { id: 'font-size', css: /(?:^|[\s;{])font-size\s*:(?!\s*(?:inherit|0\b))/, say: '크기는 font: var(--ex-text-14)처럼 여섯 단계에서 고릅니다.' },
  { id: 'font-family', css: /(?:^|[\s;{])font-family\s*:(?!\s*(?:inherit|var\(--ex-))/, say: '글꼴은 --ex-font와 --ex-mono만 씁니다.' },
  { id: 'radius', css: (line) => [...line.matchAll(/border(?:-[a-z]+)*-radius\s*:\s*([^;}]+)/g)].some(([, v]) => [...v.matchAll(/(\d*\.?\d+)(px|rem|em)/g)].some(([, n, u]) => Number(n) * (u === 'px' ? 1 : 16) > 4)), say: '모서리는 --ex-radius를 씁니다.' },
  { id: 'uppercase', css: /text-transform\s*:\s*uppercase/, say: '이름은 쓴 그대로 보여 주고, 부가 정보는 제목 아래에 둡니다.' },
  { id: 'shadow', css: /box-shadow\s*:(?!\s*(?:none|var\(--ex-shadow\)|inset))/, say: '그림자는 떠 있는 것에만, --ex-shadow로 넣습니다.' },
  { id: 'side-line', css: /border-(?:left|inline-start)(?:-width)?\s*:\s*(?:[2-9]|\d{2,})px/, say: '선택은 --ex-selected 배경, 주의는 아이콘과 굵은 글자로 보여 줍니다.' },
  { id: 'loop', css: (line) => /animation(?:-iteration-count)?\s*:[^;]*\binfinite\b/.test(line) && !/ex-spin/.test(line), say: '움직임은 사용자의 조작에 한 번만 반응합니다. 로딩에는 .ex-spinner를 씁니다.' },
  { id: 'emoji', markup: /(?![\u00a9\u00ae\u2122\u203c\u2049\u2139\u2194-\u21aa\u2600-\u2604\u260e\u2611\u2640\u2642\u2660-\u2666\u2714\u2716])[\p{Extended_Pictographic}]/u, say: '기능이 있으면 ex-icon을, 없으면 글자만 씁니다.' },
  { id: 'nested-card', markup: /class(?:Name)?=["'`][^"'`]*\bcard\b/, say: '구역은 여백과 선으로 나눕니다. 상자는 하나씩 고르거나 옮기는 대상에만 씁니다.' },
]

const cssFiles = new Set(['.css', '.scss'])
const mixedFiles = new Set(['.html', '.vue', '.svelte', '.jsx', '.tsx', '.js', '.ts', '.mjs'])
const skipped = new Set(['node_modules', 'dist', 'build', 'fonts', '.git', '.wrangler'])

const spaces = (text) => text.replace(/[^\n]/g, ' ')
// 앞이 글자나 따옴표인 /*는 주석이 아니라 accept="image/*" 같은 값이다.
const blockComment = /(?<![\w"'*])\/\*[\s\S]*?\*\//g

/** JSX의 style={{ borderRadius: 12 }}를 CSS 선언으로 바꾼다. */
const fromJsx = (body) => body
  .replace(/([a-z])([A-Z])(?=\w*\s*:)/g, (_, a, b) => `${a}-${b.toLowerCase()}`)
  .replace(/(:\s*\d+(?:\.\d+)?)\s*(?=,|$)/gm, '$1px')
  .replace(/["'`]/g, '').replace(/,(?=\s*[\w-]+\s*:)/g, ';')

/** 파일을 CSS만 남긴 글과 나머지 글로 나눈다. 줄 번호는 그대로다. */
function split(text, ext) {
  if (cssFiles.has(ext)) return { css: text.replace(/\/\*[\s\S]*?\*\//g, spaces), markup: '' }
  const clean = text.replace(/<!--[\s\S]*?-->/g, spaces)
  const css = []
  const keep = (start, body) => { css.push([start, body]) }
  let markup = clean.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (all, open, body, close, at) => {
    keep(at + open.length, body.replace(/\/\*[\s\S]*?\*\//g, spaces))
    return open + spaces(body) + close
  })
  markup = markup.replace(blockComment, spaces)
  for (const m of markup.matchAll(/\bstyle=(["'])([\s\S]*?)\1/g)) keep(m.index + 7, m[2])
  for (const m of markup.matchAll(/\bstyle=\{\{([\s\S]*?)\}\}/g)) keep(m.index + 8, fromJsx(m[1]))
  const lines = text.split('\n').map(() => '')
  for (const [start, body] of css) {
    const first = text.slice(0, start).split('\n').length - 1
    body.split('\n').forEach((line, i) => { lines[first + i] += `${line};` })
  }
  return { css: lines.join('\n'), markup }
}

const allow = /ex-allow:\s*(?!\*\/|-->)\S/
const onlyComment = /^\s*(?:\{?\/\*.*\*\/\}?|<!--.*-->|\/\/.*)\s*$/

/** 한 파일의 내용을 검사해 [{ line, id, say }]를 돌려준다. */
export function checkText(text, ext) {
  const raw = text.replaceAll('\r\n', '\n')
  const { css, markup } = split(raw, ext)
  const [cssLines, markupLines] = [css.split('\n'), markup.split('\n')]
  const found = []
  raw.split('\n').forEach((line, i, all) => {
    // 같은 줄의 주석은 그 줄만, 혼자 있는 주석은 다음 줄을 예외로 둔다.
    if (allow.test(line) || (allow.test(all[i - 1] ?? '') && onlyComment.test(all[i - 1]))) return
    for (const rule of rules) {
      const target = (rule.css ? cssLines : markupLines)[i] ?? ''
      const test = rule.css ?? rule.markup
      if (typeof test === 'function' ? test(target) : test.test(target)) found.push({ line: i + 1, id: rule.id, say: rule.say })
    }
  })
  return found
}

async function* walk(path) {
  if ((await stat(path)).isFile()) { yield path; return }
  for (const entry of await readdir(path, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue
    const child = join(path, entry.name)
    if (entry.isDirectory()) yield* walk(child)
    else if (cssFiles.has(extname(entry.name)) || mixedFiles.has(extname(entry.name))) yield child
  }
}

// npm이 만든 바로 가기(symlink)로 실행해도 자기 자신인지 알아본다.
if (argv[1] && import.meta.url === pathToFileURL(await realpath(argv[1]).catch(() => argv[1])).href) {
  const targets = argv.slice(2)
  let count = 0
  let files = 0
  for (const target of targets.length ? targets : [cwd()]) {
    for await (const file of walk(target)) {
      files++
      for (const { line, id, say } of checkText(await readFile(file, 'utf8'), extname(file))) {
        count++
        console.log(`${file}:${line}  [${id}] ${say}`)
      }
    }
  }
  console.log(count ? `\n${files}개 파일에서 ${count}곳을 고쳐야 합니다.` : `${files}개 파일이 규칙에 맞습니다.`)
  exit(count ? 1 : 0)
}
