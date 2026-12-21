import { useEffect, useRef, useState } from "react"
import {
  Outlet,
  useLocation,
  useMatches,
  useSearchParams,
} from "react-router-dom"

import { AppShell } from "./app-shell"
import type { AppShellHandle } from "./app-shell-handle"
import { TrialExpiredScreen } from "./components/trial-expired-screen"

import { useAuth, useTrialExpired } from "@/features/auth"
import { useBranding } from "@/features/branding"

function isAppShellHandle(value: unknown): value is AppShellHandle {
  return Boolean(
    value &&
      typeof value === "object" &&
      "activeItem" in value &&
      "title" in value,
  )
}

/**
 * Protected layout for every authenticated page. Page metadata comes from the
 * route `handle`; the top-bar search is stored in the URL so page components
 * can filter without owning the chrome.
 */
export function AppShellLayout() {
  const { user } = useAuth()
  const { branding } = useBranding()
  const matches = useMatches()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const trialExpired = useTrialExpired(user)

  // Keep the input controlled locally so fast typing never loses characters
  // while the URL query is updated. The URL remains the page-facing source of
  // truth and survives reloads/back navigation.
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "")
  const previousPathname = useRef(pathname)
  const lastUrlQuery = useRef(searchParams.get("q") ?? "")

  // Keep the input in sync with external URL changes (route changes, "Clear
  // filters", deep links) without clobbering characters the user is typing
  // before the debounce writes them to the URL.
  useEffect(() => {
    const nextQuery = searchParams.get("q") ?? ""
    const pathChanged = previousPathname.current !== pathname

    if (pathChanged) previousPathname.current = pathname

    if (!pathChanged && nextQuery === lastUrlQuery.current) return

    lastUrlQuery.current = nextQuery
    setSearch(nextQuery)
  }, [pathname, searchParams])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const currentQuery = searchParams.get("q") ?? ""
      if (currentQuery === search) return

      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)

          if (search) next.set("q", search)
          else next.delete("q")

          return next
        },
        { replace: true },
      )
    }, 150)

    return () => window.clearTimeout(timeout)
  }, [search, searchParams, setSearchParams])

  if (!user) return null

  if (trialExpired) return <TrialExpiredScreen />

  const handle = [...matches]
    .reverse()
    .find((match) => isAppShellHandle(match.handle))?.handle as
    | AppShellHandle
    | undefined

  const firstName = user.name.trim().split(/\s+/)[0] ?? "there"
  const subtitleValue = handle?.subtitle
  const subtitle =
    typeof subtitleValue === "function"
      ? subtitleValue(firstName)
      : subtitleValue

  return (
    <AppShell
      activeItem={handle?.activeItem ?? "dashboard"}
      title={handle?.title ?? branding.name}
      subtitle={subtitle}
      searchPlaceholder={handle?.searchPlaceholder}
      searchValue={search}
      onSearchChange={setSearch}
      hideSearch={handle?.hideSearch}
    >
      <Outlet />
    </AppShell>
  )
}
