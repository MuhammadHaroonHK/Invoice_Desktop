import { ChevronDown, Plus, X } from "lucide-react"
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import { currencyNumberFormatter, formatCurrency } from "@/lib/format/currency"
import { getFormErrorMessage } from "@/lib/http"
import { cn } from "@/lib/utils"

import {
  type CatalogItem,
  type NewCatalogItemDraft,
} from "../data/new-invoice-data"

interface ServicePickerProps {
  items: CatalogItem[]
  isLoading?: boolean
  isError?: boolean
  onSelect: (item: CatalogItem) => void
  /** Create a real catalog entry, then add it to the invoice. */
  onCreate: (draft: NewCatalogItemDraft) => Promise<void>
}

const MAX_CATALOG_PRICE = 10_000_000

const lineKindOptions: ReadonlyArray<{
  value: NewCatalogItemDraft["kind"]
  label: string
}> = [
  { value: "service", label: "Service" },
  { value: "toner-refill", label: "Toner refill" },
  { value: "item", label: "Item" },
  { value: "service-charge", label: "Service charge" },
]

function parsePrice(value: string) {
  const digits = value.replace(/[^\d]/g, "")

  return digits ? Number(digits) : 0
}

/**
 * Combobox for the service catalog. Selecting an item appends a priced line;
 * the query is cleared so the next item can be picked immediately. When a
 * search has no matches, the picker can create the missing service, store it
 * in Services & items, and add it to the invoice in one step.
 */
