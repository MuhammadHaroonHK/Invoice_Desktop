import { Copy, RefreshCw } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { generatePassword } from "@/lib/password"

interface PasswordGeneratorProps {
  value: string
  disabled?: boolean
  onGenerate: (password: string) => void
}

export function PasswordGenerator({
  value,
  disabled = false,
  onGenerate,
}: PasswordGeneratorProps) {
  const [generatedPassword, setGeneratedPassword] = useState("")
  const isCurrentSuggestion =
    generatedPassword !== "" && generatedPassword === value

  function generateSuggestion() {
    const password = generatePassword()
    setGeneratedPassword(password)
    onGenerate(password)
  }

  async function copySuggestion() {
    if (!isCurrentSuggestion) return

    try {
      await navigator.clipboard.writeText(generatedPassword)
      toast.success("Password copied")
    } catch {
      toast.error("Could not copy the password. Select it and copy manually.")
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        leftIcon={RefreshCw}
        disabled={disabled}
        onClick={generateSuggestion}
        className="self-start"
      >
        {isCurrentSuggestion ? "Generate another" : "Suggest a password"}
      </Button>

      {isCurrentSuggestion ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-muted/40 px-3 py-2">
          <code className="break-all font-mono text-caption text-foreground">
            {generatedPassword}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={Copy}
            disabled={disabled}
            onClick={() => {
              void copySuggestion()
            }}
          >
            Copy
          </Button>
        </div>
      ) : null}
    </div>
  )
}
