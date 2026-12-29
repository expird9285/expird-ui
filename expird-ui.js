// expird-ui 0.3.0 — https://github.com/expird9285/expird-ui
// 불러오기만 하면 동작한다. 차트·날짜 선택·파일 업로드, 그리고 탭·메뉴·대화상자의 조작을 맡는다.
import { accepts, addDays, addMonths, daysInMonth, fileSize, niceTicks, parseDate, parseNumber, weekday } from './logic.js'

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

// 처리 중이거나 쓸 수 없는 버튼은 키보드와 Enter 제출까지 막는다. 초점은 그대로 남는다.
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('.ex-button:is([aria-busy="true"], [aria-disabled="true"])')) return
  event.preventDefault()
  event.stopImmediatePropagation()
}, true)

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
  // <button type="button" data-close>: 대화상자를 취소로 닫는다.
  if (event.target.closest('[data-close]')) event.target.closest('dialog')?.close('')
  // <button data-open="id">: 대화상자를 연다.
  const open = event.target.closest('[data-open]')
  const dialog = open && document.getElementById(open.dataset.open)
  if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal()
})

/** 옆으로 넘기는 메뉴와 탭에서 선택한 항목이 가려져 있으면 보이는 곳까지 넘긴다. */
function reveal(item) {
  const box = item.parentElement
  if (!box?.matches('.ex-nav, .ex-tabs') || box.scrollWidth <= box.clientWidth) return
  const [a, b] = [item.getBoundingClientRect(), box.getBoundingClientRect()]
  // 56px: 가장자리의 흐린 부분과 화살표에 가리지 않는 자리.
  if (box.scrollLeft > 0 && a.left < b.left + 56) box.scrollLeft += a.left - b.left - 56
  else if (a.right > b.right - 56) box.scrollLeft += a.right - b.right + 56
}

/** 옆으로 가려진 항목이 있으면 data-more로 알린다. 값은 가려진 쪽(start, end, both)이다. */
function markMore(box) {
  const rest = box.scrollWidth - box.clientWidth
  const start = box.scrollLeft > 1
  const end = box.scrollLeft < rest - 1
  const more = start && end ? 'both' : start ? 'start' : end ? 'end' : ''
  if ((box.dataset.more ?? '') === more) return
  if (more) box.dataset.more = more
  else delete box.dataset.more
}
const bars = '.ex-nav, .ex-tabs'
const watched = new WeakSet()
const barSizes = new ResizeObserver((entries) => entries.forEach((e) => markMore(e.target)))
function watchBar(box) {
  if (watched.has(box)) markMore(box)
  else {
    watched.add(box)
    barSizes.observe(box)
  }
}
const watchBars = (root) => root.querySelectorAll(bars).forEach(watchBar)
document.addEventListener('scroll', (event) => {
  if (event.target instanceof Element && event.target.matches(bars)) markMore(event.target)
}, { capture: true, passive: true })
document.addEventListener('click', (event) => {
  // 화살표는 ::before라서 메뉴 자신이 눌린 것으로 온다.
  if (!(event.target instanceof Element) || !event.target.matches(':is(.ex-nav, .ex-tabs)[data-more]')) return
  const box = event.target
  const { left, width } = box.getBoundingClientRect()
  const forward = box.dataset.more === 'end' || (box.dataset.more === 'both' && event.clientX > left + width / 2)
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
  box.scrollBy({ left: box.clientWidth * (forward ? 0.6 : -0.6), behavior: smooth ? 'smooth' : 'auto' })
})
// 글꼴이 늦게 오면 너비가 달라진다.
document.fonts?.addEventListener('loadingdone', () => watchBars(document))
const current = ':is([aria-current]:not([aria-current="false"]), [aria-selected="true"])'
const revealIn = (root) => root.querySelectorAll(`:is(.ex-nav, .ex-tabs) > ${current}`).forEach(reveal)
new MutationObserver((records) => {
  for (const { type, target, addedNodes } of records) {
    if (type === 'attributes') {
      if (target.matches(current)) reveal(target)
      continue
    }
    if (target instanceof Element && target.matches(bars)) watchBar(target)
    for (const node of addedNodes) {
      if (!(node instanceof Element)) continue
      if (node.matches(bars)) watchBar(node)
      watchBars(node)
      if (node.matches(current)) reveal(node)
      revealIn(node)
    }
  }
}).observe(document.documentElement, { subtree: true, childList: true, attributeFilter: ['aria-current', 'aria-selected'] })
window.addEventListener('resize', () => revealIn(document))
watchBars(document)
revealIn(document)

