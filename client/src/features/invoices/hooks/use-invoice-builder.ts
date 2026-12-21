import { useCallback, useEffect, useMemo, useState } from "react"

import {
  buildCustomLine,
  buildEmptyInvoiceDraft,
  buildInvoiceLine,
  clearSavedDraft,
  loadSavedDraft,
  saveDraftToStorage,
  type CatalogItem,
} from "../data/new-invoice-data"
import {
  calculateInvoiceTotals,
  type DiscountMode,
  type InvoiceDraft,
  type InvoiceLine,
} from "../model/invoice"

/**
 * Invoice-draft state for the builder. Totals are mirrored here for immediate
 * feedback; the API recalculates every amount when the invoice is issued.
 * Drafts are stored on this device so "Save draft" survives a reload.
 */
export function useInvoiceBuilder() {
  const [draft, setDraft] = useState<InvoiceDraft>(
    () => loadSavedDraft() ?? buildEmptyInvoiceDraft(),
  )

  const totals = useMemo(
    () =>
      calculateInvoiceTotals(
        draft.lines,
        draft.discountMode,
        draft.discountValue,
      ),
    [draft.discountMode, draft.discountValue, draft.lines],
  )

  const updateField = useCallback(
    <Key extends keyof InvoiceDraft>(
      field: Key,
      value: InvoiceDraft[Key],
    ) => {
      setDraft((current) => ({ ...current, [field]: value }))
    },
    [],
  )

  const updateLine = useCallback(
    (lineId: string, patch: Partial<InvoiceLine>) => {
      setDraft((current) => ({
        ...current,
        lines: current.lines.map((line) =>
          line.id === lineId ? { ...line, ...patch } : line,
        ),
      }))
    },
    [],
  )

  const removeLine = useCallback((lineId: string) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.filter((line) => line.id !== lineId),
    }))
  }, [])

  const addCatalogItem = useCallback((item: CatalogItem) => {
    setDraft((current) => ({
      ...current,
      lines: [...current.lines, buildInvoiceLine(item)],
    }))
  }, [])

  const addCustomLine = useCallback(() => {
    const line = buildCustomLine()

    setDraft((current) => ({
      ...current,
      lines: [...current.lines, line],
    }))

    return line.id
  }, [])

  // Keep the optional payment inside the current grand total. This also covers
  // a saved draft whose total changed after it was stored.
  useEffect(() => {
    if (draft.paymentAmount <= totals.grandTotal) return

    setDraft((current) =>
      current.paymentAmount > totals.grandTotal
        ? { ...current, paymentAmount: totals.grandTotal }
        : current,
    )
  }, [draft.paymentAmount, totals.grandTotal])

  const setDiscountMode = useCallback((mode: DiscountMode) => {
    setDraft((current) => ({ ...current, discountMode: mode }))
  }, [])

  const saveDraft = useCallback(() => {
    saveDraftToStorage(draft)
  }, [draft])

  const resetDraft = useCallback(() => {
    clearSavedDraft()
    setDraft(buildEmptyInvoiceDraft())
  }, [])

  return {
    draft,
    totals,
    updateField,
    updateLine,
    removeLine,
    addCatalogItem,
    addCustomLine,
    setDiscountMode,
    saveDraft,
    resetDraft,
  }
}
