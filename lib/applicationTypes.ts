import type { ClientUnsubscribe } from "@/lib/unsubscribeTypes"

/**
 * Clients and applications: the shapes and words, shared by the pages (server)
 * and their tables (client). Mirrors the backend's ApplicationDtos.
 */

export type ApplicationRow = {
  id: string
  clientId: string
  email: string
  /** Null when the answers could not be read. */
  name: string | null
  firstName: string | null
  lastName: string | null
  phone: string | null
  /** "1990-05-14". */
  birthDate: string | null
  /** "QC". */
  province: string | null
  /** "full_time" — see INCOME_TYPES. Null before step 2. */
  incomeType: string | null
  /** Only for people with a job. */
  employer: string | null
  brand: string
  /** The brand's logo, read from its website. */
  brandLogo: string | null
  /** Like needaloantoday.ca. */
  brandDomain: string
  status: string
  /** SOLD, CPF, NOT_SOLD, EXISTS, ERROR, "" or null when LeadScout gave no answer. */
  leadscoutStatus: string | null
  amount: number
  language: string
  /** Sent in fake or test mode, so not a real lead. */
  test: boolean
  /** Where they came from: the link's utm_source, or "seo" with none. */
  channel: string
  createdAt: string
  updatedAt: string
}

export type ApplicationSend = {
  at: string
  mode: string
  httpStatus: number | null
  leadscoutStatus: string | null
  problem: string | null
  durationMs: number | null
  request: string | null
  response: string | null
}

export type ApplicationDetail = {
  id: string
  brand: string
  brandLogo: string | null
  brandDomain: string
  channel: string
  status: string
  leadscoutStatus: string | null
  redirectUrl: string | null
  amount: number
  language: string
  test: boolean
  consentAt: string
  createdAt: string
  updatedAt: string
  ip: string | null
  userAgent: string | null
  answers: Record<string, unknown>
  tracking: Record<string, unknown>
  sends: ApplicationSend[]
}

export type ClientDetail = {
  id: string
  email: string
  createdAt: string
  /** Newest first. */
  applications: ApplicationDetail[]
  /** Brands this person asked to stop emailing them. Added 2026-11-15. */
  unsubscribes?: ClientUnsubscribe[]
}

export type BrandOption = { id: string; name: string; domain: string; logoUrl: string | null }

/** ".ca" from "needaloantoday.ca". */
export function tldOf(domain: string): string {
  const dot = domain.lastIndexOf(".")
  return dot < 0 ? "" : domain.slice(dot)
}

/**
 * The site names used by more than one brand, like needaloantoday for .ca and
 * .online. Those brands show their ending, since their logos look the same.
 */
export function sharedSites(brands: BrandOption[]): Set<string> {
  const seen = new Map<string, number>()
  for (const { domain } of brands) {
    const site = siteOf(domain)
    seen.set(site, (seen.get(site) ?? 0) + 1)
  }
  return new Set([...seen].filter(([, times]) => times > 1).map(([site]) => site))
}

/** A brand's name for a list, with its ending when another brand has the same site: "NeedALoanToday .ca". */
export function brandLabel(brand: BrandOption, shared: Set<string>): string {
  return shared.has(siteOf(brand.domain)) ? `${brand.name} ${tldOf(brand.domain)}` : brand.name
}

/** "needaloantoday" from "apply.needaloantoday.ca". */
export function siteOf(domain: string): string {
  const parts = domain.toLowerCase().split(".")
  return parts.length < 2 ? domain.toLowerCase() : parts[parts.length - 2]
}

export type OverviewDay = { date: string; leads: number; abandoned: number; failed: number }

/** The cards' three counts: each person once, with their best result. */
export type OutcomeCounts = { leads: number; abandoned: number; failed: number }

export type OverviewBrand = FunnelSteps & OutcomeCounts & { id: string; name: string }

export type ApplicationsOverview = {
  days: number
  includeTest: boolean
  leads: number
  abandoned: number
  failed: number
  /** Leads by LeadScout's answer. */
  leadscout: Record<string, number>
  /** How the chart's bars are grouped. Missing from an older server: by day. */
  bucket?: OverviewBucket
  daily: OverviewDay[]
  brands: OverviewBrand[]
  funnel: Funnel
}

/** People at one step each — a refresh or a second try is still one person. */
export type FunnelSteps = { visitors: number; step1: number; step2: number; step3: number }

export type ChannelCount = FunnelSteps & OutcomeCounts & { channel: string }

/** A row of the "By channel" and "By brand" tables. */
export type BreakdownCounts = FunnelSteps & OutcomeCounts

export type Funnel = FunnelSteps & {
  channels: ChannelCount[]
  /** "people" (each person once per step) or "tries" (every try). */
  view?: "people" | "tries"
  /** Tries only: when every try started to be saved. Days before it are close numbers. */
  exactFrom?: string | null
}

/** The form's income answers, in words. */
export const INCOME_TYPES: Record<string, string> = {
  full_time: "Full-time job",
  part_time: "Part-time job",
  self_employed: "Self-employed",
  gig_worker: "Gig work",
  retired: "Retired",
  disability: "Disability",
  social_security: "Government benefits",
  unemployed: "Unemployed",
}

