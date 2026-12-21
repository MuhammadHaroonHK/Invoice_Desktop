import { useRef, type ChangeEvent, type ReactNode } from "react"

import { Input } from "@/components/ui/input"
import { formatDate, parseDateInputValue } from "@/lib/format/date"
import { cn } from "@/lib/utils"

interface DateFieldProps {
  id?: string
  label: string
  value: string
  min?: string
  max?: string
  placeholder?: string
  startAdornment?: ReactNode
  endAdornment?: ReactNode
  /** Applied to the outer stack (label + field). */
  className?: string
  /** Accessible name for the native picker; defaults to `label`. */
  ariaLabel?: string
  onChange: (value: string) => void
}

/**
 * Figma date field. The visible field stays identical to `Input` while a
 * transparent native date control sits over it. Chrome only opens the picker
 * from its (invisible) calendar icon, so `showPicker()` is called from the
 * click/key press itself to make the whole field open the calendar.
 */
export function DateField({
  id,
  label,
  value,
  min,
  max,
  placeholder = "Select date",
  startAdornment,
  endAdornment,
  className,
  ariaLabel,
  onChange,
}: DateFieldProps) {
  const pickerRef = useRef<HTMLInputElement>(null)

  function openCalendar() {
    const input = pickerRef.current
    if (!input) return

    const pickerInput = input as HTMLInputElement & {
      showPicker?: () => void
    }

    try {
      pickerInput.showPicker?.()
    } catch {
      // The picker may already be open or blocked; native focus still works.
      input.focus()
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.target.value)
  }

  return (
    <div className={cn("relative", className)}>
      <Input
        id={id}
        label={label}
        value={value ? formatDate(parseDateInputValue(value)) : ""}
        placeholder={placeholder}
        readOnly
        tabIndex={-1}
        startAdornment={startAdornment}
        endAdornment={endAdornment}
      />
      <input
        ref={pickerRef}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={handleChange}
        onClick={openCalendar}
        onKeyDown={(event) => {
          if (
            event.key !== "Enter" &&
            event.key !== " " &&
            event.key !== "ArrowDown"
          ) {
            return
          }

          event.preventDefault()
          openCalendar()
        }}
        aria-label={ariaLabel ?? label}
        className="absolute inset-x-0 bottom-0 z-10 h-10 w-full cursor-pointer opacity-0"
      />
    </div>
  )
}
