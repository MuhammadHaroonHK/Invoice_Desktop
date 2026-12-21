import { useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Sidebar, type SidebarUser } from "@/app/layouts/components/sidebar"
import { TopBar } from "@/app/layouts/components/top-bar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  desktopNavSections,
  platformNavSections,
  shopAdminNavSections,
  shopNavSections,
  type NavItem,
  type NavItemKey,
} from "@/config/navigation"
import { routes } from "@/config/routes"
import {
  accountRoleLabel,
  isPlatformAdmin,
  useAuth,
} from "@/features/auth"
import { useBranding } from "@/features/branding"
import { useShopChatUnread, useSupportUnreadSummary } from "@/features/support"
import { isDesktopRuntime } from "@/lib/desktop"
import { getInitials } from "@/lib/format/name"
import { useNotificationSound } from "@/lib/hooks/use-notification-sound"
import { openSupportChat } from "@/lib/support-chat"

export interface AppShellProps {
  activeItem: NavItemKey
  title: string
  subtitle?: string
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  hideSearch?: boolean
  children: ReactNode
}

/**
 * Shared authenticated shell: fixed dark sidebar on desktop, a slide-over
 * navigation drawer below `lg`, and the Figma top bar. Pages provide their
 * own title, subtitle and content.
 */
export function AppShell({
  activeItem,
  title,
  subtitle,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  hideSearch = false,
  children,
}: AppShellProps) {
  const { user, logout } = useAuth()
  const { branding } = useBranding()
  const navigate = useNavigate()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const desktop = isDesktopRuntime()
  const platformAdmin = isPlatformAdmin(user)
  const shopOwner = Boolean(user?.shopId && user.role === "admin")
  const supportUnread = useSupportUnreadSummary(
    Boolean(user && platformAdmin && !desktop),
  )
  const supportUnreadConversations = supportUnread.data?.conversations ?? 0
  const shopChatUnread = useShopChatUnread(shopOwner && !desktop)

  useNotificationSound(
    supportUnread.data?.messages ?? 0,
    Boolean(user && platformAdmin),
    supportUnread.isSuccess,
  )

  if (!user) return null

  const navBadges = {
    support: supportUnreadConversations,
    chat: shopChatUnread,
  }
  const navSections = desktop
    ? desktopNavSections
    : platformAdmin
      ? platformNavSections
      : user.role === "admin"
        ? shopAdminNavSections
        : shopNavSections
  const sidebarUser: SidebarUser = {
    name: user.name,
    role: desktop ? "Shop owner" : accountRoleLabel(user),
    initials: getInitials(user.name),
  }
  const sidebarBrand = {
    name: branding.name,
    logoUrl: branding.logoUrl,
    subtitle: branding.subtitle,
  }

  async function handleLogout() {
    try {
      await logout()
      navigate(routes.login, { replace: true })
    } catch {
      toast.error(
        "Could not sign out. Please check your connection and try again.",
      )
    }
  }

  function handleNavigate(item: NavItem) {
    setMobileNavOpen(false)

    if (item.action === "support-chat") {
      openSupportChat()
      return
    }

    navigate(item.href)
  }

  return (
    <div className="flex min-h-dvh min-w-0 bg-background">
      <div className="sticky top-0 hidden h-dvh shrink-0 lg:block">
        <Sidebar
          activeItem={activeItem}
          sections={navSections}
          brand={sidebarBrand}
          user={sidebarUser}
          badges={navBadges}
          onNavigate={handleNavigate}
          onLogout={
            desktop
              ? undefined
              : () => {
                  void handleLogout()
                }
          }
        />
      </div>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent
          side="left"
          showCloseButton
          className="w-[248px]! max-w-[85vw] border-0 bg-sidebar p-0 [&_[data-slot=sheet-close]]:text-sidebar-foreground [&_[data-slot=sheet-close]]:hover:bg-sidebar-active [&_[data-slot=sheet-close]]:hover:text-sidebar-strong"
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            {branding.name} main navigation
          </SheetDescription>
          <Sidebar
            activeItem={activeItem}
            sections={navSections}
            brand={sidebarBrand}
            user={sidebarUser}
            badges={navBadges}
            onNavigate={handleNavigate}
            onLogout={
              desktop
                ? undefined
                : () => {
                    void handleLogout()
                  }
            }
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          title={title}
          subtitle={subtitle}
          searchPlaceholder={searchPlaceholder}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          showSearch={!hideSearch}
          userInitials={getInitials(user.name)}
          onMenuClick={() => setMobileNavOpen(true)}
          className="sticky top-0 z-20"
        />

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
