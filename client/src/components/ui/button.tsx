import { forwardRef, type ComponentProps } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2, type LucideIcon } from "lucide-react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control",
    "text-body-medium whitespace-nowrap transition-colors select-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-brand-700 active:bg-brand-800",
        accent:
          "bg-emerald-400 text-slate-950 hover:bg-emerald-300 active:bg-emerald-500",
        secondary:
          "border border-border-strong bg-card text-foreground hover:bg-muted active:bg-secondary",
        ghost: "text-primary hover:bg-primary-subtle active:bg-brand-100",
        danger:
          "bg-destructive text-destructive-foreground hover:bg-danger active:bg-danger/90",
      },
      size: {
        sm: "h-9 px-3",
        md: "h-10 px-4",
        lg: "h-11 px-5",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
)

interface ButtonProps
  extends ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a router Link) with button styling. */
  asChild?: boolean
  /** Replaces the left icon with a spinner and disables the button. */
  loading?: boolean
  leftIcon?: LucideIcon
  rightIcon?: LucideIcon
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      disabled,
      children,
      ...props
    },
    ref,
  ) {
    const classes = cn(buttonVariants({ variant, size }), className)

    if (asChild) {
      return (
        <Slot.Root ref={ref} className={classes} {...props}>
          {children}
        </Slot.Root>
      )
    }

    return (
      <button
        ref={ref}
        data-slot="button"
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : LeftIcon ? (
          <LeftIcon aria-hidden />
        ) : null}
        {children}
        {!loading && RightIcon ? <RightIcon aria-hidden /> : null}
      </button>
    )
  },
)
