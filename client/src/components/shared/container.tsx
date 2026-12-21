import type { ComponentPropsWithoutRef } from "react"

import { cn } from "@/lib/utils"

const sizeClasses = {
  content: "max-w-content",
  page: "max-w-page",
  wide: "max-w-wide",
} as const

interface ContainerProps extends ComponentPropsWithoutRef<"div"> {
  /** Max width of the content grid. Defaults to the standard page width. */
  size?: keyof typeof sizeClasses
}

/**
 * Horizontal page rhythm: centres content and applies the responsive gutters.
 * Every section should nest its content in a Container.
 */
export function Container({
  size = "page",
  className,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  )
}
