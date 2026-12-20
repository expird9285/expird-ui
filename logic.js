// 화면과 무관한 계산. expird-ui.js와 테스트가 함께 쓴다.

/** 'YYYY-MM-DD'나 'YYYYMMDD'를 'YYYY-MM-DD'로 바꾼다. 없는 날짜면 null. */
export function parseDate(text) {
  const m = /^\s*(\d{4})(\d{2})(\d{2})\s*$/.exec(text) ?? /^\s*(\d{4})\s?[-./]\s?(\d{1,2})\s?[-./]\s?(\d{1,2})\.?\s*$/.exec(text)
  if (!m || Number(m[1]) < 1000) return null
  const iso = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  const d = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso
}

/** 1000년부터 9999년까지만 다룬다. 벗어나면 원래 날짜를 돌려준다. */
const within = (date, iso) => (date.getUTCFullYear() < 1000 || date.getUTCFullYear() > 9999 ? iso : date.toISOString().slice(0, 10))

export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return within(d, iso)
}

export function daysInMonth(iso) {
  const [y, m] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

/** 달을 옮긴다. 1월 31일 + 1달처럼 없는 날은 그달의 마지막 날로 맞춘다. */
export function addMonths(iso, n) {
  const [y, m, day] = iso.split('-').map(Number)
  if (y < 1000) return iso
  const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate()
  return within(new Date(Date.UTC(y, m - 1 + n, Math.min(day, last))), iso)
}

export const weekday = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay()

/** '1,284명' 같은 글자에서 숫자를 읽는다. 빈 칸이나 '–'는 null. */
export function parseNumber(text) {
  const m = /[-−]?(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?/i.exec(text)
  const n = m ? Number(m[0].replaceAll(',', '').replace('−', '-')) : NaN
  return Number.isFinite(n) ? n : null
}

/** 축 눈금을 1·2·5 단위로 고른다. */
export function niceTicks(min, max, count = 4) {
  // 값이 거의 같으면 범위를 넓힌다. 너무 좁은 범위는 소수 계산의 한계 때문에 눈금을 나눌 수 없다.
  const size = Math.max(Math.abs(min), Math.abs(max))
  if (max - min <= size * 1e-12) max = min + Math.max(1, size * 0.1)
  const raw = (max - min) / count
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((k) => k * base).find((s) => s >= raw * 0.999)
  const ticks = []
  for (let i = Math.floor(min / step); i <= Math.ceil(max / step - 1e-9); i++) ticks.push(Number((i * step).toPrecision(15)))
  return ticks
}

/** 파일이 input의 accept 조건에 맞는지 확인한다. */
export function accepts(file, accept) {
  const rules = accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  if (!rules.length) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r))
}

export function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const unit = bytes < 1024 ** 2 ? ['KB', 1024] : bytes < 1024 ** 3 ? ['MB', 1024 ** 2] : ['GB', 1024 ** 3]
  return `${Number((bytes / unit[1]).toFixed(1))} ${unit[0]}`
}
