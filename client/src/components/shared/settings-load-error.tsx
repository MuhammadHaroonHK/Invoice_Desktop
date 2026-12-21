import { AlertCircle, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/http"

interface SettingsLoadErrorProps {
  title: string
  error: unknown
  onRetry: () => void
}

/** Shared failure state for settings queries. */
export function SettingsLoadError({
  title,
  error,
  onRetry,
}: SettingsLoadErrorProps) {
  return (
    <div className="rounded-card border border-danger/20 bg-danger-surface p-5">
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 size-5 shrink-0 text-danger"
          aria-hidden
        />
        <div>
          <p className="text-body-medium text-danger">{title}</p>
          <p className="mt-0.5 text-caption text-danger/90">
            {getErrorMessage(error)}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-4"
        onClick={onRetry}
      >
        <RefreshCw aria-hidden />
        Try again
      </Button>
    </div>
  )
}
