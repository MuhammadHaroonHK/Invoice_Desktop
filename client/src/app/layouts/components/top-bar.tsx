import { Calendar, Menu } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/ui/search-input"
import { UserAvatar } from "@/components/ui/user-avatar"
import { formatShortDate } from "@/lib/format/date"
import { cn } from "@/lib/utils"

export interface TopBarProps {
  title: string
  subtitle?: string
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  /** Pre-formatted date. Defaults to today, e.g. "Mon, 26 Oct 2026". */
  date?: string
  userInitials?: string
  /** Heading level for the page title. Use `h1` on app pages, `h2` in previews. */
  titleAs?: "h1" | "h2" | "h3"
  /** Shows the mobile menu trigger when provided. */
  onMenuClick?: () => void
  /** Extra controls rendered before the avatar. */
  actions?: ReactNode
  /** Hide the search field on pages that do not use it. Defaults to true. */
  showSearch?: boolean
  className?: string
}

/**
 * Figma Top Bar: 72px tall, 32px gutters, title 22/30 Semi Bold + 12/16 subtitle,
 * 300px search, date chip, 40px avatar. On mobile the search moves to a second
 * row so the title stays readable.
 */
export function TopBar({
  title,
  subtitle,
  searchPlaceholder = "Search invoice # or customer…",
  searchValue,
  onSearchChange,
  date,
  userInitials = "AS",
  titleAs: Title = "h1",
  onMenuClick,
  actions,
  showSearch = true,
  className,
}: TopBarProps) {
  const displayDate = date ?? formatShortDate()

  const search = (
    <SearchInput
      aria-label="Search"
      placeholder={searchPlaceholder}
      value={searchValue}
      onChange={
        onSearchChange ? (event) => onSearchChange(event.target.value) : undefined
      }
    />
  )

  return (
    <header
      className={cn(
        "border-b border-border bg-card lg:h-[72px]",
        className,
      )}
    >
      <div className="flex h-[72px] items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:h-full lg:px-8">
        {onMenuClick ? (
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
        ) : null}

        <div className="min-w-0 flex-1">
          <Title className="truncate text-h1 text-foreground">{title}</Title>
          {subtitle ? (
            <p className="truncate text-caption text-muted-foreground">
              {subtitle}
            </p>
          ) : null}
        </div>

        {showSearch ? (
          <div className="hidden w-[300px] shrink-0 md:block lg:w-[260px] xl:w-[300px]">
            {search}
          </div>
        ) : null}

        <div className="hidden h-10 shrink-0 items-center gap-2 rounded-control border border-border px-3 xl:flex">
          <Calendar
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={2.4}
            aria-hidden
          />
          <span className="text-body-medium whitespace-nowrap text-muted-foreground">
            {displayDate}
          </span>
        </div>

        {actions}

        <UserAvatar
          initials={userInitials}
          size="md"
          tone="subtle"
          name="Account"
        />
      </div>

      {showSearch ? (
        <div className="px-4 pb-3 md:hidden sm:px-6">{search}</div>
      ) : null}
    </header>
  )
}
