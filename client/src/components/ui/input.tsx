import {
  forwardRef,
  useId,
  type ComponentProps,
  type ReactNode,
} from "react"

import { cn } from "@/lib/utils"

interface InputProps
  extends Omit<ComponentProps<"input">, "size"> {
  label?: string
  /** Muted guidance shown when there is no error. */
  helperText?: string
  /** Error message; also applies the error border and aria wiring. */
  error?: string
  /** Applied to the outer label/field/message stack. */
  className?: string
  /** Applied to the visual field wrapper (used by previews/tests). */
  fieldClassName?: string
  /** Optional leading element, e.g. a calendar icon on a date field. */
  startAdornment?: ReactNode
  /** Optional trailing element, e.g. a chevron for select-like fields. */
  endAdornment?: ReactNode
}

/**
 * Figma Input: 40px field, 8px radius, 1px border (2px on focus/error),
 * 14/20 text, 12/16 label + helper. Uses an inset box-shadow instead of a
 * border so the focus state thickens without shifting the text.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      id,
      label,
      helperText,
      error,
      className,
      fieldClassName,
      startAdornment,
      endAdornment,
      disabled,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const messageId = `${inputId}-message`
    const hasError = Boolean(error)
    const message = error ?? helperText

    return (
      <div className={cn("flex w-full flex-col gap-1.5", className)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="text-caption-medium text-muted-foreground"
          >
            {label}
          </label>
        ) : null}

        <div
          className={cn(
            "flex h-10 w-full items-center gap-2 rounded-control bg-card px-3",
            "shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
            "transition-shadow focus-within:shadow-[inset_0_0_0_2px_var(--color-primary)]",
            hasError &&
              "shadow-[inset_0_0_0_1px_var(--color-destructive)] focus-within:shadow-[inset_0_0_0_2px_var(--color-destructive)]",
            disabled &&
              "bg-muted focus-within:shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
            fieldClassName,
          )}
        >
          {startAdornment ? (
            <span className="flex shrink-0 items-center text-muted-foreground">
              {startAdornment}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={
              [message ? messageId : null, ariaDescribedBy]
                .filter(Boolean)
                .join(" ") || undefined
            }
            className={cn(
              "min-w-0 flex-1 bg-transparent text-body text-foreground",
              "placeholder:text-subtle-foreground focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:text-subtle-foreground",
            )}
            {...props}
          />
          {endAdornment ? (
            <span className="flex shrink-0 items-center text-muted-foreground">
              {endAdornment}
            </span>
          ) : null}
        </div>

        {message ? (
          <p
            id={messageId}
            className={cn(
              "text-caption",
              hasError ? "text-danger" : "text-subtle-foreground",
            )}
          >
            {message}
          </p>
        ) : null}
      </div>
    )
  },
)