// CSS anchor positioning이 없는 브라우저에서만 메뉴 위치를 계산한다.
if (!CSS.supports('position-area: bottom')) {
  document.addEventListener('toggle', (event) => {
    if (event.newState !== 'open' || !event.target.matches?.('.ex-menu[popover]')) return
    const invoker = event.source ?? document.querySelector(`[popovertarget="${CSS.escape(event.target.id)}"]`)
    if (invoker) place(event.target, invoker)
  }, true)
}

/* ---------- 차트 ---------- */

const numberText = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 10 })
const compactText = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 4 })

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
  #hide
  #escape = (event) => { if (event.key === 'Escape') this.#hide?.() }

  connectedCallback() {
    // 직접 그린 부분(#plot, #toggle)의 변화는 무시하고, 서비스가 표를 바꿨을 때만 다시 그린다.
    const own = (node) => this.#plot?.contains(node) || this.#toggle?.contains(node)
    this.#changes = new MutationObserver((records) => {
      const changed = records.some((r) => (r.target === this ? [...r.addedNodes, ...r.removedNodes].some((n) => !own(n)) : !own(r.target)))
      if (changed || (this.#plot && (this.#plot.parentNode !== this || this.#toggle.parentNode !== this))) this.#render()
    })
    this.#changes.observe(this, { childList: true, subtree: true, characterData: true, attributeFilter: ['data-value'] })
    this.#sizes = new ResizeObserver(() => {
      if (this.#plot && this.getAttribute('type') !== 'bar' && Math.floor(this.#plot.clientWidth) !== this.#width) this.#render()
    })
    this.#sizes.observe(this)
    this.#render()
  }

  disconnectedCallback() {
    this.#changes.disconnect()
    this.#sizes.disconnect()
    document.removeEventListener('keydown', this.#escape)
    this.#at = null
  }

  attributeChangedCallback() {
    if (this.#plot) this.#render()
  }

  #read() {
    const table = this.querySelector('table')
    if (!table) return null
    const names = [...(table.tHead?.rows[0]?.cells ?? [])].slice(1).map((c) => c.textContent.trim())
    const unit = this.getAttribute('unit') ?? ''
    const rows = [...(table.tBodies[0]?.rows ?? [])].map((r) => {
      const cells = names.map((_, i) => r.cells[i + 1])
      const values = cells.map((c) => (c ? parseNumber(c.dataset.value ?? c.textContent) : null))
      // data-value가 있으면 '1시간 5분'처럼 칸에 쓴 글자를 그대로 보여 준다.
      const texts = values.map((v, i) => (v === null ? '없음' : cells[i].dataset.value && cells[i].textContent.trim() || numberText.format(v) + unit))
      return { name: r.cells[0]?.textContent.trim() ?? '', values, texts }
    })
    return { names, rows }
  }

  #render() {
    const data = this.#read()
    if (!data) {
      this.#plot?.replaceChildren()
      if (this.#toggle) this.#toggle.hidden = true
      return
    }
    if (!this.#plot) {
      this.#plot = el('div', { class: 'ex-chart-plot' })
      this.#toggle = el('button', { type: 'button', class: 'ex-button ex-chart-toggle', 'data-variant': 'quiet' })
      this.#toggle.addEventListener('click', () => {
        this.dataset.view = this.dataset.view === 'chart' ? 'table' : 'chart'
        this.#render()
      })
      this.dataset.view = 'chart'
    }
    if (this.#plot.parentNode !== this) this.prepend(this.#plot)
    if (this.#toggle.parentNode !== this) this.append(this.#toggle)
    const bar = this.getAttribute('type') === 'bar'
    const values = data.rows.flatMap((r) => r.values).filter((v) => v !== null)
    // 규칙대로 그릴 수 없는 자료는 표로만 보여 준다.
    const reason = !values.length ? '값이 없습니다.'
      : !bar && data.names.length > 4 ? '선은 4개까지 그립니다. 차트를 나누세요.'
        : bar && data.names.length > 1 ? '막대는 값 하나만 견줍니다. 차트를 나누세요.'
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

  #bars({ rows }) {
    const max = Math.max(...rows.map((r) => r.values[0] ?? 0)) || 1
    const texts = rows.map((r) => r.texts[0])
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
    const compact = Math.max(Math.abs(low), Math.abs(high)) >= 10000 && ticks[1] - ticks[0] >= 100
    const tiny = ticks[1] - ticks[0] < 1e-9
    const tickText = (v) => (tiny ? String(v) : (compact ? compactText : numberText).format(v))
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
      if ((this.#at === null) !== (i === null)) document[i === null ? 'removeEventListener' : 'addEventListener']('keydown', this.#escape)
      this.#at = i
      this.#hide = () => point(null)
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
      names.forEach((name, s) => list.append(el('li', {}, keyLine(s), el('b', {}, rows[i].texts[s]), name)))
      tip.replaceChildren(rows[i].name, list)
      const top = root.getBoundingClientRect().top - this.#plot.getBoundingClientRect().top + 8
      const side = x(i) + 12 + tip.offsetWidth > width ? x(i) - 12 - tip.offsetWidth : x(i) + 12
      tip.style.transform = `translate(${Math.max(0, side)}px, ${top}px)`
      if (speak) live.textContent = `${rows[i].name}, ${names.map((n, s) => `${n} ${rows[i].texts[s]}`).join(', ')}`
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
      const now = this.#at ?? last
      const to = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last }[event.key]
      if (to === undefined) return undefined
      event.preventDefault()
      return point(Math.max(0, Math.min(last, to)), true)
    })

    const legend = names.length > 1 && !direct ? [el('ul', { class: 'ex-chart-legend' }, ...names.map((name, s) => el('li', {}, keyLine(s), name)))] : []
    const focused = this.#plot.contains(document.activeElement)
    this.#hide?.()
    this.#plot.replaceChildren(...legend, root, tip, live)
    if (focused) root.focus()
  }
}

