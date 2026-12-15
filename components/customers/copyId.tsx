"use client"

import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * An application ID with a copy button after it (owner, 2026-12-15). The
 * button shows only while the row is under the mouse, but always keeps its
 * space, so nothing moves when it appears. The row needs `group/row`.
 */
function CopyId({ id }: { id: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {id}
      <CopyButton value={id} />
    </span>
  )
}

/** Just the button, for a cell whose ID is already a link or a button. */
function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy(event: React.MouseEvent) {
    // Copying is not opening: the row under it must not react.
    event.stopPropagation()
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      // The browser said no: nothing copied, nothing shown.
    }
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? "Copied" : "Copy ID"}
            className={cn(
              "inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground",
              // Hidden with opacity, never removed, so its space stays.
              "opacity-0 transition-opacity group-hover/row:opacity-100 hover:bg-muted hover:text-foreground",
              "focus-visible:opacity-100 focus-visible:outline-1 focus-visible:outline-ring",
              copied && "opacity-100",
            )}
          />
        }
      >
        {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
      </TooltipTrigger>
      <TooltipContent>{copied ? "Copied" : "Copy ID"}</TooltipContent>
    </Tooltip>
  )
}

export { CopyButton, CopyId }
