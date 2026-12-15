"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef } from "react"
import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * Set once this tab has moved between pages inside the app. Then the page
 * before this one is an app page, and Go back can return to it exactly: the
 * same list, filters and page number, since all of those live in its address.
 */
const MOVED_KEY = "lms:moved-in-app"

function hasMoved(): boolean {
  try {
    return window.sessionStorage.getItem(MOVED_KEY) === "1"
  } catch {
    return false
  }
}

function setMoved(moved: boolean) {
  try {
    if (moved) window.sessionStorage.setItem(MOVED_KEY, "1")
    else window.sessionStorage.removeItem(MOVED_KEY)
  } catch {
    // No storage: Go back uses the page's own fallback.
  }
}

/**
 * Lives in the app's layout. A fresh start (sign in, a typed address, a
 * reload) forgets the old moves, so the page before may not be ours; each move
 * to another page after that remembers one.
 */
function NavigationMemory() {
  const pathname = usePathname()
  const first = useRef(pathname)

  useEffect(() => {
    setMoved(false)
  }, [])

  useEffect(() => {
    if (pathname !== first.current) setMoved(true)
  }, [pathname])

  return null
}

/**
 * The chevron beside a page title. Goes to the page you came from. Opened
 * straight from a link or a reload, it goes to `fallback` instead.
 */
function BackButton({ fallback, label }: { fallback: string; label?: string }) {
  const router = useRouter()

  return (
    // Below the smallest preset, so the box is set by hand. `after` stretches
    // the clickable area out past the border: 20px to see, 32px to hit.
    <Button
      variant="outline"
      size="icon-xs"
      className="relative size-5 rounded-md bg-card after:absolute after:-inset-1.5 [&_svg]:size-3"
      aria-label={label ?? "Go back"}
      // Still a real link to the fallback, for a new tab or no script.
      render={
        <Link
          href={fallback}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
            if (!hasMoved()) return
            event.preventDefault()
            router.back()
          }}
        />
      }
    >
      <ChevronLeft />
    </Button>
  )
}

export { BackButton, NavigationMemory }