/* ---------- 날짜 선택 ---------- */

const days = ['일', '월', '화', '수', '목', '금', '토']
const pad = (n) => String(n).padStart(2, '0')

function spoken(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일 ${days[weekday(iso)]}요일`
}

/** 기기 시간대의 오늘. */
function todayIso() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * 안에 있는 input 하나를 맡는 요소의 공통 부분.
 * React처럼 input이 나중에 들어오거나, 바뀌거나, 요소가 옮겨져도 다시 연결한다.
 */
class InputHost extends HTMLElement {
  #watch
  #bound
  #last
  #parts = []
  input = null

  connectedCallback() {
    this.#watch = new MutationObserver((records) => {
      this.#bind()
      if (this.input && records.some((r) => r.type === 'attributes' && r.target === this.input)) this.sync()
    })
    this.#watch.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'readonly', 'min', 'max', 'value'] })
    this.#bind()
  }

  disconnectedCallback() {
    this.#watch.disconnect()
    this.#release()
  }

  #release() {
    this.#bound?.abort()
    for (const part of this.#parts) part.remove()
    this.#parts = []
    this.input = null
  }

  #bind() {
    const input = this.querySelector(this.constructor.selector)
    if (input === this.input && this.#parts.every((p) => p.parentNode === this)) return
    this.#release()
    if (!input) return
    // 다른 input으로 바뀌었으면 앞의 input에 대한 오류를 지운다.
    if (this.#last && this.#last !== input) this.querySelector(':scope > .ex-error[data-ex-error]')?.remove()
    this.input = this.#last = input
    this.#bound = new AbortController()
    const { signal } = this.#bound
    this.#parts = this.setup(signal)
    this.append(...this.#parts)
    // reset event는 값이 비워지기 전에 오므로 한 박자 뒤에 맞춘다.
    document.addEventListener('reset', (event) => {
      if (event.target === input.form) setTimeout(() => { if (this.input === input) this.afterReset() })
    }, { signal })
    this.sync()
  }

  /** 지금 조작할 수 없는지. fieldset으로 막힌 경우도 포함한다. */
  get locked() {
    return !this.input || this.input.matches(':disabled') || this.input.readOnly
  }
}

/** <ex-date><input class="ex-input" min="" max=""></ex-date>. 값은 항상 'YYYY-MM-DD'. */
class ExDate extends InputHost {
  static selector = 'input'
  #button
  #pop
  #focus
  #message = ''
  #shown = false
  #follow = () => place(this.#pop, this.input)

  setup(signal) {
    const { input } = this
    input.inputMode = 'numeric'
    input.autocomplete = 'off'
    if (!input.placeholder) input.placeholder = 'YYYY-MM-DD'
    this.#button = el('button', { type: 'button', class: 'ex-date-open', 'aria-label': '달력 열기', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, icon('calendar'))
    this.#pop = el('div', { class: 'ex-date-pop', popover: 'auto', role: 'dialog', 'aria-label': '날짜 선택' })

    this.#button.addEventListener('click', () => {
      if (this.locked) return
      if (this.#pop.matches(':popover-open')) {
        this.#pop.hidePopover()
        return
      }
      this.#focus = this.#clamp(parseDate(input.value) ?? todayIso())
      this.#draw()
      this.#pop.showPopover({ source: this.#button })
      this.#follow()
      this.#focusDay()
    })
    this.#pop.addEventListener('toggle', (event) => this.#button.setAttribute('aria-expanded', String(event.newState === 'open')))
    this.#pop.addEventListener('keydown', (event) => this.#key(event))
    const follow = () => { if (this.#pop.matches(':popover-open')) this.#follow() }
    window.addEventListener('resize', follow, { signal })
    document.addEventListener('scroll', follow, { signal, capture: true, passive: true })
    // 서비스의 change 처리보다 먼저 형식을 맞추려고 capture로 듣는다.
    this.addEventListener('change', (event) => {
      if (event.target !== input) return
      const iso = parseDate(input.value)
      if (iso && iso !== input.value) this.#write(iso)
      this.validate()
    }, { signal, capture: true })
    // 값을 코드로 바꾸면 event가 없다. 제출 버튼의 click은 브라우저의 검사보다 먼저 오므로 그때 다시 확인한다.
    document.addEventListener('click', (event) => {
      const button = event.target instanceof Element && event.target.closest('button, input')
      if (button && input.form && button.form === input.form && button.type === 'submit') this.validate()
    }, { signal, capture: true })
    return [this.#button, this.#pop]
  }

  /** input의 상태가 바뀌었을 때 맞춘다. 입력하는 중에는 오류를 보이지 않는다. */
  sync() {
    // fieldset이 막은 것은 버튼에도 저절로 적용되므로 input 자신의 상태만 옮긴다.
    this.#button.disabled = this.input.disabled || this.input.readOnly
    if (this.locked && this.#pop.matches(':popover-open')) this.#pop.hidePopover()
    this.#judge(document.activeElement !== this.input)
  }

  afterReset() {
    this.input.setCustomValidity('')
    setError(this.input, '')
    this.#judge(true)
  }

  /** 지금 값을 확인하고 오류 문구를 맞춘다. 서비스가 건 오류까지 포함해 올바르면 true. */
  validate() {
    if (!this.input) return true
    this.#judge(true)
    return this.input.validity.valid
  }

  /** 날짜가 잘못되었으면 오류를 걸고, 여기서 건 오류만 지운다. */
  #judge(show) {
    const { input } = this
    const text = input.value.trim()
    const iso = parseDate(text)
    const message = !text ? ''
      : !iso ? '날짜를 2026-01-31 형식으로 입력하세요.'
        : input.min && iso < input.min ? `${input.min}부터 입력할 수 있습니다.`
          : input.max && iso > input.max ? `${input.max}까지 입력할 수 있습니다.` : ''
    if (message || this.#message) input.setCustomValidity(message)
    if (show && (message || this.#shown)) {
      setError(input, message)
      this.#shown = Boolean(message)
    }
    this.#message = message
  }

  #clamp(iso) {
    const { min, max } = this.input
    if (min && iso < min) return min
    return max && iso > max ? max : iso
  }

  /** React도 값의 변화를 알아채도록 원래 setter로 쓰고 event를 보낸다. */
  #write(iso) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(this.input, iso)
    this.input.dispatchEvent(new Event('input', { bubbles: true }))
  }

  #pick(iso) {
    if (this.locked) return
    this.#write(iso)
    this.input?.dispatchEvent(new Event('change', { bubbles: true }))
    if (this.#pop.matches(':popover-open')) this.#pop.hidePopover()
    this.#button.focus()
  }

  #moveButton(n, label, name) {
    const { min, max } = this.input
    const month = addMonths(`${this.#focus.slice(0, 7)}-01`, n).slice(0, 7)
    const button = el('button', { type: 'button', class: 'ex-button', 'data-variant': 'quiet', 'data-icon-only': '', 'data-move': String(n), 'aria-label': label }, icon(name))
    button.disabled = month === this.#focus.slice(0, 7) || Boolean((min && month < min.slice(0, 7)) || (max && month > max.slice(0, 7)))
    button.addEventListener('click', () => {
      this.#focus = this.#clamp(addMonths(this.#focus, n))
      this.#draw()
      const again = this.#pop.querySelector(`[data-move="${n}"]`)
      if (again.disabled) this.#focusDay()
      else again.focus()
    })
    return button
  }

  #dayButton(iso) {
    const { min, max } = this.input
    const button = el('button', { type: 'button', 'data-day': iso, 'aria-label': spoken(iso), 'aria-pressed': String(iso === parseDate(this.input.value)) }, String(Number(iso.slice(8))))
    button.tabIndex = iso === this.#focus ? 0 : -1
    button.disabled = Boolean((min && iso < min) || (max && iso > max))
    if (iso === todayIso()) button.setAttribute('aria-current', 'date')
    button.addEventListener('click', () => this.#pick(iso))
    return button
  }

  #draw() {
    const month = this.#focus.slice(0, 7)
    const [y, m] = month.split('-').map(Number)
    const head = el('div', { class: 'ex-date-head' },
      this.#moveButton(-1, '이전 달', 'chevron-left'), el('span', { 'aria-live': 'polite' }, `${y}년 ${m}월`), this.#moveButton(1, '다음 달', 'chevron-right'))
    const count = daysInMonth(`${month}-01`)
    const body = el('tbody')
    for (let day = 1 - weekday(`${month}-01`); day <= count; day += 7) {
      const row = el('tr')
      for (let d = day; d < day + 7; d++) row.append(el('td', {}, ...(d >= 1 && d <= count ? [this.#dayButton(`${month}-${pad(d)}`)] : [])))
      body.append(row)
    }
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
class ExUpload extends InputHost {
  static selector = 'input[type="file"]'
  #list
  #over = 0

  setup(signal) {
    const { input } = this
    this.#list = el('ul', { class: 'ex-list', 'aria-label': '선택한 파일', hidden: true })
    const on = (type, run, options) => this.addEventListener(type, run, { signal, ...options })
    // 서비스의 change 처리보다 먼저 맞지 않는 파일을 거르려고 capture로 듣는다.
    on('change', (event) => { if (event.target === input) this.#check() }, { capture: true })
    on('dragenter', (event) => {
      event.preventDefault()
      this.#over++
      this.toggleAttribute('data-over', !this.locked)
    })
    on('dragleave', () => { if (--this.#over <= 0) this.#leave() })
    on('dragover', (event) => event.preventDefault())
    on('drop', (event) => {
      event.preventDefault()
      this.#leave()
      const files = [...(event.dataTransfer?.files ?? [])]
      if (this.locked || !files.length) return
      this.#put(input.multiple ? files : files.slice(0, 1))
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    return [this.#list]
  }

  sync() { this.#draw() }

  afterReset() {
    setError(this.input, '')
    this.#draw()
  }

  /** 선택한 파일과 오류 문구를 지운다. 업로드를 마친 뒤 부른다. */
  clear() {
    const input = this.querySelector(ExUpload.selector)
    if (!input) return
    input.value = ''
    setError(input, '')
    if (this.input) this.#draw()
  }

  #leave() {
    this.#over = 0
    this.removeAttribute('data-over')
  }

  #put(files) {
    const data = new DataTransfer()
    for (const file of files) data.items.add(file)
    this.input.files = data.files
  }

  #check() {
    const limit = Number(this.getAttribute('max-size')) || Infinity
    const errors = []
    const good = [...this.input.files].filter((file) => {
      const problem = !accepts(file, this.input.accept) ? '지원하지 않는 형식입니다.' : file.size > limit * 1024 ** 2 ? `${limit}MB보다 큽니다.` : ''
      if (problem) errors.push(`${file.name}: ${problem}`)
      return !problem
    })
    if (errors.length) this.#put(good)
    setError(this.input, errors.join(' '))
    // 맞지 않는 파일은 이미 뺐으므로 남은 값은 올바르다.
    this.input.removeAttribute('aria-invalid')
    this.#draw()
  }

  #draw() {
    const { input } = this
    const files = [...input.files]
    this.#list.hidden = !files.length || this.hasAttribute('no-list')
    this.#list.replaceChildren(...files.map((file) => {
      const remove = el('button', { type: 'button', class: 'ex-button', 'data-variant': 'quiet', 'data-icon-only': '', 'aria-label': `${file.name} 빼기`, disabled: input.disabled }, icon('dismiss'))
      remove.addEventListener('click', () => {
        if (this.locked) return
        this.#put([...input.files].filter((f) => f !== file))
        input.dispatchEvent(new Event('change', { bubbles: true }))
        input.focus()
      })
      const row = el('div', { class: 'ex-row' }, el('div', { class: 'ex-row-main' }, el('span', {}, file.name)), el('div', { class: 'ex-row-end' }, fileSize(file.size), remove))
      return el('li', {}, row)
    }))
  }
}

for (const [name, type] of [['ex-chart', ExChart], ['ex-date', ExDate], ['ex-upload', ExUpload]]) {
  if (!customElements.get(name)) customElements.define(name, type)
}
