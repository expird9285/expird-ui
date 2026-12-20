import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { checkText } from '../tools/check.mjs'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const tokens = await read('tokens.css')

/** tokens.css의 light-dark() 값을 읽는다. */
const colors = Object.fromEntries([...tokens.matchAll(/(--ex-[a-z-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)/g)].map(([, name, light, dark]) => [name, { light, dark }]))
colors['--ex-on-bad'] = { light: '#ffffff', dark: '#ffffff' }

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

test('글자는 모든 바탕에서 4.5:1, 조작 요소의 테두리는 3:1을 넘는다', () => {
  const grounds = ['--ex-bg', '--ex-surface', '--ex-overlay', '--ex-hover', '--ex-selected']
  for (const theme of ['light', 'dark']) {
    const at = (name) => colors[name][theme]
    for (const ground of grounds) {
      for (const text of ['--ex-text', '--ex-dim', '--ex-bad']) {
        const ratio = contrast(at(text), at(ground))
        assert.ok(ratio >= 4.5, `${theme} ${text} / ${ground} = ${ratio.toFixed(2)}`)
      }
    }
    for (const ground of ['--ex-bg', '--ex-surface', '--ex-overlay']) {
      const ratio = contrast(at('--ex-line-strong'), at(ground))
      assert.ok(ratio >= 3, `${theme} --ex-line-strong / ${ground} = ${ratio.toFixed(2)}`)
    }
    assert.ok(contrast(at('--ex-on-bad'), at('--ex-bad-fill')) >= 4.5)
  }
})

test('버전이 모든 파일에서 같다', async () => {
  const { version } = JSON.parse(await read('package.json'))
  for (const path of ['expird-ui.css', 'expird-ui.js']) assert.ok((await read(path)).startsWith(path.endsWith('.css') ? `/* expird-ui ${version} ` : `// expird-ui ${version} `), path)
  for (const path of ['README.md', 'index.html', 'skills/expird-ui/SKILL.md']) {
    const used = [...(await read(path)).matchAll(/expird-ui[@#]v(\d+\.\d+\.\d+)/g)].map((m) => m[1])
    assert.ok(used.length && used.every((v) => v === version), `${path}: ${used}`)
  }
})

test('문서와 예시가 쓰는 class와 아이콘이 모두 있다', async () => {
  const css = await read('components.css') + await read('icons.css')
  for (const path of ['index.html', 'examples/manage.html', 'examples/edit.html', 'examples/public.html', 'expird-ui.js', 'skills/expird-ui/components.md']) {
    for (const [name] of (await read(path)).matchAll(/(?<![\w-])ex-[a-z0-9-]*[a-z0-9](?![\w-]*[$<{*-])/g)) {
      if (['ex-allow', 'ex-error', 'ex-text-14', 'ex-bg'].includes(name)) continue
      assert.ok(css.includes(`.${name}`) || /^ex-(chart|date|upload)$/.test(name) || tokens.includes(`--${name}`), `${path}: ${name}`)
    }
  }
})

test('검사 도구가 규칙을 어긴 곳을 찾는다', () => {
  const ids = (text, ext = '.css') => checkText(text, ext).map((f) => f.id)
  assert.deepEqual(ids('a { background: linear-gradient(red, blue); }'), ['gradient'])
  assert.deepEqual(ids('a { color: #fff; }'), ['color'])
  assert.deepEqual(ids('a { border-radius: 8px; }'), ['radius'])
  assert.deepEqual(ids('a { border-radius: 50%; }'), [])
  assert.deepEqual(ids('a { border-left: 3px solid var(--ex-text); }'), ['side-line'])
  assert.deepEqual(ids('a { font-size: 15px; }'), ['font-size'])
  assert.deepEqual(ids('/* color: #fff */\na { color: var(--ex-text); }'), [])
  assert.deepEqual(ids('/* ex-allow: 제품 색 */\na { color: #fff; }'), [])
  assert.deepEqual(ids('<p>🚀 시작</p>', '.html'), ['emoji'])
  assert.deepEqual(ids('<a href="#add">추가</a>', '.html'), [])
  assert.deepEqual(ids('<p style="color: #123456">글</p>', '.html'), ['color'])
  assert.deepEqual(ids('<div className="card wide">', '.tsx'), ['nested-card'])
  assert.deepEqual(ids('<style>b{color:#abc}</style>', '.html'), ['color'])
  assert.deepEqual(ids("<p style='color: #abc'>글</p>", '.html'), ['color'])
  assert.deepEqual(ids("<p style={{ color: '#fff', borderRadius: 12 }}>", '.tsx'), ['color', 'radius'])
  assert.deepEqual(ids('<input accept="image/*">\n<div className="card">\n{/* 끝 */}', '.tsx'), ['nested-card'])
  assert.deepEqual(checkText('a { color: #111; } /* ex-allow: 로고 */\nb { color: #fff; }', '.css').map((f) => f.line), [2])
  assert.deepEqual(ids('/* ex-allow: */\na { color: #fff; }'), ['color'])
  assert.deepEqual(ids('a { content: "ex-allow: 글자"; color: #fff; }'), ['color'])
  assert.deepEqual(checkText('/* 로고 */ .a { color: #abc } /* ex-allow: 로고 */\n.b { color: #fff }', '.css').map((f) => f.line), [2])
  assert.deepEqual(ids('a { border-radius: 2px; }'), ['radius'])
  assert.deepEqual(ids('<style>\na { color: #fff; }\n</style >', '.html'), ['color'])
  assert.deepEqual(ids("<p style = {{ color: '#fff' }} />", '.tsx'), ['color'])
  assert.deepEqual(ids("<p style={{ color: 'var(--ex-text)', // color: '#abc'\n}} />", '.tsx'), [])
})

test('브라우저 확인 창은 주의로만 알린다', () => {
  const found = (text) => checkText(text, '.tsx').map((f) => [f.id, f.warn])
  const warned = [['native-confirm', true]]
  assert.deepEqual(found("if (!confirm('삭제할까요?')) return"), warned)
  assert.deepEqual(found("window.confirm('삭제할까요?')"), warned)
  assert.deepEqual(found('dialog.confirm()'), [])
  assert.deepEqual(found('onConfirm()'), [])
  assert.deepEqual(found('async function confirm() {}'), [])
  assert.deepEqual(found("// confirm('예전 방식')"), [])
  assert.deepEqual(found("confirm('나가기') // ex-allow: 페이지를 떠날 때"), [])
  assert.deepEqual(checkText('a { color: #fff; }', '.css').map((f) => f.warn), [false])
})
