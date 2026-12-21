import type {
  PublicInvoiceDetail,
  PublicPayment,
} from "../modules/invoices/invoice.service.js"

import { cloudinaryJpegUrl } from "./cloudinary.js"

/**
 * Dependency-free PDF writer for issued invoices.
 *
 * It emits a valid PDF 1.4 document using the standard Helvetica fonts and
 * WinAnsi encoding, so the server can stream a printable invoice without
 * shipping a native PDF toolchain. Amounts are the immutable snapshot stored on
 * the invoice; the generator never reads the live catalog.
 */

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const CONTENT_RIGHT = PAGE_WIDTH - MARGIN

type Rgb = readonly [number, number, number]

const COLORS = {
  foreground: [0.059, 0.09, 0.165] as Rgb, // #0f172a
  muted: [0.278, 0.333, 0.412] as Rgb, // #475569
  subtle: [0.58, 0.639, 0.722] as Rgb, // #94a3b8
  primary: [0.145, 0.388, 0.922] as Rgb, // #2563eb
  border: [0.886, 0.914, 0.941] as Rgb, // #e2e8f0
  surface: [0.945, 0.961, 0.98] as Rgb, // #f1f5f9
  success: [0.082, 0.502, 0.239] as Rgb, // #15803d
  warning: [0.706, 0.325, 0.035] as Rgb, // #b45309
  danger: [0.725, 0.11, 0.11] as Rgb, // #b91c1c
  white: [1, 1, 1] as Rgb,
}

const moneyFormatter = new Intl.NumberFormat("en-GB", {
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const paymentMethodLabels: Record<PublicPayment["method"], string> = {
  cash: "Cash",
  card: "Card",
  "bank-transfer": "Bank transfer",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
}

function money(amount: number) {
  return `Rs ${moneyFormatter.format(amount)}`
}

function date(value: string) {
  return dateFormatter.format(new Date(value))
}

function format(value: number) {
  return value.toFixed(3).replace(/\.?0+$/, "") || "0"
}

function rgb(color: Rgb, stroke = false) {
  return `${format(color[0])} ${format(color[1])} ${format(color[2])} ${
    stroke ? "RG" : "rg"
  }`
}

/**
 * Standard fonts only cover WinAnsi; replace the few typographic characters
 * used by the catalog with their ASCII equivalents.
 */
function sanitize(value: string) {
  return value
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7e]/g, "?")
}

function escapePdfText(value: string) {
  return sanitize(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
}

/** Conservative text measurement used for alignment and wrapping. */
function textWidth(value: string, size: number, bold = false) {
  let units = 0

  for (const character of sanitize(value)) {
    if ("il.,:;!'|".includes(character)) units += 0.28
    else if ("mwMW@".includes(character)) units += 0.86
    else if (character === " ") units += 0.28
    else if (character >= "A" && character <= "Z") units += 0.68
    else units += bold ? 0.56 : 0.52
  }

  return units * size
}

function truncate(value: string, maxWidth: number, size: number, bold = false) {
  if (textWidth(value, size, bold) <= maxWidth) return value

  let result = sanitize(value)

  while (result.length > 1 && textWidth(`${result}...`, size, bold) > maxWidth) {
    result = result.slice(0, -1)
  }

  return `${result.trimEnd()}...`
}

function wrap(value: string, maxWidth: number, size: number, maxLines = 2) {
  const words = sanitize(value).split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word

    if (textWidth(candidate, size) <= maxWidth || !current) {
      current = candidate
      continue
    }

    lines.push(current)
    current = word

    if (lines.length === maxLines) break
  }

  if (lines.length < maxLines && current) {
    lines.push(current)
  }

  if (lines.length === maxLines) {
    const consumed = lines.join(" ").split(/\s+/).length
    const total = words.length

    if (consumed < total) {
      lines[maxLines - 1] = truncate(lines[maxLines - 1] ?? "", maxWidth, size)
    }
  }

  return lines
}

export interface PdfLogo {
  data: Buffer
  width: number
  height: number
}

