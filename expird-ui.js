// expird-ui 0.1.0 — https://github.com/expird9285/expird-ui
// 불러오기만 하면 동작한다. 차트·날짜 선택·파일 업로드, 그리고 탭·메뉴·대화상자의 조작을 맡는다.
import { accepts, addDays, addMonths, fileSize, niceTicks, parseDate, parseNumber, weekday } from './logic.js'

/** 요소를 만든다. 글자는 항상 텍스트로 넣어 HTML로 해석되지 않게 한다. */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string') node.setAttribute(key, value)
    else node[key] = value
  }
  node.append(...children)
  return node
}

function svg(tag, attrs = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  if (text !== undefined) node.textContent = text
  return node
}

const icon = (name) => el('span', { class: `ex-icon ex-icon-${name}`, 'aria-hidden': 'true' })
let serial = 0

/** 입력창 아래에 오류 문구를 보이거나 지운다(''). */
export function setError(input, message) {
  const box = input.closest('ex-date, ex-upload, .ex-field') ?? input.parentElement
  let error = box.querySelector(':scope > .ex-error[data-ex-error]')
  if (!error) {
    if (!message) return
    error = el('p', { class: 'ex-error', 'data-ex-error': '', role: 'alert', id: `ex-error-${++serial}` })
    box.append(error)
  }
  error.textContent = message
  const ids = new Set((input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean))
  ids[message ? 'add' : 'delete'](error.id)
  if (ids.size) input.setAttribute('aria-describedby', [...ids].join(' '))
  else input.removeAttribute('aria-describedby')
  if (message) input.setAttribute('aria-invalid', 'true')
  else input.removeAttribute('aria-invalid')
}

/** 떠 있는 것을 기준 요소 아래에 둔다. 자리가 없으면 위로 올린다. */
function place(pop, anchor) {
  const a = anchor.getBoundingClientRect()
  const h = pop.offsetHeight
  const below = a.bottom + 4
  const above = a.top - h - 4
  const top = below + h > innerHeight - 8 && above >= 8 ? above : Math.max(8, Math.min(below, innerHeight - h - 8))
  pop.style.left = `${Math.max(8, Math.min(a.left, innerWidth - pop.offsetWidth - 8))}px`
  pop.style.top = `${top}px`
}

/* ---------- 탭 · 메뉴 · 대화상자 ---------- */

const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

function moveFocus(event, items) {
  if (!items.length) return undefined
  const at = items.indexOf(document.activeElement)
  const to = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (at + step[event.key] + items.length) % items.length
  event.preventDefault()
  items[to].focus()
  return items[to]
}

document.addEventListener('keydown', (event) => {
  if (!(event.key in step) && event.key !== 'Home' && event.key !== 'End') return
  if (event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof Element)) return
  const tabs = event.target.closest('.ex-tabs[role="tablist"]')
  if (tabs) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') return
    moveFocus(event, [...tabs.querySelectorAll(':scope > [role="tab"]:not(:disabled)')])?.click()
    return
  }
  const menu = event.target.closest('.ex-menu[popover]')
  if (menu) moveFocus(event, [...menu.querySelectorAll(':scope > :is(a, button):not(:disabled)')])
})

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return
  // <div role="tablist" data-auto>: 서비스 코드 없이 aria-controls가 가리키는 영역을 바꿔 보여 준다.
  const tab = event.target.closest('.ex-tabs[role="tablist"][data-auto] > [role="tab"]')
  if (tab) {
    for (const other of tab.parentElement.querySelectorAll(':scope > [role="tab"]')) {
      other.setAttribute('aria-selected', String(other === tab))
      other.tabIndex = other === tab ? 0 : -1
      const panel = document.getElementById(other.getAttribute('aria-controls'))
      if (panel) panel.hidden = other !== tab
    }
  }
  const menu = event.target.closest('.ex-menu[popover] > :is(a, button)')?.parentElement
  if (menu?.matches(':popover-open')) menu.hidePopover()
  // <button data-open="id">: 대화상자를 연다. 닫기는 <form method="dialog">가 맡는다.
  const open = event.target.closest('[data-open]')
  const dialog = open && document.getElementById(open.dataset.open)
  if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal()
})

