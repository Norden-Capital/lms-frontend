"use client"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import { SlidersHorizontal } from "lucide-react"

import { datesLabel } from "@/components/customers/overviewFilters"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  NO_PROVINCE,
  OVERVIEW_TODAY,
  OVERVIEW_YESTERDAY,
  PROVINCES,
  provinceCodes,
  type ApplicationsQuery,
} from "@/lib/applicationTypes"
import {
  ALL_DATES,
  isDateRange,
  isPeriodWord,
  readPeriod,
  readProvinces,
  savePeriod,
  saveProvinces,
} from "@/lib/leadPeriod"
import { cn } from "@/lib/utils"

/** The periods to pick, in order. "" is all dates. */
const PRESETS: [string, string][] = [
  ["", "All dates"],
  [OVERVIEW_TODAY, "Today"],
  [OVERVIEW_YESTERDAY, "Yesterday"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
]

/** Every choice in the province list: the 13, then people who gave none. */
const PROVINCE_CHOICES: [string, string][] = [...PROVINCES, [NO_PROVINCE, "No province"]]

const SECTION = "px-1 pb-1 font-mono text-[0.65rem] font-medium tracking-wider text-muted-foreground uppercase"

export type ListFilter = Pick<ApplicationsQuery, "days" | "from" | "to" | "province">

/**
 * A lead list's filter panel (owner, 2026-12-15): dates and provinces, applied
 * together. Dates are shared with Leads Overview, provinces with the other
 * lead lists, so a list opens on what was picked last.
 */
function ListFilters({
  query,
  onChange,
}: {
  query: ApplicationsQuery
  onChange: (filter: ListFilter, replace?: boolean) => void
}) {
  const custom = isDateRange(query.from, query.to)
  const word = !custom && isPeriodWord(query.days) ? query.days! : ""
  const provinces = provinceCodes(query.province)
  const [open, setOpen] = useState(false)

  // What is picked in the panel, not yet applied.
  const [draftWord, setDraftWord] = useState(word)
  const [range, setRange] = useState<DateRange | undefined>(() =>
    custom
      ? {
          from: new Date(`${query.from}T00:00:00`),
          to: new Date(`${query.to}T00:00:00`),
        }
      : undefined,
  )
  const [draftProvinces, setDraftProvinces] = useState<Set<string>>(() => new Set(provinces))
  const draftCustom = Boolean(range?.from)
  const today = new Date()

  // Nothing in the address: use what was picked last.
  useEffect(() => {
    const next: ListFilter = {}
    if (!custom && !word) {
      const saved = readPeriod()
      if (saved && saved.days !== ALL_DATES) Object.assign(next, saved)
    }
    if (provinces.length === 0) {
      const saved = provinceCodes(readProvinces())
      if (saved.length > 0) next.province = saved.join(",")
    }
    if (Object.keys(next).length > 0)
      onChange(
        {
          days: word || undefined,
          from: query.from,
          to: query.to,
          province: query.province,
          ...next,
        },
        true,
      )
    // Only when the list opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function apply(filter: ListFilter) {
    setOpen(false)
    savePeriod(filter.from && filter.to ? { from: filter.from, to: filter.to } : { days: filter.days || ALL_DATES })
    saveProvinces(filter.province ?? "")
    onChange(filter)
  }

  function applyDraft() {
    const province = provinceCodes([...draftProvinces].join(",")).join(",") || undefined
    if (draftCustom && range?.from) {
      apply({
        days: undefined,
        from: format(range.from, "yyyy-MM-dd"),
        to: format(range.to ?? range.from, "yyyy-MM-dd"),
        province,
      })
    } else {
      apply({
        days: draftWord || undefined,
        from: undefined,
        to: undefined,
        province,
      })
    }
  }

  function toggleProvince(code: string, on: boolean) {
    const next = new Set(draftProvinces)
    if (on) next.add(code)
    else next.delete(code)
    setDraftProvinces(next)
  }

  const dateText = custom ? datesLabel(query.from!, query.to!) : PRESETS.find(([value]) => value === word)![1]
  const provinceText =
    provinces.length === 0
      ? null
      : provinces.length <= 2
        ? provinces.map((code) => (code === NO_PROVINCE ? "No province" : code)).join(", ")
        : `${provinces.length} provinces`

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className="flex-1 rounded-md bg-transparent font-normal sm:flex-none"
            aria-label="Filters: dates and province"
          />
        }
      >
        <SlidersHorizontal data-icon="inline-start" className="opacity-60" />
        {dateText}
        {provinceText ? <span className="text-muted-foreground">· {provinceText}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-max max-w-[calc(100vw-2rem)] flex-col gap-0 p-0">
        <div className="flex max-h-[70vh] flex-wrap overflow-y-auto">
          <div className="flex min-w-36 flex-col gap-0.5 border-r p-2" role="group" aria-label="Dates">
            <p className={SECTION}>Dates</p>
            {PRESETS.map(([value, name]) => {
              const on = !draftCustom && draftWord === value
              return (
                <Button
                  key={value || "all"}
                  size="sm"
                  variant={on ? "secondary" : "ghost"}
                  aria-pressed={on}
                  className="justify-start"
                  onClick={() => {
                    setDraftWord(value)
                    setRange(undefined)
                  }}
                >
                  {name}
                </Button>
              )
            })}
          </div>

          <div className="flex flex-col border-r">
            <Calendar
              mode="range"
              selected={range}
              onSelect={setRange}
              numberOfMonths={1}
              defaultMonth={range?.from ?? today}
              disabled={{ after: today }}
              fixedWeeks
            />
            <p className="px-3 pb-3 text-xs text-muted-foreground">
              {range?.from
                ? `${format(range.from, "d MMM yyyy")} – ${range.to ? format(range.to, "d MMM yyyy") : "pick an end"}`
                : "Or pick your own dates."}
            </p>
          </div>

          <div className="flex min-w-48 flex-col gap-0.5 p-2" role="group" aria-label="Province">
            <p className={SECTION}>Province</p>
            {PROVINCE_CHOICES.map(([code, name]) => {
              const on = draftProvinces.has(code)
              return (
                <label
                  key={code}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-muted",
                    code === NO_PROVINCE && "mt-1 border-t pt-2",
                  )}
                >
                  <Checkbox checked={on} onCheckedChange={(checked) => toggleProvince(code, checked)} />
                  <span className="truncate">{name}</span>
                </label>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t px-3 py-2">
          <span className="mr-auto text-xs text-muted-foreground">
            {draftProvinces.size === 0 ? "All provinces" : `${draftProvinces.size} picked`}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              apply({
                days: undefined,
                from: undefined,
                to: undefined,
                province: undefined,
              })
            }
          >
            Clear all
          </Button>
          <Button size="sm" onClick={applyDraft}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { ListFilters }
