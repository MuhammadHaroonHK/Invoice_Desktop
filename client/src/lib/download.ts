/**
 * Save an in-memory blob through a temporary object URL. Used for invoice
 * PDFs so the browser shows its normal download flow.
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")

  anchor.href = url
  anchor.download = filename
  anchor.rel = "noopener"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()

  globalThis.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
