import assert from 'node:assert/strict'
import { test } from 'node:test'
import { accepts, addDays, addMonths, daysInMonth, fileSize, niceTicks, parseDate, parseNumber, weekday } from '../logic.js'

test('날짜를 여러 형식으로 읽고 없는 날짜는 거른다', () => {
  for (const text of ['2026-01-31', '20260131', '2026.1.31', ' 2026/01/31 ', '2026. 1. 31.']) assert.equal(parseDate(text), '2026-01-31')
  for (const text of ['', '2026-02-30', '2026-13-01', '내일', '26-01-31', '202612', '2026123', '2026-123', '0099-01-01', '2026-01--03', '2026..3.-4']) assert.equal(parseDate(text), null)
  assert.equal(parseDate('2028-02-29'), '2028-02-29')
})

test('날짜를 옮긴다', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28')
  assert.equal(addMonths('2026-03-31', -1), '2026-02-28')
  assert.equal(addMonths('2026-12-15', 1), '2027-01-15')
  assert.equal(weekday('2026-12-20'), 0)
  assert.equal(daysInMonth('2028-02-01'), 29)
  assert.equal(addDays('9999-12-31', 1), '9999-12-31')
  assert.equal(addMonths('1000-01-15', -1), '1000-01-15')
})

test('글자에서 숫자를 읽는다', () => {
  assert.equal(parseNumber('1,284명'), 1284)
  assert.equal(parseNumber('−3.5%'), -3.5)
  assert.equal(parseNumber('-.5%'), -0.5)
  assert.equal(parseNumber('1e-7'), 1e-7)
  assert.equal(parseNumber('1e309'), null)
  assert.equal(parseNumber('–'), null)
  assert.equal(parseNumber(''), null)
})

test('눈금은 값의 범위를 모두 담는다', () => {
  assert.deepEqual(niceTicks(0, 71), [0, 20, 40, 60, 80])
  assert.deepEqual(niceTicks(0, 0.3), [0, 0.1, 0.2, 0.3])
  assert.ok(niceTicks(1e9, 1e9 + 1).at(-1) <= 1e9 + 2)
  for (const [min, max] of [[0, 0], [0, 0.3], [19.2, 20], [-5, 12], [0, 123456], [7, 7], [0.3, 0.1 + 0.2], [1e12, 1e12 + 1], [0, 1e-7], [0, 1e-100], [1e9, 1e9 + 1]]) {
    const ticks = niceTicks(min, max)
    assert.ok(ticks[0] <= min && ticks.at(-1) >= max, `${min}~${max}: ${ticks}`)
    assert.ok(ticks.length >= 2 && ticks.length <= 7, `${min}~${max}: ${ticks}`)
  }
})

test('파일 형식과 크기', () => {
  const photo = { name: 'A.JPG', type: 'image/jpeg' }
  assert.ok(accepts(photo, '.jpg,.png'))
  assert.ok(accepts(photo, 'image/*'))
  assert.ok(accepts(photo, ''))
  assert.ok(!accepts(photo, '.pdf, application/pdf'))
  assert.equal(fileSize(900), '900 B')
  assert.equal(fileSize(1536), '1.5 KB')
  assert.equal(fileSize(10 * 1024 ** 2), '10 MB')
})
