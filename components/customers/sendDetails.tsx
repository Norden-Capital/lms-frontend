"use client"

import { useState, type ReactNode } from "react"
import { ChevronDown, CircleCheck, CircleDot, CircleMinus, CircleX, Code, Copy, ExternalLink } from "lucide-react"
import { toast } from "sonner"

import { ResultPill } from "@/components/customers/applicationPills"
import { PROVINCES, money, type ApplicationSend } from "@/lib/applicationTypes"
import { canadaStamp } from "@/lib/format"
import { THIN_SCROLLBAR } from "@/lib/scrollbar"
import { cn } from "@/lib/utils"

const SUB_HEAD = "font-mono text-[0.7rem] font-medium tracking-wider text-muted-foreground uppercase"
const SMALL_BUTTON =
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-md border bg-card px-2 text-[0.7rem] font-medium hover:bg-muted [&_svg]:size-3"

type Json = Record<string, unknown>

/** A saved JSON object, or null when it is missing or not JSON. */
function parse(text: string | null): Json | null {
  if (!text) return null
  try {
    const value = JSON.parse(text)
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null
  } catch {
    return null
  }
}

/** A plain value as text; "" for empty, objects and lists. */
function text(value: unknown): string {
  if (typeof value === "string") return value.trim()
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return ""
}

type Said = { text: string; code: string; icon: typeof CircleCheck; tone: string }

const GOOD = { icon: CircleCheck, tone: "text-success" }
const BAD = { icon: CircleX, tone: "text-destructive" }
const WARN = { icon: CircleDot, tone: "text-warning" }
const GREY = { icon: CircleMinus, tone: "text-muted-foreground" }

/** LeadScout's statuses in plain words (owner, 2026-12-15). */
const STATUS_WORDS: Record<string, [string, typeof GOOD]> = {
  IBV_PRE_START: ["Accepted: sent to bank check", GOOD],
  SOLD: ["Accepted: sold", GOOD],
  CPF: ["Accepted: CPF", GOOD],
  NOT_SOLD: ["Not sold", GREY],
  EXISTS: ["Already applied: this person is already in LeadScout", WARN],
  ERROR: ["Refused: error", BAD],
}

/** What LeadScout said, in plain words, with its own code kept small beside it. */
function whatTheySaid(send: ApplicationSend): Said {
  const status = (send.leadscoutStatus ?? "").toUpperCase()
  if (send.httpStatus == null) {
    return /too long/i.test(send.problem ?? "")
      ? { text: "No answer in time", code: "timeout", ...WARN }
      : { text: "Could not reach LeadScout", code: "no answer", ...BAD }
  }
  if (send.httpStatus === 403) return { text: "Refused: address blocked", code: "403", ...BAD }
  if (send.httpStatus === 422) return { text: "Refused: data not valid", code: "422", ...BAD }
  const known = STATUS_WORDS[status]
  if (known) return { text: known[0], code: status, ...known[1] }
  if (send.httpStatus >= 400) return { text: "Refused", code: String(send.httpStatus), ...BAD }
  if (!status) return { text: "No result given", code: String(send.httpStatus), ...GREY }
  return { text: status, code: status, ...GREY }
}

/** LeadScout's field problems ("phone: not valid"), when it lists them. */
function fieldErrors(answer: Json | null): string {
  const errors = answer?.errors
  if (Array.isArray(errors)) {
    return errors
      .map((error) => {
        if (error && typeof error === "object") {
          const item = error as Json
          const field = text(item.field ?? item.path ?? item.name)
          const message = text(item.message ?? item.error)
          return field && message ? `${field}: ${message}` : field || message
        }
        return text(error)
      })
      .filter(Boolean)
      .join("; ")
  }
  if (errors && typeof errors === "object") {
    return Object.entries(errors as Json)
      .map(([field, message]) => `${field}: ${Array.isArray(message) ? message.map(text).join(", ") : text(message)}`)
      .join("; ")
  }
  return ""
}

