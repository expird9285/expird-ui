// tools/icons.json에 적은 Fluent 아이콘을 내려받아 icons.css를 만든다.
// 아이콘을 더할 때: icons.json에 이름을 넣고 `node tools/build-icons.mjs`
import { readFile, writeFile } from 'node:fs/promises'

const VERSION = '1.1.348'
const root = new URL('../', import.meta.url)
const names = JSON.parse(await readFile(new URL('tools/icons.json', root), 'utf8')).toSorted()

const rules = await Promise.all(names.map(async (name) => {
  const res = await fetch(`https://cdn.jsdelivr.net/npm/@fluentui/svg-icons@${VERSION}/icons/${name}_20_regular.svg`)
  if (!res.ok) throw new Error(`아이콘이 없습니다: ${name} (${res.status})`)
  const svg = (await res.text()).trim().replace(/ (width|height)="20"/g, '').replace(/"/g, "'")
  const data = svg.replace(/[%#<>]/g, (c) => encodeURIComponent(c))
  return `.ex-icon-${name.replaceAll('_', '-')} { --ex-icon: url("data:image/svg+xml,${data}"); }`
}))

await writeFile(new URL('icons.css', root), `/* tools/build-icons.mjs가 만든 파일. 직접 고치지 않는다.
   Fluent System Icons ${VERSION}, Copyright (c) 2020 Microsoft Corporation, MIT License */
${rules.join('\n')}
`)
console.log(`${names.length}개를 icons.css에 썼습니다.`)