/** 옆으로 넘기는 메뉴와 탭에서 선택한 항목이 가려져 있으면 보이는 곳까지 넘긴다. */
function reveal(item) {
  const box = item.parentElement
  if (!box?.matches('.ex-nav, .ex-tabs') || box.scrollWidth <= box.clientWidth) return
  const [a, b] = [item.getBoundingClientRect(), box.getBoundingClientRect()]
  if (a.left < b.left) box.scrollLeft += a.left - b.left - 16
  else if (a.right > b.right) box.scrollLeft += a.right - b.right + 16
}
const current = ':is([aria-current]:not([aria-current="false"]), [aria-selected="true"])'
new MutationObserver((records) => {
  for (const { target } of records) if (target.matches(current)) reveal(target)
}).observe(document.documentElement, { subtree: true, attributeFilter: ['aria-current', 'aria-selected'] })
document.querySelectorAll(`:is(.ex-nav, .ex-tabs) > ${current}`).forEach(reveal)

// CSS anchor positioning이 없는 브라우저에서만 메뉴 위치를 계산한다.
if (!CSS.supports('position-area: bottom')) {
  document.addEventListener('toggle', (event) => {
    if (event.newState !== 'open' || !event.target.matches?.('.ex-menu[popover]')) return
    const invoker = event.source ?? document.querySelector(`[popovertarget="${CSS.escape(event.target.id)}"]`)
    if (invoker) place(event.target, invoker)
  }, true)
}

/* ---------- 차트 ---------- */

const numberText = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 })
const compactText = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 })

/** 범례와 값 상자에 쓰는 짧은 선. */
function keyLine(series) {
  const key = svg('svg', { viewBox: '0 0 24 8', 'aria-hidden': 'true' })
  key.append(svg('line', { x1: 1, x2: 23, y1: 4, y2: 4, class: 'ex-chart-line', 'data-series': series }))
  return key
}

/** 안에 있는 표를 읽어 그린다. <ex-chart type="line|bar" label="" unit="" height="200" zero="false"> */
class ExChart extends HTMLElement {
  static observedAttributes = ['type', 'unit', 'height', 'label', 'zero']
  #plot
  #toggle
  #sizes
  #changes
  #at = null
  #width = 0

