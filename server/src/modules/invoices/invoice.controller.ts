import type { RequestHandler } from "express"

import { ApiError } from "../../lib/api-error.js"
import { buildInvoicePdf, loadPdfLogo } from "../../lib/invoice-pdf.js"

import {
  createInvoiceSchema,
  listInvoicesQuerySchema,
} from "./invoice.schemas.js"
import {
  cancelInvoice,
  createInvoice,
  getInvoice,
  listInvoices,
  previewInvoiceNumber,
} from "./invoice.service.js"

function currentUserId(req: { user?: { id: string } }) {
  if (!req.user) {
    throw ApiError.unauthorized("Authentication required.")
  }

  return req.user.id
}

function paramId(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) return value

  throw ApiError.badRequest("Invoice id is required.")
}

function currentShopId(req: { user?: { shopId: string | null } }) {
  if (!req.user?.shopId) {
    throw ApiError.forbidden("This area is only available to shop accounts.")
  }

  return req.user.shopId
}

export const listInvoicesHandler: RequestHandler = async (req, res) => {
  const query = listInvoicesQuerySchema.parse(req.query)

  res.json(await listInvoices(query, currentShopId(req)))
}

export const getInvoiceHandler: RequestHandler = async (req, res) => {
  res.json({
    invoice: await getInvoice(paramId(req.params.id), currentShopId(req)),
  })
}

export const nextInvoiceNumberHandler: RequestHandler = async (_req, res) => {
  res.json({ number: await previewInvoiceNumber() })
}

export const createInvoiceHandler: RequestHandler = async (req, res) => {
  const input = createInvoiceSchema.parse(req.body)
  const invoice = await createInvoice(
    input,
    currentUserId(req),
    currentShopId(req),
  )

  res.status(201).json({ invoice })
}

export const cancelInvoiceHandler: RequestHandler = async (req, res) => {
  res.json({
    invoice: await cancelInvoice(
      paramId(req.params.id),
      currentUserId(req),
      currentShopId(req),
    ),
  })
}

export const invoicePdfHandler: RequestHandler = async (req, res) => {
  const invoice = await getInvoice(
    paramId(req.params.id),
    currentShopId(req),
  )
  const logo = await loadPdfLogo(invoice.shop.logoUrl)
  const pdf = buildInvoicePdf(invoice, logo)

  res.setHeader("Content-Type", "application/pdf")
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${invoice.number}.pdf"`,
  )
  res.setHeader("Content-Length", String(pdf.length))
  res.end(Buffer.from(pdf, "latin1"))
}
