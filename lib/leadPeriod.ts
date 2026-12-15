import { OVERVIEW_PERIODS, OVERVIEW_TODAY, OVERVIEW_YESTERDAY } from "@/lib/applicationTypes"

/**
 * The period picked last, shared by Leads Overview and the lead lists (owner,
 * 2026-12-15): pick "7 days" on the overview, open Failed, and it shows the
 * same 7 days. Kept in this browser only.
 */
const PERIOD_KEY = "lms:lead-period"

/**
 * The old name. Until 2026-12-15 the overview saved "Today" without a click
 * (on load or a brand pick), so lists opened on Today. That value can't be
 * told from a real pick, so it is dropped once and everyone starts on All dates.
 */
const OLD_PERIOD_KEY = "lms:overview-period"

/** `days=all` is only ever saved, never in an address: the lists' "All dates". */
export const ALL_DATES = "all"

/** today, yesterday, 7, 30 or all; or your own from and to. */
export type SavedPeriod = { days?: string; from?: string; to?: string }

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** A period word the address may carry: today, yesterday, 7 or 30. */
export function isPeriodWord(days: string | undefined): boolean {
  return (
    days === OVERVIEW_TODAY ||
    days === OVERVIEW_YESTERDAY ||
    (OVERVIEW_PERIODS as readonly number[]).includes(Number(days))
  )
}

/** Two real days, start first. */
export function isDateRange(from: string | undefined, to: string | undefined): boolean {
  return Boolean(from && to && DAY.test(from) && DAY.test(to) && from <= to)
}

/** The saved period, or null. Never throws: blocked storage means nothing saved. */
export function readPeriod(): SavedPeriod | null {
  try {
    window.localStorage.removeItem(OLD_PERIOD_KEY)
    const saved = JSON.parse(window.localStorage.getItem(PERIOD_KEY) ?? "null") as SavedPeriod | null
    if (!saved || typeof saved !== "object") return null
    if (isDateRange(saved.from, saved.to)) return { from: saved.from, to: saved.to }
    if (saved.days === ALL_DATES || isPeriodWord(saved.days)) return { days: saved.days }
    return null
  } catch {
    return null
  }
}

export function savePeriod(period: SavedPeriod) {
  try {
    window.localStorage.setItem(PERIOD_KEY, JSON.stringify(period))
  } catch {
    // Not saved: the next page opens on its own default.
  }
}

/** The provinces picked last on a lead list, shared by every list. Lists only. */
const PROVINCE_KEY = "lms:lead-provinces"

/** The saved provinces ("ON,QC"), "" when none or blocked. */
export function readProvinces(): string {
  try {
    const saved = window.localStorage.getItem(PROVINCE_KEY)
    return typeof saved === "string" ? saved : ""
  } catch {
    return ""
  }
}

export function saveProvinces(value: string) {
  try {
    window.localStorage.setItem(PROVINCE_KEY, value)
  } catch {
    // Not saved: the next list opens on all provinces.
  }
}

/** "2026-12-15" moved by some days. */
export function shiftDay(day: string, by: number): string {
  const [year, month, date] = day.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, date + by)).toISOString().slice(0, 10)
}

/**
 * The first and last day of a list's period, both counted, given today on
 * Toronto's clock. Null means all dates.
 */
export function periodRange(period: SavedPeriod, today: string): { from: string; to: string } | null {
  if (period.from && period.to) return isDateRange(period.from, period.to) ? { from: period.from, to: period.to } : null
  if (period.days === OVERVIEW_TODAY) return { from: today, to: today }
  if (period.days === OVERVIEW_YESTERDAY) {
    const yesterday = shiftDay(today, -1)
    return { from: yesterday, to: yesterday }
  }
  const days = Number(period.days)
  if ((OVERVIEW_PERIODS as readonly number[]).includes(days)) return { from: shiftDay(today, -(days - 1)), to: today }
  return null
}