  connectedCallback() {
    // 직접 그린 부분(#plot, #toggle)의 변화는 무시하고, 서비스가 바꾼 표만 다시 읽는다.
    const own = (node) => node === this || this.#plot?.contains(node) || this.#toggle?.contains(node)
    this.#changes = new MutationObserver((records) => {
      const changed = records.some((r) => !own(r.target) || (r.target === this && [...r.addedNodes].some((n) => !own(n))))
      if (changed) this.#render()
    })
    this.#changes.observe(this, { childList: true, subtree: true, characterData: true })
    this.#sizes = new ResizeObserver(() => {
      if (this.#plot && this.getAttribute('type') !== 'bar' && Math.floor(this.#plot.clientWidth) !== this.#width) this.#render()
    })
    this.#sizes.observe(this)
    this.#render()
  }

  disconnectedCallback() {
    this.#changes.disconnect()
    this.#sizes.disconnect()
  }

  attributeChangedCallback() {
    if (this.#plot) this.#render()
  }

  #read() {
    const table = this.querySelector('table')
    if (!table) return null
    const names = [...(table.tHead?.rows[0]?.cells ?? [])].slice(1).map((c) => c.textContent.trim())
    const rows = [...(table.tBodies[0]?.rows ?? [])].map((r) => ({
      name: r.cells[0]?.textContent.trim() ?? '',
      values: names.map((_, i) => {
        const cell = r.cells[i + 1]
        return cell ? parseNumber(cell.dataset.value ?? cell.textContent) : null
      }),
    }))
    return { names, rows }
  }

  #render() {
    const data = this.#read()
    if (!data) return
    if (!this.#plot) {
      this.#plot = el('div', { class: 'ex-chart-plot' })
      this.#toggle = el('button', { type: 'button', class: 'ex-button ex-chart-toggle', 'data-variant': 'quiet' })
      this.#toggle.addEventListener('click', () => {
        this.dataset.view = this.dataset.view === 'chart' ? 'table' : 'chart'
        this.#render()
      })
      this.dataset.view = 'chart'
      this.prepend(this.#plot)
      this.append(this.#toggle)
    }
    const bar = this.getAttribute('type') === 'bar'
    const values = data.rows.flatMap((r) => r.values).filter((v) => v !== null)
    // 규칙대로 그릴 수 없는 자료는 표로만 보여 준다.
    const reason = !values.length ? '값이 없습니다.'
      : !bar && data.names.length > 4 ? '선은 4개까지 그립니다. 차트를 나누세요.'
        : bar && values.some((v) => v < 0) ? '막대에는 0 이상의 값만 씁니다.' : ''
    this.#toggle.hidden = Boolean(reason)
    this.toggleAttribute('data-table-only', Boolean(reason))
    if (reason) {
      if (values.length) console.warn(`ex-chart: ${reason}`, this)
      this.#plot.replaceChildren()
      return
    }
    this.#toggle.textContent = this.dataset.view === 'chart' ? '표로 보기' : '차트로 보기'
    if (this.dataset.view !== 'chart') return
    if (bar) this.#bars(data)
    else this.#lines(data)
  }

  #format(value) {
    return value === null ? '없음' : numberText.format(value) + (this.getAttribute('unit') ?? '')
  }

  #bars({ rows }) {
    const max = Math.max(...rows.map((r) => r.values[0] ?? 0)) || 1
    const texts = rows.map((r) => this.#format(r.values[0]))
    // 값의 자리를 같은 너비로 비워 두어야 막대의 비율이 서로 맞는다.
    const cells = (text) => [...text].reduce((n, c) => n + (c.codePointAt(0) > 255 ? 2 : 1), 0)
    const list = el('dl', { class: 'ex-chart-bars', 'aria-hidden': 'true' })
    list.style.setProperty('--ex-value', `${Math.max(...texts.map(cells)) + 2}ch`)
    rows.forEach((row, i) => {
      const mark = el('i')
      mark.style.setProperty('--ex-part', (row.values[0] ?? 0) / max)
      list.append(el('dt', { title: row.name }, row.name), el('dd', {}, ...(row.values[0] ? [mark] : []), texts[i]))
    })
    this.#plot.replaceChildren(list)
  }

  #lines({ names, rows }) {
    const width = Math.floor(this.#plot.clientWidth)
    if (!width) return
    this.#width = width
    const height = Number(this.getAttribute('height')) || 200
    const all = rows.flatMap((r) => r.values).filter((v) => v !== null)
    if (this.getAttribute('zero') !== 'false') all.push(0)
    const ticks = niceTicks(Math.min(...all), Math.max(...all))
    const [low, high] = [ticks[0], ticks.at(-1)]
    const tickText = (v) => (Math.max(Math.abs(low), Math.abs(high)) >= 10000 ? compactText : numberText).format(v)
    const canvas = document.createElement('canvas').getContext('2d')
    canvas.font = `500 12px ${getComputedStyle(this).fontFamily}`
    const textWidth = (text) => canvas.measureText(text).width
    const left = Math.max(...ticks.map((t) => textWidth(tickText(t)))) + 10
    const bottom = 24
    const y = (v) => 8 + (1 - (v - low) / (high - low)) * (height - bottom - 8)

    // 선 끝의 간격이 충분하면 이름을 선 옆에 쓰고, 아니면 위에 범례를 둔다.
    const ends = names.map((_, i) => rows.at(-1).values[i]).map((v) => (v === null ? null : y(v)))
    const sorted = ends.toSorted((a, b) => a - b)
    const direct = names.length > 1 && width >= 420 && !ends.includes(null) && sorted.every((v, i) => !i || v - sorted[i - 1] >= 16)
    const right = direct ? Math.max(...names.map(textWidth)) + 14 : 8
    const span = width - left - right
    const x = (i) => left + (rows.length === 1 ? 0.5 : i / (rows.length - 1)) * span

    const root = svg('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img', tabindex: 0 })
    root.setAttribute('aria-label', `${this.getAttribute('label') ?? names.join(', ')} 차트. 좌우 화살표로 값을 확인합니다.`)
    for (const t of ticks) {
      root.append(svg('line', { x1: left, x2: width - right, y1: y(t), y2: y(t), class: 'ex-chart-grid' }))
      root.append(svg('text', { x: left - 8, y: y(t) + 4, 'text-anchor': 'end' }, tickText(t)))
    }
    const fit = Math.max(1, Math.floor(span / (Math.max(...rows.map((r) => textWidth(r.name))) + 16)))
    const every = Math.ceil(rows.length / fit)
    rows.forEach((row, i) => {
      if (i % every) return
      const half = textWidth(row.name) / 2
      const anchor = x(i) + half > width ? 'end' : x(i) - half < 0 ? 'start' : 'middle'
      root.append(svg('text', { x: x(i), y: height - 4, 'text-anchor': anchor }, row.name))
    })
    const cross = svg('line', { y1: 8, y2: height - bottom, class: 'ex-chart-cross', visibility: 'hidden' })
    root.append(cross)
    const has = (i, s) => (rows[i]?.values[s] ?? null) !== null
    names.forEach((name, s) => {
      let path = ''
      rows.forEach((row, i) => {
        if (!has(i, s)) return
        path += `${has(i - 1, s) ? 'L' : 'M'}${x(i).toFixed(1)} ${y(row.values[s]).toFixed(1)}`
        // 양옆이 빈 값은 선이 되지 않으므로 점으로 남긴다.
        if (!has(i - 1, s) && !has(i + 1, s)) root.append(svg('circle', { cx: x(i), cy: y(row.values[s]), r: 4, class: 'ex-chart-dot', 'data-series': s }))
      })
      root.append(svg('path', { d: path, class: 'ex-chart-line', 'data-series': s }))
      if (direct) root.append(svg('text', { x: width - right + 8, y: ends[s] + 4, class: 'ex-chart-name' }, name))
    })
    const dots = names.map((_, s) => svg('circle', { r: 4, class: 'ex-chart-dot', 'data-series': s, visibility: 'hidden' }))
    root.append(...dots)

    const tip = el('div', { class: 'ex-chart-tip', hidden: true })
    const live = el('div', { class: 'ex-sr', 'aria-live': 'polite' })
    /** i번째 위치의 값을 보인다. null이면 숨긴다. */
    const point = (i, speak) => {
      this.#at = i
      tip.hidden = i === null
      cross.setAttribute('visibility', i === null ? 'hidden' : 'visible')
      dots.forEach((dot, s) => {
        const shown = i !== null && has(i, s)
        dot.setAttribute('visibility', shown ? 'visible' : 'hidden')
        if (!shown) return
        dot.setAttribute('cx', x(i))
        dot.setAttribute('cy', y(rows[i].values[s]))
      })
      if (i === null) return
      cross.setAttribute('x1', x(i))
      cross.setAttribute('x2', x(i))
      const list = el('ul')
      names.forEach((name, s) => list.append(el('li', {}, keyLine(s), el('b', {}, this.#format(rows[i].values[s])), name)))
      tip.replaceChildren(rows[i].name, list)
      const top = root.getBoundingClientRect().top - this.#plot.getBoundingClientRect().top + 8
      const side = x(i) + 12 + tip.offsetWidth > width ? x(i) - 12 - tip.offsetWidth : x(i) + 12
      tip.style.transform = `translate(${Math.max(0, side)}px, ${top}px)`
      if (speak) live.textContent = `${rows[i].name}, ${names.map((n, s) => `${n} ${this.#format(rows[i].values[s])}`).join(', ')}`
    }
    const last = rows.length - 1
    root.addEventListener('pointermove', (event) => {
      const at = ((event.clientX - root.getBoundingClientRect().left - left) / span) * last
      point(Math.max(0, Math.min(last, Math.round(at))))
    })
    root.addEventListener('pointerleave', () => point(null))
    root.addEventListener('blur', () => point(null))
    root.addEventListener('focus', () => { if (root.matches(':focus-visible')) point(last, true) })
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') return point(null)
      const now = this.#at ?? last
      const to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[event.key]
      if (to === undefined) return undefined
      event.preventDefault()
      return point(Math.max(0, Math.min(last, to)), true)
    })

    const legend = names.length > 1 && !direct ? [el('ul', { class: 'ex-chart-legend' }, ...names.map((name, s) => el('li', {}, keyLine(s), name)))] : []
    const focused = this.#plot.contains(document.activeElement)
    this.#plot.replaceChildren(...legend, root, tip, live)
    if (focused) root.focus()
  }
}

/* ---------- 날짜 선택 ---------- */

const days = ['일', '월', '화', '수', '목', '금', '토']

function spoken(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일 ${days[weekday(iso)]}요일`
}

/** 기기 시간대의 오늘. */
function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** <ex-date><input class="ex-input" min="" max=""></ex-date>. 값은 항상 'YYYY-MM-DD'. */
class ExDate extends HTMLElement {
  #input
  #button
  #pop
  #focus
  #follow = () => place(this.#pop, this.#input)

  connectedCallback() {
    if (this.#button) return
    this.#input = this.querySelector('input')
    if (!this.#input) return
    const input = this.#input
    input.inputMode = 'numeric'
    input.autocomplete = 'off'
    if (!input.placeholder) input.placeholder = 'YYYY-MM-DD'

    this.#button = el('button', { type: 'button', class: 'ex-date-open', 'aria-label': '달력 열기', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, icon('calendar'))
    this.#pop = el('div', { class: 'ex-date-pop', popover: 'auto', role: 'dialog', 'aria-label': '날짜 선택' })
    this.append(this.#button, this.#pop)

    this.#button.addEventListener('click', () => {
      if (input.disabled || input.readOnly) return
      if (this.#pop.matches(':popover-open')) {
        this.#pop.hidePopover()
        return
      }
      this.#focus = this.#clamp(parseDate(input.value) ?? todayIso())
      this.#draw()
      this.#pop.showPopover({ source: this.#button })
      place(this.#pop, input)
      this.#focusDay()
    })
    this.#pop.addEventListener('toggle', (event) => {
      const open = event.newState === 'open'
      this.#button.setAttribute('aria-expanded', String(open))
      const change = open ? 'addEventListener' : 'removeEventListener'
      window[change]('resize', this.#follow)
      document[change]('scroll', this.#follow, true)
    })
    this.#pop.addEventListener('keydown', (event) => this.#key(event))
    // 서비스의 change 처리보다 먼저 형식을 맞추려고 capture로 듣는다.
    this.addEventListener('change', (event) => { if (event.target === input) this.#check() }, true)
  }

  disconnectedCallback() {
    window.removeEventListener('resize', this.#follow)
    document.removeEventListener('scroll', this.#follow, true)
  }

  #clamp(iso) {
    const { min, max } = this.#input
    if (min && iso < min) return min
    return max && iso > max ? max : iso
  }

  #check() {
    const input = this.#input
    const text = input.value.trim()
    const iso = parseDate(text)
    const message = !text ? ''
      : !iso ? '날짜를 2026-01-31 형식으로 입력하세요.'
        : input.min && iso < input.min ? `${input.min}부터 입력할 수 있습니다.`
          : input.max && iso > input.max ? `${input.max}까지 입력할 수 있습니다.` : ''
    input.setCustomValidity(message)
    setError(input, message)
    if (iso && iso !== input.value) this.#write(iso)
  }

  /** React도 값의 변화를 알아채도록 원래 setter로 쓰고 event를 보낸다. */
  #write(iso) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(this.#input, iso)
    this.#input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  #pick(iso) {
    this.#write(iso)
    this.#input.dispatchEvent(new Event('change', { bubbles: true }))
    this.#pop.hidePopover()
    this.#button.focus()
  }

  #moveButton(n, label, name) {
    const { min, max } = this.#input
    const first = addMonths(`${this.#focus.slice(0, 7)}-01`, n)
    const button = el('button', { type: 'button', class: 'ex-button', 'data-variant': 'quiet', 'data-icon-only': '', 'data-move': String(n), 'aria-label': label }, icon(name))
    button.disabled = Boolean((min && addDays(addMonths(first, 1), -1) < min) || (max && first > max))
    button.addEventListener('click', () => {
      this.#focus = this.#clamp(addMonths(this.#focus, n))
      this.#draw()
      const again = this.#pop.querySelector(`[data-move="${n}"]`)
      if (again.disabled) this.#focusDay()
      else again.focus()
    })
    return button
  }

  #dayCell(iso, month) {
    const cell = el('td')
    if (iso.slice(0, 7) !== month) return cell
    const { min, max } = this.#input
    const button = el('button', { type: 'button', 'data-day': iso, 'aria-label': spoken(iso), 'aria-pressed': String(iso === parseDate(this.#input.value)) }, String(Number(iso.slice(8))))
    button.tabIndex = iso === this.#focus ? 0 : -1
    button.disabled = Boolean((min && iso < min) || (max && iso > max))
    if (iso === todayIso()) button.setAttribute('aria-current', 'date')
    button.addEventListener('click', () => this.#pick(iso))
    cell.append(button)
    return cell
  }

  #draw() {
    const month = this.#focus.slice(0, 7)
    const title = `${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월`
    const head = el('div', { class: 'ex-date-head' },
      this.#moveButton(-1, '이전 달', 'chevron-left'), el('span', { 'aria-live': 'polite' }, title), this.#moveButton(1, '다음 달', 'chevron-right'))
    const body = el('tbody')
    let day = addDays(`${month}-01`, -weekday(`${month}-01`))
    do {
      const row = el('tr')
      for (let i = 0; i < 7; i++) {
        row.append(this.#dayCell(day, month))
        day = addDays(day, 1)
      }
      body.append(row)
    } while (day.slice(0, 7) === month)
    const heads = el('thead', {}, el('tr', {}, ...days.map((d) => el('th', { scope: 'col', abbr: `${d}요일` }, d))))
    this.#pop.replaceChildren(head, el('table', {}, heads, body))
    // 달마다 주의 수가 달라 높이가 바뀐다.
    if (this.#pop.matches(':popover-open')) this.#follow()
  }

  #focusDay() {
    this.#pop.querySelector(`[data-day="${this.#focus}"]`)?.focus()
  }

  #key(event) {
    if (!event.target.dataset?.day) return
    const f = this.#focus
    const move = {
      ArrowLeft: () => addDays(f, -1),
      ArrowRight: () => addDays(f, 1),
      ArrowUp: () => addDays(f, -7),
      ArrowDown: () => addDays(f, 7),
      Home: () => addDays(f, -weekday(f)),
      End: () => addDays(f, 6 - weekday(f)),
      PageUp: () => addMonths(f, -1),
      PageDown: () => addMonths(f, 1),
    }[event.key]
    if (!move) return
    event.preventDefault()
    this.#focus = this.#clamp(move())
    this.#draw()
    this.#focusDay()
  }
}

/* ---------- 파일 업로드 ---------- */

/** <ex-upload max-size="10"><label class="ex-upload-zone">…<input type="file"></label></ex-upload>. max-size는 MB. */
class ExUpload extends HTMLElement {
  #input
  #list
  #over = 0

  connectedCallback() {
    if (this.#list) return
    this.#input = this.querySelector('input[type="file"]')
    if (!this.#input) return
    this.#list = el('ul', { class: 'ex-list', 'aria-label': '선택한 파일', hidden: true })
    this.append(this.#list)
    // 서비스의 change 처리보다 먼저 맞지 않는 파일을 거르려고 capture로 듣는다.
    this.addEventListener('change', (event) => { if (event.target === this.#input) this.#check() }, true)
    this.addEventListener('dragenter', (event) => {
      event.preventDefault()
      this.#over++
      this.toggleAttribute('data-over', !this.#input.disabled)
    })
    this.addEventListener('dragleave', () => { if (--this.#over <= 0) this.#leave() })
    this.addEventListener('dragover', (event) => event.preventDefault())
    this.addEventListener('drop', (event) => {
      event.preventDefault()
      this.#leave()
      const files = [...(event.dataTransfer?.files ?? [])]
      if (this.#input.disabled || !files.length) return
      this.#put(this.#input.multiple ? files : files.slice(0, 1))
      this.#input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    this.#input.form?.addEventListener('reset', () => this.clear())
  }

  /** 선택한 파일과 오류 문구를 지운다. 업로드를 마친 뒤 부른다. */
  clear() {
    this.#input.value = ''
    setError(this.#input, '')
    this.#draw()
  }

  #leave() {
    this.#over = 0
    this.removeAttribute('data-over')
  }

  #put(files) {
    const data = new DataTransfer()
    for (const file of files) data.items.add(file)
    this.#input.files = data.files
  }

  #check() {
    const limit = Number(this.getAttribute('max-size')) || Infinity
    const errors = []
    const good = [...this.#input.files].filter((file) => {
      const problem = !accepts(file, this.#input.accept) ? '지원하지 않는 형식입니다.' : file.size > limit * 1024 ** 2 ? `${limit}MB보다 큽니다.` : ''
      if (problem) errors.push(`${file.name}: ${problem}`)
      return !problem
    })
    if (errors.length) this.#put(good)
    setError(this.#input, errors.join(' '))
    // 맞지 않는 파일은 이미 뺐으므로 남은 값은 올바르다.
    this.#input.removeAttribute('aria-invalid')
    this.#draw()
  }

  #draw() {
    const files = [...this.#input.files]
    this.#list.hidden = !files.length || this.hasAttribute('no-list')
    this.#list.replaceChildren(...files.map((file) => {
      const remove = el('button', { type: 'button', class: 'ex-button', 'data-variant': 'quiet', 'data-icon-only': '', 'aria-label': `${file.name} 빼기` }, icon('dismiss'))
      remove.addEventListener('click', () => {
        this.#put(files.filter((f) => f !== file))
        this.#input.dispatchEvent(new Event('change', { bubbles: true }))
        this.#input.focus()
      })
      const row = el('div', { class: 'ex-row' }, el('div', { class: 'ex-row-main' }, el('span', {}, file.name)), el('div', { class: 'ex-row-end' }, fileSize(file.size), remove))
      return el('li', {}, row)
    }))
  }
}

for (const [name, type] of [['ex-chart', ExChart], ['ex-date', ExDate], ['ex-upload', ExUpload]]) {
  if (!customElements.get(name)) customElements.define(name, type)
}
