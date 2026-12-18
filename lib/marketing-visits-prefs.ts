import { sanitizeAudienceMode, type AudienceMode } from '@/lib/visitor-noise-ua'

export type { AudienceMode }

export const MARKETING_VISITS_PREFS_KEY = 'rd_admin_marketing_visits_prefs'
export const MARKETING_EXCLUDE_IPS_LEGACY_KEY = 'admin_marketing_exclude_ips'

export type MarketingVisitsPrefs = {
  /** v3: one-time reset of host/audience/viewMode so old «all + events» prefs stop hiding the real funnel. */
  version: 3
  /** Comma-separated saved IP list (text field). */
  excludeIps: string
  /** Whether «Hide my IPs» is on. */
  excludeEnabled: boolean
  /** IPs hidden via row «скрыть» clicks (active filter when non-empty). */
  clickedHideIps: string[]
  /** @deprecated kept for older readers; derived from audience. */
  excludeBots: boolean
  /** @deprecated kept for older readers; derived from audience. */
  excludeDatacenter: boolean
  /** real = people only; all = everything; noise = bots/AI/cloud only. */
  audience: AudienceMode
  host: string
  sort: string
  viewMode: 'sessions' | 'events'
}

function parseIpList(raw: unknown): string[] {
  const text = Array.isArray(raw)
    ? raw.map(item => String(item ?? '')).join(',')
    : typeof raw === 'string'
      ? raw
      : ''
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of text.split(/[,;\s]+/)) {
    const ip = part.trim().toLowerCase()
    if (!ip || seen.has(ip)) continue
    seen.add(ip)
    out.push(ip)
  }
  return out
}

function sanitizeViewMode(value: unknown): 'sessions' | 'events' {
  return value === 'events' ? 'events' : 'sessions'
}

export function defaultMarketingVisitsPrefs(): MarketingVisitsPrefs {
  return {
    version: 3,
    excludeIps: '',
    excludeEnabled: false,
    clickedHideIps: [],
    excludeBots: true,
    excludeDatacenter: true,
    audience: 'real',
    host: 'prod',
    sort: 'time_desc',
    viewMode: 'sessions',
  }
}

function deriveAudience(raw: Record<string, unknown>): AudienceMode {
  if ('audience' in raw) return sanitizeAudienceMode(raw.audience)
  // Legacy v1: upgrade to real so agent/bot floods stop being the default view.
  if (raw.excludeBots === true && raw.excludeDatacenter === true) return 'real'
  return 'real'
}

function prefsVersion(raw: Record<string, unknown>): number {
  const v = raw.version
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

export function sanitizeMarketingVisitsPrefs(input: unknown): MarketingVisitsPrefs {
  const defaults = defaultMarketingVisitsPrefs()
  if (!input || typeof input !== 'object') return defaults
  const raw = input as Record<string, unknown>
  const sort = typeof raw.sort === 'string' && raw.sort.trim() ? raw.sort.trim() : defaults.sort
  const excludeIps = typeof raw.excludeIps === 'string' ? raw.excludeIps : defaults.excludeIps
  // v3 one-time: force prod + real + sessions so saved «all / events» from before
  // session-glue no longer mix beta + app_open into the default funnel view.
  const needsV3Reset = prefsVersion(raw) < 3
  const audience = needsV3Reset ? 'real' : deriveAudience(raw)
  const host = needsV3Reset
    ? defaults.host
    : (typeof raw.host === 'string' && raw.host.trim() ? raw.host.trim() : defaults.host)
  const viewMode = needsV3Reset ? 'sessions' : sanitizeViewMode(raw.viewMode)
  return {
    version: 3,
    excludeIps,
    excludeEnabled: raw.excludeEnabled === true,
    clickedHideIps: parseIpList(raw.clickedHideIps),
    excludeBots: audience === 'real',
    excludeDatacenter: audience === 'real',
    audience,
    host,
    sort,
    viewMode,
  }
}

export function loadMarketingVisitsPrefs(): MarketingVisitsPrefs {
  if (typeof window === 'undefined') return defaultMarketingVisitsPrefs()
  try {
    const raw = window.localStorage.getItem(MARKETING_VISITS_PREFS_KEY)
    if (raw) return sanitizeMarketingVisitsPrefs(JSON.parse(raw))

    // Migrate legacy single-key IP list (older builds only stored the field).
    const legacy = window.localStorage.getItem(MARKETING_EXCLUDE_IPS_LEGACY_KEY)
    if (legacy?.trim()) {
      const ips = parseIpList(legacy)
      return sanitizeMarketingVisitsPrefs({
        excludeIps: legacy.trim(),
        excludeEnabled: ips.length > 0,
        clickedHideIps: ips,
      })
    }
  } catch {
    // ignore
  }
  return defaultMarketingVisitsPrefs()
}

export function saveMarketingVisitsPrefs(prefs: MarketingVisitsPrefs): void {
  if (typeof window === 'undefined') return
  try {
    const clean = sanitizeMarketingVisitsPrefs(prefs)
    window.localStorage.setItem(MARKETING_VISITS_PREFS_KEY, JSON.stringify(clean))
    window.localStorage.setItem(MARKETING_EXCLUDE_IPS_LEGACY_KEY, clean.excludeIps.trim())
  } catch {
    // ignore
  }
}
