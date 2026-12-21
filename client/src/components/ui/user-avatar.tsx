import { cn } from "@/lib/utils"

export interface UserAvatarProps {
  initials: string
  /** Used for the accessible label. Omit when the name is next to the avatar. */
  name?: string
  size?: "sm" | "md"
  tone?: "subtle" | "solid"
  className?: string
}

const sizeClasses = {
  sm: "size-[34px] text-caption-medium",
  md: "size-10 text-body-medium",
} as const

const toneClasses = {
  subtle: "bg-primary-subtle text-primary",
  solid: "bg-brand-600 text-sidebar-strong",
} as const

/**
 * Initials avatar. 34px in the sidebar, 40px in the top bar.
 */
export function UserAvatar({
  initials,
  name,
  size = "md",
  tone = "subtle",
  className,
}: UserAvatarProps) {
  return (
    <span
      role={name ? "img" : undefined}
      aria-label={name ? `${name} avatar` : undefined}
      aria-hidden={name ? undefined : true}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-medium select-none",
        sizeClasses[size],
        toneClasses[tone],
        className,
      )}
    >
      {initials}
    </span>
  )
}
