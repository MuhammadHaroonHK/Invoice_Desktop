import {
  forwardRef,
  type ComponentProps,
  type ReactNode,
} from "react"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SearchInputProps
  extends Omit<ComponentProps<"input">, "type" | "size"> {
  containerClassName?: string
  /** Optional trailing control, e.g. a chevron on a combobox trigger. */
  endAdornment?: ReactNode
}

/**
 * Figma search field: 40px height, 8px radius, subtle background, no border.
 * Doubles as a lightweight filter input in tables and lists.
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(
    {
      className,
      containerClassName,
      disabled,
      endAdornment,
      ...props
    },
    ref,
  ) {
    return (
      <div
        className={cn(
          "flex h-10 w-full items-center gap-2 rounded-control bg-muted px-3",
          "focus-within:ring-2 focus-within:ring-ring/25",
          disabled && "opacity-60",
          containerClassName,
        )}
      >
        <Search
          className="size-4 shrink-0 text-subtle-foreground"
          strokeWidth={2.4}
          aria-hidden
        />
        <input
          ref={ref}
          type="search"
          disabled={disabled}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-body text-foreground",
            "placeholder:text-subtle-foreground focus-visible:outline-none",
            "disabled:cursor-not-allowed",
            "[&::-webkit-search-cancel-button]:hidden",
            className,
          )}
          {...props}
        />
        {endAdornment ? (
          <span className="flex shrink-0 items-center text-muted-foreground">
            {endAdornment}
          </span>
        ) : null}
      </div>
    )
  },
)