const PROVINCE_NAMES = new Map(PROVINCES)

/** What we sent, with plain names. Technical fields (IP, browser, test flag) stay in raw. */
function whatWeSent(request: Json | null): [string, string][] {
  if (!request) return []
  const data = (request.data && typeof request.data === "object" ? request.data : {}) as Json
  const extra = (request.extra && typeof request.extra === "object" ? request.extra : {}) as Json
  const amount = Number(data.requestedAmount)
  const province = text(data.province)
  const language = text(request.language)
  const rows: [string, string][] = [
    ["First name", text(data.firstName)],
    ["Last name", text(data.lastName)],
    ["Email", text(data.email)],
    ["Phone", text(data.phone)],
    ["Amount", Number.isFinite(amount) && amount > 0 ? money(amount) : ""],
    ["Province", PROVINCE_NAMES.get(province.toUpperCase()) ?? province],
    ["Language", language === "fr" ? "French" : language === "en" ? "English" : language],
    ["sub1", text(extra.affiliate_sub1)],
    ["sub2", text(extra.affiliate_sub2)],
  ]
  return rows.filter(([, value]) => value !== "")
}

function copyText(value: string, done: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(done))
    .catch(() => toast.error("Could not copy. Select it instead."))
}

/** One line in "What LeadScout said": label left, value right. */
function Line({ label, children, wrap }: { label: string; children: ReactNode; wrap?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 text-right", wrap ? "break-words" : "truncate")}>{children}</dd>
    </div>
  )
}

/**
 * One send: the row (number, result, when, how long), and under it, when
 * opened, what LeadScout said and what we sent in plain words, with the raw
 * JSON one click further (design approved by the owner, 2026-12-15).
 */
