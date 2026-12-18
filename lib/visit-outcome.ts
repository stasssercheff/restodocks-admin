import type { VisitSession } from '@/lib/marketing-visit-sessions'

/** Grouped-visit outcome for Витрина badges and filters. */
export type VisitOutcome = 'registered' | 'logged_in' | 'opened_demo' | 'left'

export const VISIT_OUTCOMES: readonly VisitOutcome[] = [
  'logged_in',
  'registered',
  'opened_demo',
  'left',
] as const

/**
 * Priority: registration → app_login/app_open → cta_demo → left.
 * Duration pace hints («открыл и ушёл») apply only to `left`.
 */
export function visitOutcome(
  session: Pick<VisitSession, 'event_types'>,
): VisitOutcome {
  const types = new Set(
    session.event_types
      .map(t => (t ?? '').trim().toLowerCase())
      .filter(Boolean),
  )
  if (types.has('registration')) return 'registered'
  if (types.has('app_login') || types.has('app_open')) return 'logged_in'
  if (types.has('cta_demo')) return 'opened_demo'
  return 'left'
}

/** Empty / full selection = no filter (show all). */
export function filterSessionsByOutcomes(
  sessions: VisitSession[],
  selected: ReadonlySet<VisitOutcome> | VisitOutcome[],
): VisitSession[] {
  const set = selected instanceof Set ? selected : new Set(selected)
  if (set.size === 0 || set.size >= VISIT_OUTCOMES.length) return sessions
  return sessions.filter(s => set.has(visitOutcome(s)))
}