function jpegDimensions(data: Buffer): { width: number; height: number } | null {
  if (data[0] !== 0xff || data[1] !== 0xd8) return null

  let offset = 2

  while (offset + 9 <= data.length) {
    if (data[offset] !== 0xff) {
      offset += 1
      continue
    }

    const marker = data[offset + 1]

    if (marker === undefined) break

    // SOF0-SOF15, excluding DHT (C4), JPG (C8) and DAC (CC).
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc
    ) {
      const height = data.readUInt16BE(offset + 5)
      const width = data.readUInt16BE(offset + 7)

      if (width > 0 && height > 0) return { width, height }
    }

    if (
      marker === 0x01 ||
      marker === 0xd8 ||
      marker === 0xd9 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      offset += 2
      continue
    }

    const length = data.readUInt16BE(offset + 2)

    if (length < 2) return null

    offset += 2 + length
  }

  return null
}

/** Fetch a Cloudinary logo as a small JPEG suitable for PDF embedding. */
export async function loadPdfLogo(
  logoUrl: string | null,
): Promise<PdfLogo | null> {
  if (!logoUrl) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8_000)

  try {
    const response = await fetch(cloudinaryJpegUrl(logoUrl), {
      signal: controller.signal,
    })

    if (!response.ok) return null

    const data = Buffer.from(await response.arrayBuffer())

    if (data.length === 0 || data.length > 3_000_000) return null

    const dimensions = jpegDimensions(data)

    if (!dimensions) return null

    return { data, ...dimensions }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

class PdfBuilder {
  private readonly pages: string[][] = []

  private readonly images: PdfLogo[] = []

  private current: string[] = []

  constructor(private readonly footerLabel = "Shop billing") {
    this.addPage()
  }

  addPage() {
    this.current = []
    this.pages.push(this.current)
  }

  get pageCount() {
    return this.pages.length
  }

  text(
    value: string,
    x: number,
    top: number,
    options: {
      size?: number
      bold?: boolean
      color?: Rgb
      align?: "left" | "right"
    } = {},
  ) {
    const {
      size = 9,
      bold = false,
      color = COLORS.foreground,
      align = "left",
    } = options
    const safe = escapePdfText(value)
    const xPosition =
      align === "right" ? x - textWidth(safe, size, bold) : x

    this.current.push(
      `BT /${bold ? "F2" : "F1"} ${format(size)} Tf ${rgb(color)} 1 0 0 1 ${format(
        xPosition,
      )} ${format(PAGE_HEIGHT - top)} Tm (${safe}) Tj ET`,
    )
  }

  rect(x: number, top: number, width: number, height: number, color: Rgb) {
    this.current.push(
      `${rgb(color)} ${format(x)} ${format(PAGE_HEIGHT - top - height)} ${format(
        width,
      )} ${format(height)} re f`,
    )
  }

  line(
    x1: number,
    top1: number,
    x2: number,
    top2: number,
    color: Rgb = COLORS.border,
    width = 0.6,
  ) {
    this.current.push(
      `${rgb(color, true)} ${format(width)} w ${format(x1)} ${format(
        PAGE_HEIGHT - top1,
      )} m ${format(x2)} ${format(PAGE_HEIGHT - top2)} l S`,
    )
  }

  image(
    image: PdfLogo,
    x: number,
    top: number,
    drawWidth: number,
    drawHeight: number,
  ) {
    const index = this.images.push(image)

    this.current.push(
      `q ${format(drawWidth)} 0 0 ${format(drawHeight)} ${format(x)} ${format(
        PAGE_HEIGHT - top - drawHeight,
      )} cm /Im${index} Do Q`,
    )
  }

  addFooter() {
    const total = this.pages.length
    const footer = truncate(this.footerLabel, 300, 8)

    this.pages.forEach((commands, index) => {
      commands.push(
        `${rgb(COLORS.border, true)} 0.6 w ${format(MARGIN)} ${format(
          PAGE_HEIGHT - 792,
        )} m ${format(CONTENT_RIGHT)} ${format(PAGE_HEIGHT - 792)} l S`,
        `BT /F1 8 Tf ${rgb(COLORS.subtle)} 1 0 0 1 ${format(MARGIN)} ${format(
          PAGE_HEIGHT - 808,
        )} Tm (${escapePdfText(footer)}) Tj ET`,
        `BT /F1 8 Tf ${rgb(COLORS.subtle)} 1 0 0 1 ${format(
          CONTENT_RIGHT - textWidth(`Page ${index + 1} of ${total}`, 8),
        )} ${format(PAGE_HEIGHT - 808)} Tm (Page ${index + 1} of ${total}) Tj ET`,
      )
    })
  }

  build() {
    this.addFooter()

    const objects: string[] = []
    const pageObjectIds: number[] = []

    // 1 catalog, 2 pages, 3 Helvetica, 4 Helvetica-Bold, then one image per
    // logo, then content/page pairs.
    const firstPageObjectId = 5 + this.images.length
    const xObjectResources =
      this.images.length > 0
        ? ` /XObject << ${this.images
            .map((_, index) => `/Im${index + 1} ${5 + index} 0 R`)
            .join(" ")} >>`
        : ""

    this.pages.forEach((commands, index) => {
      const contentId = firstPageObjectId + index * 2
      const pageId = contentId + 1
      const content = commands.join("\n")

      pageObjectIds.push(pageId)
      objects[contentId - 1] =
        `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`
      objects[pageId - 1] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectResources} >> /Contents ${contentId} 0 R >>`
    })

    objects[0] = "<< /Type /Catalog /Pages 2 0 R >>"
    objects[1] = `<< /Type /Pages /Kids [${pageObjectIds
      .map((id) => `${id} 0 R`)
      .join(" ")}] /Count ${this.pages.length} >>`
    objects[2] =
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"
    objects[3] =
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"

    this.images.forEach((image, index) => {
      const objectId = 5 + index
      objects[objectId - 1] =
        `<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.data.length} >>\nstream\n${image.data.toString("latin1")}\nendstream`
    })

    let pdf = "%PDF-1.4\n"
    const offsets: number[] = []

    objects.forEach((body, index) => {
      offsets.push(pdf.length)
      pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
    })

    const xrefOffset = pdf.length
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`

    for (const offset of offsets) {
      pdf += `${String(offset).padStart(10, "0")} 00000 n \n`
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`

    return pdf
  }
}

function statusColor(status: PublicInvoiceDetail["status"]): Rgb {
  if (status === "paid") return COLORS.success
  if (status === "partially-paid") return COLORS.warning
  if (status === "unpaid") return COLORS.danger
  return COLORS.muted
}

function drawTableHeader(pdf: PdfBuilder, top: number) {
  pdf.rect(MARGIN, top, CONTENT_RIGHT - MARGIN, 22, COLORS.surface)
  pdf.text("#", MARGIN + 8, top + 15, { size: 8, bold: true, color: COLORS.muted })
  pdf.text("DESCRIPTION", 78, top + 15, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  })
  pdf.text("QTY", 372, top + 15, {
    size: 8,
    bold: true,
    color: COLORS.muted,
    align: "right",
  })
  pdf.text("UNIT PRICE", 452, top + 15, {
    size: 8,
    bold: true,
    color: COLORS.muted,
    align: "right",
  })
  pdf.text("AMOUNT", CONTENT_RIGHT - 8, top + 15, {
    size: 8,
    bold: true,
    color: COLORS.muted,
    align: "right",
  })
  return top + 22
}

function drawLineRows(
  pdf: PdfBuilder,
  invoice: PublicInvoiceDetail,
  startIndex: number,
  top: number,
  maxTop: number,
) {
  let index = startIndex
  let y = top

  while (index < invoice.lines.length) {
    const line = invoice.lines[index]

    if (!line) break

    const descriptionLines = wrap(
      line.description || line.name,
      268,
      8,
      1,
    )
    const rowHeight = descriptionLines.length > 1 ? 32 : 26

    if (y + rowHeight > maxTop) break

    if (index % 2 === 1) {
      pdf.rect(MARGIN, y, CONTENT_RIGHT - MARGIN, rowHeight, COLORS.surface)
    }

    pdf.text(String(index + 1), MARGIN + 8, y + 12, {
      size: 8,
      color: COLORS.subtle,
    })
    pdf.text(truncate(line.name, 268, 9, true), 78, y + 12, {
      size: 9,
      bold: true,
      color: COLORS.foreground,
    })

    if (descriptionLines.length > 0) {
      descriptionLines.forEach((value, lineIndex) => {
        pdf.text(value, 78, y + 24 + lineIndex * 9, {
          size: 8,
          color: COLORS.muted,
        })
      })
    }

    pdf.text(String(line.qty), 372, y + 12, {
      size: 9,
      color: COLORS.muted,
      align: "right",
    })
    pdf.text(money(line.unitPrice), 452, y + 12, {
      size: 9,
      color: COLORS.muted,
      align: "right",
    })
    pdf.text(money(line.lineTotal), CONTENT_RIGHT - 8, y + 12, {
      size: 9,
      bold: true,
      color: COLORS.foreground,
      align: "right",
    })

    pdf.line(MARGIN, y + rowHeight, CONTENT_RIGHT, y + rowHeight)
    y += rowHeight
    index += 1
  }

  return { nextIndex: index, top: y }
}

function drawTotals(pdf: PdfBuilder, invoice: PublicInvoiceDetail, top: number) {
  const labelX = 372
  const valueX = CONTENT_RIGHT - 8
  let y = top

  const row = (label: string, value: string, bold = false, color: Rgb = COLORS.muted) => {
    pdf.text(label, labelX, y, { size: 9, color })
    pdf.text(value, valueX, y, {
      size: bold ? 11 : 9,
      bold,
      color: bold ? COLORS.foreground : COLORS.muted,
      align: "right",
    })
    y += 18
  }

  row("Subtotal", money(invoice.subtotal))

  if (invoice.discountAmount > 0) {
    row(
      invoice.discountMode === "percent"
        ? `Discount (${invoice.discountValue}%)`
        : "Discount",
      `- ${money(invoice.discountAmount)}`,
    )
  }

  pdf.line(labelX, y - 8, valueX, y - 8)
  y += 4
  row("Grand total", money(invoice.grandTotal), true)
  row("Paid", money(invoice.paidAmount))

  const balanceColor = invoice.balance > 0 ? COLORS.danger : COLORS.success
  pdf.text("Balance due", labelX, y, {
    size: 10,
    bold: true,
    color: COLORS.foreground,
  })
  pdf.text(money(invoice.balance), valueX, y, {
    size: 14,
    bold: true,
    color: balanceColor,
    align: "right",
  })

  return y + 26
}

function drawPayments(pdf: PdfBuilder, invoice: PublicInvoiceDetail, top: number) {
  if (invoice.payments.length === 0) return top

  let y = top

  pdf.text("PAYMENTS RECEIVED", MARGIN, y, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  })
  y += 12

  for (const payment of invoice.payments) {
    pdf.text(date(payment.paidAt), MARGIN, y + 10, {
      size: 9,
      color: COLORS.muted,
    })
    pdf.text(paymentMethodLabels[payment.method], 140, y + 10, {
      size: 9,
      color: COLORS.muted,
    })

    if (payment.note) {
      pdf.text(truncate(payment.note, 210, 8), 230, y + 10, {
        size: 8,
        color: COLORS.subtle,
      })
    }

    pdf.text(money(payment.amount), CONTENT_RIGHT, y + 10, {
      size: 9,
      bold: true,
      color: COLORS.success,
      align: "right",
    })

    pdf.line(MARGIN, y + 16, CONTENT_RIGHT, y + 16)
    y += 18
  }

  return y + 10
}

export function buildInvoicePdf(
  invoice: PublicInvoiceDetail,
  logo: PdfLogo | null = null,
) {
  const shop = invoice.shop
  const pdf = new PdfBuilder(`${shop.name} - Billing`)
  let brandX = MARGIN

  // ---------------------------------------------------------------- page 1
  if (logo) {
    const box = 40
    const scale = Math.min(box / logo.width, box / logo.height)
    const drawWidth = logo.width * scale
    const drawHeight = logo.height * scale

    pdf.image(
      logo,
      MARGIN,
      48 + (box - drawHeight) / 2,
      drawWidth,
      drawHeight,
    )
    brandX = MARGIN + 52
  }

  pdf.text(truncate(shop.name, 210, 22, true), brandX, 74, {
    size: 22,
    bold: true,
    color: COLORS.primary,
  })

  const shopLines = [shop.address, shop.phone].filter(Boolean)

  if (shopLines.length === 0) {
    pdf.text("Shop billing", brandX, 90, {
      size: 9,
      color: COLORS.muted,
    })
  } else {
    shopLines.slice(0, 2).forEach((value, index) => {
      pdf.text(truncate(value, 220, 9), brandX, 90 + index * 12, {
        size: 9,
        color: COLORS.muted,
      })
    })
  }

  pdf.text("INVOICE", CONTENT_RIGHT, 72, {
    size: 24,
    bold: true,
    color: COLORS.foreground,
    align: "right",
  })
  pdf.text(invoice.number, CONTENT_RIGHT, 89, {
    size: 10,
    color: COLORS.muted,
    align: "right",
  })
  pdf.text(invoice.status.replace("-", " ").toUpperCase(), CONTENT_RIGHT, 104, {
    size: 8,
    bold: true,
    color: statusColor(invoice.status),
    align: "right",
  })

  pdf.line(MARGIN, 120, CONTENT_RIGHT, 120)

  pdf.text("BILL TO", MARGIN, 146, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  })
  pdf.text(invoice.customerName, MARGIN, 164, {
    size: 12,
    bold: true,
    color: COLORS.foreground,
  })

  const customerLines = [
    invoice.phoneNumber,
    invoice.address,
    invoice.jobReference,
  ].filter(Boolean)

  customerLines.slice(0, 3).forEach((value, index) => {
    pdf.text(truncate(value, 240, 9), MARGIN, 180 + index * 13, {
      size: 9,
      color: COLORS.muted,
    })
  })

  pdf.text("ISSUED", 360, 146, { size: 8, bold: true, color: COLORS.muted })
  pdf.text(date(invoice.issuedAt), CONTENT_RIGHT, 146, {
    size: 9,
    color: COLORS.foreground,
    align: "right",
  })
  pdf.text("INVOICE NO.", 360, 164, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  })
  pdf.text(invoice.number, CONTENT_RIGHT, 164, {
    size: 9,
    color: COLORS.foreground,
    align: "right",
  })
  pdf.text("BALANCE DUE", 360, 182, {
    size: 8,
    bold: true,
    color: COLORS.muted,
  })
  pdf.text(money(invoice.balance), CONTENT_RIGHT, 182, {
    size: 11,
    bold: true,
    color: invoice.balance > 0 ? COLORS.danger : COLORS.success,
    align: "right",
  })

  let y = 220
  y = drawTableHeader(pdf, y)
  let table = drawLineRows(pdf, invoice, 0, y, 620)

  // ----------------------------------------------------- continued pages
  while (table.nextIndex < invoice.lines.length) {
    pdf.addPage()
    pdf.text(truncate(shop.name, 220, 14, true), MARGIN, 56, {
      size: 14,
      bold: true,
      color: COLORS.primary,
    })
    pdf.text(`${invoice.number} (continued)`, CONTENT_RIGHT, 56, {
      size: 10,
      color: COLORS.muted,
      align: "right",
    })
    pdf.line(MARGIN, 68, CONTENT_RIGHT, 68)

    let continuationTop = drawTableHeader(pdf, 84)
    table = drawLineRows(pdf, invoice, table.nextIndex, continuationTop, 740)
  }

  let footerTop = table.top + 26

  if (footerTop > 620) {
    pdf.addPage()
    footerTop = 100
  }

  footerTop = drawTotals(pdf, invoice, footerTop)

  if (invoice.payments.length > 0) {
    if (footerTop > 690) {
      pdf.addPage()
      footerTop = 100
    }

    footerTop = drawPayments(pdf, invoice, footerTop)
  }

  if (invoice.notes) {
    if (footerTop > 720) {
      pdf.addPage()
      footerTop = 100
    }

    pdf.text("NOTES", MARGIN, footerTop, {
      size: 8,
      bold: true,
      color: COLORS.muted,
    })
    const notes = wrap(invoice.notes, CONTENT_RIGHT - MARGIN, 9, 3)

    notes.forEach((value, index) => {
      pdf.text(value, MARGIN, footerTop + 14 + index * 12, {
        size: 9,
        color: COLORS.muted,
      })
    })
  }

  return pdf.build()
}
