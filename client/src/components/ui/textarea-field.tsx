import { forwardRef, useId, type ComponentProps } from "react"

import { cn } from "@/lib/utils"

export interface TextareaFieldProps extends ComponentProps<"textarea"> {
  label?: string
  /** Muted guidance shown when there is no error. */
  helperText?: string
  /** Error message; also applies the error border and aria wiring. */
  error?: string
  /** Applied to the outer label/field/message stack. */
  className?: string
}

/**
 * Multi-line sibling of `Input`: same 8px radius, 14/20 text and inset border
 * that thickens to 2px when focused. Used by the service editor modal.
 */
export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  function TextareaField(
    {
      id,
      label,
      helperText,
      error,
      className,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()
    const textareaId = id ?? generatedId
    const messageId = `${textareaId}-message`
    const hasError = Boolean(error)
    const message = error ?? helperText

    return (
      <div className={cn("flex w-full flex-col gap-1.5", className)}>
        {label ? (
          <label
            htmlFor={textareaId}
            className="text-caption-medium text-muted-foreground"
          >
            {label}
          </label>
        ) : null}

        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={hasError || undefined}
          aria-describedby={
            [message ? messageId : null, ariaDescribedBy]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className={cn(
            "min-h-[84px] w-full resize-none rounded-control bg-card px-3 py-2.5",
            "text-body text-foreground placeholder:text-subtle-foreground",
            "shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
            "transition-shadow outline-none focus:shadow-[inset_0_0_0_2px_var(--color-primary)]",
            hasError &&
              "shadow-[inset_0_0_0_1px_var(--color-destructive)] focus:shadow-[inset_0_0_0_2px_var(--color-destructive)]",
            props.disabled && "cursor-not-allowed bg-muted",
          )}
          {...props}
        />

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