function SendLine({ send, number }: { send: ApplicationSend; number: number }) {
  const meta = [
    canadaStamp(send.at),
    send.durationMs ? `${send.durationMs} ms` : null,
    send.mode !== "live" ? `${send.mode} mode` : null,
  ]
    .filter(Boolean)
    .join(" · ")
  const [open, setOpen] = useState(false)
  const [raw, setRaw] = useState(false)
  const hasDetails = Boolean(send.request || send.response || send.problem || send.httpStatus != null)

  const answer = parse(send.response)
  const request = parse(send.request)
  const said = whatTheySaid(send)
  const link = text(answer?.redirectUrl)
  const leadId = text(answer?.leadId ?? answer?.lead_id ?? answer?.id)
  const reason = [text(answer?.reason ?? answer?.message), fieldErrors(answer)].filter(Boolean).join(" · ")
  const sent = whatWeSent(request)
  const SaidIcon = said.icon

  // Always one row (2026-11-09): a problem is cut short, with the full text on hover.
  return (
    <li className="rounded-md border bg-card text-xs">
      <div className="flex items-center gap-2 px-3 py-2.5 whitespace-nowrap">
        <span className="shrink-0 font-mono text-muted-foreground">#{number}</span>
        <span className="shrink-0">
          <ResultPill status={send.leadscoutStatus} />
        </span>
        {send.problem ? (
          <span className="min-w-0 truncate text-destructive" title={send.problem}>
            {send.problem}
          </span>
        ) : null}
        <span className="ml-auto min-w-0 truncate text-muted-foreground tabular-nums" title={meta}>
          {meta}
        </span>
        {hasDetails ? (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className={cn(
              "flex shrink-0 items-center gap-0.5 rounded-sm px-1 font-mono text-[0.7rem] text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
              open && "bg-foreground/5 text-foreground",
            )}
          >
            Details
            <ChevronDown className={cn("size-3 transition-transform", open && "rotate-180")} aria-hidden />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="flex flex-col gap-3 border-t p-3">
          <div className="flex flex-col gap-1">
            <h4 className={SUB_HEAD}>What LeadScout said</h4>
            <dl className="flex flex-col divide-y">
              <Line label="Result" wrap>
                <span className="inline-flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1">
                  <span className={cn("inline-flex items-center gap-1.5", said.tone)}>
                    <SaidIcon className="size-3.5 shrink-0" aria-hidden />
                    <span className="font-medium text-foreground">{said.text}</span>
                  </span>
                  <span className="rounded-sm border bg-muted/60 px-1 font-mono text-[0.65rem] text-muted-foreground">
                    {said.code}
                  </span>
                </span>
              </Line>
              {link ? (
                <Line label="Offer link">
                  <span className="flex items-center justify-end gap-1.5">
                    <code className="block min-w-0 truncate font-mono text-[0.7rem]" title={link}>
                      {link}
                    </code>
                    <a href={link} target="_blank" rel="noopener noreferrer" className={SMALL_BUTTON}>
                      <ExternalLink aria-hidden />
                      Open
                    </a>
                    <button type="button" className={SMALL_BUTTON} onClick={() => copyText(link, "Link copied.")}>
                      <Copy aria-hidden />
                      Copy
                    </button>
                  </span>
                </Line>
              ) : null}
              {leadId ? (
                <Line label="LeadScout id">
                  <span className="font-mono text-[0.7rem]">{leadId}</span>
                </Line>
              ) : null}
              {reason ? (
                <Line label="Reason" wrap>
                  <span className={cn(said.tone === BAD.tone && "text-destructive")}>{reason}</span>
                </Line>
              ) : null}
              {send.durationMs ? (
                <Line label="Time">
                  <span className="tabular-nums">{(send.durationMs / 1000).toFixed(1)} s</span>
                </Line>
              ) : null}
            </dl>
          </div>

          {sent.length > 0 ? (
            <div className="flex flex-col gap-1 border-t pt-3">
              <h4 className={SUB_HEAD}>What we sent</h4>
              <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4">
                {sent.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="py-1 text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 truncate py-1" title={value}>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {send.request || send.response ? (
            <div className="flex flex-col gap-2 border-t pt-2">
              <button
                type="button"
                onClick={() => setRaw(!raw)}
                aria-expanded={raw}
                className="flex w-fit items-center gap-1 rounded-sm px-1 font-mono text-[0.7rem] text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
              >
                <Code className="size-3" aria-hidden />
                {raw ? "Hide raw" : "Show raw"}
                <ChevronDown className={cn("size-3 transition-transform", raw && "rotate-180")} aria-hidden />
              </button>
              {raw ? (
                <>
                  <JsonBlock title="Sent" text={send.request} />
                  <JsonBlock
                    title={
                      send.httpStatus != null && send.httpStatus >= 400 ? `Answer (HTTP ${send.httpStatus})` : "Answer"
                    }
                    text={send.response}
                  />
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

/** Raw JSON from LeadScout, spaced out to read. Shown as it came when it is not JSON. */
function JsonBlock({ title, text }: { title: string; text: string | null }) {
  let shown = text ?? ""
  try {
    shown = JSON.stringify(JSON.parse(shown), null, 2)
  } catch {
    // Not JSON: keep the text as it is.
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[0.7rem] text-muted-foreground uppercase">{title}</span>
        {shown ? (
          <button
            type="button"
            onClick={() => copyText(shown, "JSON copied.")}
            aria-label={`Copy the ${title.toLowerCase()} JSON`}
            className="rounded-sm p-1 text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
          >
            <Copy className="size-3" aria-hidden />
          </button>
        ) : null}
      </div>
      {shown ? (
        <pre
          className={cn(
            "max-h-72 overflow-auto rounded-sm bg-muted/60 p-2 font-mono text-[0.7rem] leading-relaxed",
            THIN_SCROLLBAR,
          )}
        >
          {shown}
        </pre>
      ) : (
        <p className="text-muted-foreground">Nothing saved.</p>
      )}
    </div>
  )
}

export { SendLine }
