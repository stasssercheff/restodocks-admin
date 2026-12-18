import assert from 'node:assert/strict'
import test from 'node:test'
import {
  filterSessionsByOutcomes,
  visitOutcome,
  type VisitOutcome,
} from './visit-outcome.ts'
import type { VisitSession } from './marketing-visit-sessions.ts'

function session(types: string[]): VisitSession {
  return {
    key: types.join('|'),
    session_id: 's',
    first_at: '2026-01-01T00:00:00Z',
    last_at: '2026-01-01T00:01:00Z',
    durationMs: 60_000,
    event_count: types.length,
    event_types: types,
    events: [],
    timeline: [],
    language_code: 'ru',
    client_host: 'restodocks.com',
    ip: '1.1.1.1',
    country_code: null,
    region: null,
    city: null,
    timezone: null,
    location_label: null,
    user_agent: null,
    visitor_kind: 'human',
    visitor_hint: null,
    session_active: false,
  }
}

test('visitOutcome priority: registration wins over login and demo', () => {
  assert.equal(
    visitOutcome(session(['page_view', 'cta_demo', 'app_login', 'registration'])),
    'registered',
  )
})

test('visitOutcome: app_login / app_open → logged_in', () => {
  assert.equal(visitOutcome(session(['page_view', 'app_login'])), 'logged_in')
  assert.equal(visitOutcome(session(['locale_chosen', 'app_open'])), 'logged_in')
})

test('visitOutcome: cta_demo → opened_demo', () => {
  assert.equal(visitOutcome(session(['page_view', 'cta_demo'])), 'opened_demo')
})

test('visitOutcome: otherwise left', () => {
  assert.equal(visitOutcome(session(['page_view', 'locale_chosen'])), 'left')
  assert.equal(visitOutcome(session(['cta_join_pin'])), 'left')
})

test('filterSessionsByOutcomes: empty or all = no filter', () => {
  const rows = [
    session(['registration']),
    session(['cta_demo']),
    session(['page_view']),
  ]
  assert.equal(filterSessionsByOutcomes(rows, []).length, 3)
  assert.equal(
    filterSessionsByOutcomes(rows, [
      'registered',
      'logged_in',
      'opened_demo',
      'left',
    ] as VisitOutcome[]).length,
    3,
  )
})

test('filterSessionsByOutcomes: combination', () => {
  const rows = [
    session(['registration']),
    session(['app_login']),
    session(['cta_demo']),
    session(['page_view']),
  ]
  const kept = filterSessionsByOutcomes(rows, new Set(['registered', 'left']))
  assert.deepEqual(
    kept.map(s => visitOutcome(s)),
    ['registered', 'left'],
  )
})