/** "1990-05-14" → "14/05/1990", like the other dates. */
export function birthDateLabel(date: string): string {
  const [year, month, day] = date.split("-")
  return day && month && year ? `${day}/${month}/${year}` : date
}

/** "seo" → "SEO", "email" → "Email". */
export function channelLabel(channel: string): string {
  return channel === "seo" ? "SEO" : channel.charAt(0).toUpperCase() + channel.slice(1)
}

/** What a list's URL can carry. */
export type ApplicationsQuery = {
  search?: string
  brand?: string
  channel?: string
  /** `field,direction`, like `amount,desc`. Newest first when missing. */
  sort?: string
  page?: string
  size?: string
  /** A period, like the overview's: today, yesterday, 7 or 30. */
  days?: string
  /** Your own dates, yyyy-MM-dd, both counted. Used instead of days. */
  from?: string
  to?: string
  /** Two-letter codes, comma-separated, like "ON,QC". NO_PROVINCE for none given. */
  province?: string
}

/** Canada's 13 provinces and territories, by their two-letter code. */
export const PROVINCES: [string, string][] = [
  ["AB", "Alberta"],
  ["BC", "British Columbia"],
  ["MB", "Manitoba"],
  ["NB", "New Brunswick"],
  ["NL", "Newfoundland and Labrador"],
  ["NS", "Nova Scotia"],
  ["NT", "Northwest Territories"],
  ["NU", "Nunavut"],
  ["ON", "Ontario"],
  ["PE", "Prince Edward Island"],
  ["QC", "Quebec"],
  ["SK", "Saskatchewan"],
  ["YT", "Yukon"],
]

/** The province filter's value for people who gave no province. */
export const NO_PROVINCE = "NONE"

/** The known codes in a `province` value, in list order; anything else is dropped. */
export function provinceCodes(value: string | undefined): string[] {
  const wanted = new Set((value ?? "").split(",").map((code) => code.trim().toUpperCase()))
  return [...PROVINCES.map(([code]) => code), NO_PROVINCE].filter((code) => wanted.has(code))
}

/** What Leads Overview's URL can carry. */
export type OverviewQuery = {
  days?: string
  /** Your own dates, yyyy-MM-dd, both counted. Used instead of days when both are there. */
  from?: string
  to?: string
  brand?: string
  /** "tries": the funnel counts every try, not each person once. */
  view?: string
}

export const APPLICATION_PAGE_SIZES = [10, 25, 50] as const

/** The page size in the URL, or 25 when it is missing or not one of the choices. */
export function applicationPageSize(size: string | undefined): number {
  const wanted = Number(size)
  return (APPLICATION_PAGE_SIZES as readonly number[]).includes(wanted) ? wanted : 25
}

/** 90 days was swapped for Yesterday (owner, 2026-12-15). */
export const OVERVIEW_PERIODS = [7, 30] as const

/** `view=tries` in the address: the funnel counts every try. */
export const FUNNEL_TRIES = "tries"

/** `days=today` in the address: only today, on Toronto's clock. */
export const OVERVIEW_TODAY = "today"

/** `days=yesterday` in the address: only yesterday, on Toronto's clock. */
export const OVERVIEW_YESTERDAY = "yesterday"

export function overviewDays(days: string | undefined): number {
  const wanted = Number(days)
  return (OVERVIEW_PERIODS as readonly number[]).includes(wanted) ? wanted : 30
}

/** Only yesterday: `days=yesterday` and no dates of your own. */
export function overviewIsYesterday(query: OverviewQuery): boolean {
  return !(query.from && query.to) && query.days === OVERVIEW_YESTERDAY
}

/**
 * Today, the default since 2026-11-19 (owner): no dates and no 7/30/yesterday
 * in the address means today.
 */
export function overviewIsToday(query: OverviewQuery): boolean {
  return (
    !(query.from && query.to) &&
    !overviewIsYesterday(query) &&
    !(OVERVIEW_PERIODS as readonly number[]).includes(Number(query.days))
  )
}

/** The chart's bars: one per hour, day or week. */
export type OverviewBucket = "hour" | "day" | "week" | "month"

/** "Applications per hour", "… per day", "… per week", "… per month". */
export function perBucketTitle(bucket: OverviewBucket | undefined): string {
  return `Applications per ${bucket ?? "day"}`
}

/**
 * Bars that fit the range (owner, 2026-11-19): today and yesterday by hour, 7
 * and 30 days by day. Your own dates: one day by hour, up to 31 days by day,
 * up to 180 days by week, more by month.
 */
export function overviewBucket(query: OverviewQuery): OverviewBucket {
  if (query.from && query.to) {
    const days = Math.round((Date.parse(query.to) - Date.parse(query.from)) / 86_400_000) + 1
    return days <= 1 ? "hour" : days <= 31 ? "day" : days <= 180 ? "week" : "month"
  }
  if (overviewIsToday(query) || overviewIsYesterday(query)) return "hour"
  return "day"
}

/** "1,500 $": the dollar sign after the number. */
export function money(amount: number): string {
  return `${amount.toLocaleString("en-CA")} $`
}
