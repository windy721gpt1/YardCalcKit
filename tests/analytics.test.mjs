import test from 'node:test'
import assert from 'node:assert/strict'
import { record } from '../src/analytics/session.ts'

const edit = { kind: 'edit', valid: false, compared: false }
const valid = { ...edit, valid: true }
const compared = { ...valid, compared: true }
const copy = { kind: 'copy' }
const timeout = 30 * 60 * 1000

function tab() {
  const entries = new Map()
  const store = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  }
  const events = []
  return {
    events,
    entries,
    act: (action, now = 1, tool = 'topsoil') =>
      record(store, tool, action, now, (name, id) => events.push([name, id])),
  }
}

test('Once per tool and tab across edits, invalidation, reset and reload', () => {
  const a = tab()
  a.act({ ...edit, kind: 'switch' })
  assert.deepEqual(a.events, [])
  a.act(edit)
  a.act(valid)
  a.act({ ...compared, kind: 'switch' })
  a.act(copy)
  a.act(edit)
  a.act(compared)
  a.act(copy)
  assert.deepEqual(
    a.events,
    ['start', 'complete', 'compare', 'copy'].map((name) => [name, 'topsoil']),
  )
  a.act(compared, 2, 'mulch')
  assert.deepEqual(
    a.events.slice(4),
    ['start', 'complete', 'compare'].map((name) => [name, 'mulch']),
  )
  const b = tab()
  b.act(valid)
  assert.equal(b.events.length, 2)
})
test('Idle boundary is inclusive, repeated activity extends the session for one tool only', () => {
  const a = tab()
  a.act(valid, 0)
  a.act(valid, 0, 'mulch')
  a.act(edit, timeout - 1)
  a.act(valid, timeout)
  assert.equal(a.events.length, 4)
  a.act(valid, timeout, 'mulch')
  a.act(compared, timeout * 2)
  assert.deepEqual(a.events.slice(4), [
    ['start', 'mulch'],
    ['complete', 'mulch'],
    ['start', 'topsoil'],
    ['complete', 'topsoil'],
    ['compare', 'topsoil'],
  ])
})
test('Only an edit starts a session, copying after inactivity cannot invent earlier events', () => {
  const a = tab()
  a.act(valid, 0)
  a.act(copy, timeout)
  assert.deepEqual(
    a.events.map((x) => x[0]),
    ['start', 'complete', 'copy'],
  )
})
test('Storage failure never sends or throws', () => {
  const store = {
    getItem: () => null,
    setItem: () => {
      throw Error('Storage blocked')
    },
  }
  const sent = []
  record(store, 'mulch', compared, 0, (name) => sent.push(name))
  assert.deepEqual(sent, [])
})