export function ServicePicker({
  items,
  isLoading = false,
  isError = false,
  onSelect,
  onCreate,
}: ServicePickerProps) {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const skipNextFocusOpen = useRef(false)

  const hasQuery = query.trim().length > 0

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase()

    if (!term) return items

    return items.filter(
      (item) =>
        item.description.toLowerCase().includes(term) ||
        item.detail.toLowerCase().includes(term),
    )
  }, [items, query])

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
        setCreating(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)

    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open])

  /** Move focus back to search without the focus event reopening the list. */
  function focusSearch() {
    skipNextFocusOpen.current = true
    searchRef.current?.focus()
    window.setTimeout(() => {
      skipNextFocusOpen.current = false
    }, 0)
  }

  function closePicker() {
    setQuery("")
    setOpen(false)
    setCreating(false)
    focusSearch()
  }

  function startCreating() {
    if (!hasQuery || isLoading) return

    setCreating(true)
  }

  function handleSelect(item: CatalogItem) {
    onSelect(item)
    closePicker()
  }

  async function handleCreate(draft: NewCatalogItemDraft) {
    await onCreate(draft)
    closePicker()
  }

  function cancelCreating() {
    setCreating(false)
    focusSearch()
  }

  return (
    <div ref={containerRef} className="relative">
      <SearchInput
        ref={searchRef}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setCreating(false)
          setOpen(true)
        }}
        onFocus={() => {
          if (!skipNextFocusOpen.current) setOpen(true)
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            if (creating) {
              cancelCreating()
            } else {
              setOpen(false)
            }

            return
          }

          if (
            event.key === "Enter" &&
            !creating &&
            hasQuery &&
            !isLoading &&
            filteredItems.length === 0
          ) {
            event.preventDefault()
            startCreating()
          }
        }}
        placeholder="Search services or spare parts to add…"
        aria-label="Search services or spare parts"
        role="combobox"
        aria-expanded={open}
        aria-controls="service-picker-popup"
        aria-autocomplete="list"
        autoComplete="off"
        containerClassName="border border-border-strong bg-card"
        endAdornment={
          <ChevronDown
            className={cn(
              "size-4 transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
        }
      />

      {open ? (
        <div
          id="service-picker-popup"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-[min(28rem,calc(100dvh-10rem))] overflow-y-auto surface-card py-1 shadow-lg"
        >
          {creating ? (
            <NewCatalogItemForm
              initialName={query.trim()}
              onCancel={cancelCreating}
              onSubmit={handleCreate}
            />
          ) : (
            <>
              <div
                id="service-picker-results"
                role="listbox"
                aria-label="Services and spare parts"
                aria-busy={isLoading || undefined}
              >
                {isLoading ? (
                  <p className="px-3 py-3 text-body text-muted-foreground">
                    Loading the service catalog…
                  </p>
                ) : (
                  filteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      onClick={() => handleSelect(item)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-medium text-foreground">
                          {item.description}
                        </span>
                        <span className="block truncate text-caption text-muted-foreground">
                          {item.detail}
                        </span>
                      </span>
                      <span className="shrink-0 text-body-medium text-foreground">
                        {formatCurrency(item.unitPrice)}
                      </span>
                    </button>
                  ))
                )}
              </div>

              {isError ? (
                <p className="border-t border-border px-3 py-2.5 text-caption text-muted-foreground">
                  Could not load the catalog. Check your connection, or add the
                  line manually.
                </p>
              ) : null}

              {!isLoading && hasQuery ? (
                <CreateLinePrompt
                  query={query.trim()}
                  hasResults={filteredItems.length > 0}
                  onCreate={startCreating}
                />
              ) : null}

              {!isLoading &&
              !isError &&
              !hasQuery &&
              filteredItems.length === 0 ? (
                <p className="px-3 py-3 text-body text-muted-foreground">
                  Your catalog is empty. Start typing to create the first
                  service or item.
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

function CreateLinePrompt({
  query,
  hasResults,
  onCreate,
}: {
  query: string
  hasResults: boolean
  onCreate: () => void
}) {
  if (!hasResults) {
    return (
      <div className="flex items-center gap-3 px-3 py-2.5">
        <p className="min-w-0 flex-1 truncate text-body text-muted-foreground">
          No match for{" "}
          <span className="text-foreground">“{query}”</span>
        </p>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          leftIcon={Plus}
          onClick={onCreate}
          className="shrink-0"
        >
          Add
        </Button>
      </div>
    )
  }

  return (
    <div className="border-t border-border p-1.5">
      <button
        type="button"
        onClick={onCreate}
        className="group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-primary-subtle focus-visible:bg-primary-subtle focus-visible:outline-none"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary transition-colors group-hover:bg-card">
          <Plus className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-medium text-foreground">
            Add “{query}”
          </span>
          <span className="block text-caption text-muted-foreground">
            Save it to Services &amp; Items
          </span>
        </span>
      </button>
    </div>
  )
}

function NewCatalogItemForm({
  initialName,
  onCancel,
  onSubmit,
}: {
  initialName: string
  onCancel: () => void
  onSubmit: (draft: NewCatalogItemDraft) => Promise<void>
}) {
  const [name, setName] = useState(initialName)
  const [price, setPrice] = useState("")
  const [kind, setKind] = useState<NewCatalogItemDraft["kind"]>("service")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const priceValue = parsePrice(price)
  const nameValue = name.trim()
  const nameTooShort = nameValue.length > 0 && nameValue.length < 2
  const priceTooLarge = priceValue > MAX_CATALOG_PRICE
  const canSubmit =
    nameValue.length >= 2 && priceValue > 0 && !priceTooLarge && !saving

  const hint =
    nameValue.length === 0
      ? "Enter a name to continue."
      : nameTooShort
        ? "Use at least 2 characters."
        : priceValue <= 0
          ? "Enter a price to add this line."
          : priceTooLarge
            ? `Maximum ${formatCurrency(MAX_CATALOG_PRICE)}.`
            : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canSubmit) return

    setSaving(true)
    setError(null)

    try {
      await onSubmit({
        name: nameValue,
        unitPrice: priceValue,
        kind,
      })
    } catch (submitError) {
      setError(
        getFormErrorMessage(
          submitError,
          "Could not save this service. Please try again.",
        ),
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-3 pb-3 pt-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-caption-medium text-primary">New service or item</p>
          <p className="text-caption text-muted-foreground">
            Saves it to Services &amp; Items and adds it to this invoice.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          aria-label="Cancel adding a new service or item"
          className="-mr-1 flex size-7 shrink-0 items-center justify-center rounded-md text-subtle-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <Input
          label="Service or item"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Canon 725 toner"
          autoFocus
          disabled={saving}
          maxLength={120}
          error={nameTooShort ? "Use at least 2 characters." : undefined}
          className="gap-1"
          fieldClassName="h-9 rounded-md"
        />

        <Input
          label="Unit price (Rs)"
          value={price ? currencyNumberFormatter.format(priceValue) : ""}
          onChange={(event) =>
            setPrice(event.target.value.replace(/[^\d]/g, ""))
          }
          inputMode="numeric"
          placeholder="0"
          disabled={saving}
          maxLength={9}
          error={
            priceTooLarge
              ? `Maximum ${formatCurrency(MAX_CATALOG_PRICE)}.`
              : undefined
          }
          className="gap-1"
          fieldClassName="h-9 rounded-md"
        />

        <fieldset className="min-w-0">
          <legend className="text-caption-medium text-muted-foreground">
            Type
          </legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {lineKindOptions.map((option) => {
              const selected = kind === option.value

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  disabled={saving}
                  onClick={() => setKind(option.value)}
                  className={cn(
                    "h-8 rounded-full border px-2.5 text-caption-medium transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    "disabled:pointer-events-none disabled:opacity-50",
                    selected
                      ? "border-primary bg-primary-subtle text-primary"
                      : "border-border-strong bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-md bg-danger-surface px-2.5 py-2 text-caption text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p className="text-caption text-muted-foreground">
          {hint ? (
            hint
          ) : (
            <>
              Line total{" "}
              <span className="text-body-medium text-foreground">
                {formatCurrency(priceValue)}
              </span>
            </>
          )}
        </p>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            leftIcon={Plus}
            loading={saving}
            disabled={!canSubmit}
          >
            Save &amp; add
          </Button>
        </div>
      </div>
    </form>
  )
}
