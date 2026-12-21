import {
  forwardRef,
  useId,
  type ComponentProps,
} from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

export interface SelectOption {
  value: string
  label: string
}

export interface SelectFieldProps
  extends Omit<ComponentProps<"select">, "size" | "children"> {
  label?: string
  /** Muted guidance shown when there is no error. */
  helperText?: string
  /** Error message; also applies the error border and aria wiring. */
  error?: string
  options: readonly SelectOption[]
  /** Applied to the outer label/field/message stack. */
  className?: string
  /** Applied to the visual field wrapper. */
  fieldClassName?: string
}

/**
 * Figma form select: same 40px field, 8px radius and inset border as `Input`.
 * A transparent native select sits on top of the styled value so keyboard,
 * touch and platform pickers keep working without a custom popover.
 */
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  function SelectField(
    {
      id,
      label,
      helperText,
      error,
      options,
      className,
      fieldClassName,
      disabled,
      value,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) {
    const generatedId = useId()
    const selectId = id ?? generatedId
    const messageId = `${selectId}-message`
    const hasError = Boolean(error)
    const message = error ?? helperText
    const selectedLabel =
      options.find((option) => option.value === value)?.label ?? "Select"

    return (
      <div className={cn("flex w-full flex-col gap-1.5", className)}>
        {label ? (
          <label
            htmlFor={selectId}
            className="text-caption-medium text-muted-foreground"
          >
            {label}
          </label>
        ) : null}

        <div
          className={cn(
            "relative flex h-10 w-full items-center gap-2 rounded-control bg-card px-3",
            "shadow-[inset_0_0_0_1px_var(--color-border-strong)]",
            "transition-shadow focus-within:shadow-[inset_0_0_0_2px_var(--color-primary)]",
            hasError &&
              "shadow-[inset_0_0_0_1px_var(--color-destructive)] focus-within:shadow-[inset_0_0_0_2px_var(--color-destructive)]",
            disabled && "bg-muted",
            fieldClassName,
          )}
        >
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-left text-body text-foreground",
              disabled && "text-subtle-foreground",
            )}
          >
            {selectedLabel}
          </span>

          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />

          <select
            ref={ref}
            id={selectId}
            value={value}
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={
              [message ? messageId : null, ariaDescribedBy]
                .filter(Boolean)
                .join(" ") || undefined
            }
            className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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
