import { existsSync } from "node:fs"
import path from "node:path"

import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express"
import { ZodError } from "zod"

import { ApiError } from "./errors"
import { buildInvoicePdf, loadPdfLogo } from "./pdf"
import {
  createInvoiceSchema,
  createPaymentSchema,
  createServiceSchema,
  dashboardQuerySchema,
  listInvoicesQuerySchema,
  listServicesQuerySchema,
  reportSummaryQuerySchema,
  shopSetupSchema,
  updateServiceSchema,
  updateShopSchema,
  uploadImageSchema,
} from "./schemas"
import type { DesktopStore } from "./store"

function parseId(value: string | string[] | undefined) {
  if (typeof value === "string" && value.trim().length > 0) return value
  throw ApiError.badRequest("A valid id is required.")
}

function handle(
  fn: (req: Request, res: Response) => Promise<void> | void,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res)).catch(next)
  }
}

export function createApiApp(
  store: DesktopStore,
  options: { rendererDir: string },
) {
  const app = express()

  app.disable("x-powered-by")

  // The renderer only talks to this local server. Lock down remote content so
  // a stray link or asset can never pull code from the internet.
  app.use((_req, res, next) => {
    res.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    )
    next()
  })

  app.use(express.json({ limit: "8mb" }))

  const api = express.Router()

  // ------------------------------------------------------------ desktop flow
  api.get("/desktop/session", (_req, res) => {
    res.json(store.getDesktopSession())
  })

  api.post("/desktop/start-trial", (_req, res) => {
    res.json(store.startTrial())
  })

  api.post(
    "/desktop/shop",
    handle((req, res) => {
      const input = shopSetupSchema.parse(req.body)
      res.status(201).json({ shop: store.createShop(input) })
    }),
  )

  // ------------------------------------------------------------ local session
  api.get(
    "/auth/me",
    handle((_req, res) => {
      const user = store.getAuthUser()

      if (!user) {
        throw ApiError.unauthorized("Authentication required.")
      }

      res.json({ user })
    }),
  )

  api.post("/auth/logout", (_req, res) => {
    res.status(204).end()
  })

  // ------------------------------------------------------------ branding
  api.get(
    "/platform",
    handle((_req, res) => {
      res.json({ platform: store.getPlatformBranding() })
    }),
  )

  api.get(
    "/shop/branding",
    handle((_req, res) => {
      store.assertActiveTrial()
      const shop = store.getShop()

      if (!shop) throw ApiError.notFound("Shop not found.")

      res.json({ shop })
    }),
  )

  api.get(
    "/shop/settings",
    handle((_req, res) => {
      store.assertActiveTrial()
      const shop = store.getShop()

      if (!shop) throw ApiError.notFound("Shop not found.")

      res.json({ shop })
    }),
  )

  api.patch(
    "/shop/settings",
    handle((req, res) => {
      const input = updateShopSchema.parse(req.body)
      res.json({ shop: store.updateShop(input) })
    }),
  )

  // ------------------------------------------------------------ uploads
  api.post(
    "/uploads/image",
    handle((req, res) => {
      store.assertActiveTrial()
      const input = uploadImageSchema.parse(req.body)
      res.json({
        image: {
          url: input.dataUrl,
          publicId: `local-${Date.now()}`,
          width: 512,
          height: 512,
        },
      })
    }),
  )

  // ------------------------------------------------------------ services
  api.get(
    "/services",
    handle((req, res) => {
      const query = listServicesQuerySchema.parse(req.query)
      res.json(store.listServices(query))
    }),
  )

  api.post(
    "/services",
    handle((req, res) => {
      const input = createServiceSchema.parse(req.body)
      res.status(201).json({ service: store.createService(input) })
    }),
  )

  api.patch(
    "/services/:id",
    handle((req, res) => {
      const input = updateServiceSchema.parse(req.body)
      res.json({
        service: store.updateService(parseId(req.params.id), input),
      })
    }),
  )

  api.delete(
    "/services/:id",
    handle((req, res) => {
      res.json({ service: store.deleteService(parseId(req.params.id)) })
    }),
  )

  // ------------------------------------------------------------ invoices
  api.get(
    "/invoices/next-number",
    handle((_req, res) => {
      res.json({ number: store.previewInvoiceNumber() })
    }),
  )

  api.get(
    "/invoices",
    handle((req, res) => {
      const query = listInvoicesQuerySchema.parse(req.query)
      res.json(store.listInvoices(query))
    }),
  )

  api.post(
    "/invoices",
    handle((req, res) => {
      const input = createInvoiceSchema.parse(req.body)
      res.status(201).json({ invoice: store.createInvoice(input) })
    }),
  )

  api.get(
    "/invoices/:id/pdf",
    handle(async (req, res) => {
      const invoice = store.getInvoiceDetail(parseId(req.params.id))
      const logo = await loadPdfLogo(invoice.shop.logoUrl)
      const pdf = buildInvoicePdf(invoice, logo)

      res.setHeader("Content-Type", "application/pdf")
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${invoice.number}.pdf"`,
      )
      res.setHeader("Content-Length", String(pdf.length))
      res.end(Buffer.from(pdf, "latin1"))
    }),
  )

  api.post(
    "/invoices/:id/cancel",
    handle((req, res) => {
      res.json({
        invoice: store.cancelInvoice(parseId(req.params.id)),
      })
    }),
  )

  api.get(
    "/invoices/:id",
    handle((req, res) => {
      res.json({
        invoice: store.getInvoiceDetail(parseId(req.params.id)),
      })
    }),
  )

  // ------------------------------------------------------------ payments
  api.post(
    "/payments",
    handle((req, res) => {
      const input = createPaymentSchema.parse(req.body)
      res.status(201).json(store.recordPayment(input))
    }),
  )

  // ------------------------------------------------------------ reports
  api.get(
    "/reports/dashboard",
    handle((req, res) => {
      const query = dashboardQuerySchema.parse(req.query)
      res.json(store.getDashboardReport(query))
    }),
  )

  api.get(
    "/reports/summary",
    handle((req, res) => {
      const query = reportSummaryQuerySchema.parse(req.query)
      res.json(store.getReportSummary(query))
    }),
  )

  api.get("/health", (_req, res) => {
    res.json({ status: "ok", mode: "offline" })
  })

  api.use((_req, _res, next) => {
    next(ApiError.notFound("API endpoint not found."))
  })

  app.use("/api", api)

  // ---------------------------------------------------------------- renderer
  const indexFile = path.join(options.rendererDir, "index.html")

  if (!existsSync(indexFile)) {
    throw new Error(
      `Client build was not found at ${options.rendererDir}. Run the client build first.`,
    )
  }

  app.use(express.static(options.rendererDir, { index: false }))

  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      next(ApiError.notFound("Page not found."))
      return
    }

    if (path.extname(req.path)) {
      next(ApiError.notFound("File not found."))
      return
    }

    res.sendFile(indexFile)
  })

  app.use(
    (
      error: unknown,
      _req: Request,
      res: Response,
      _next: NextFunction,
    ) => {
      if (error instanceof ZodError) {
        const firstIssue = error.issues[0]

        res.status(422).json({
          message: firstIssue?.message ?? "Please check the submitted details.",
          code: "VALIDATION_ERROR",
          errors: error.issues,
        })
        return
      }

      if (error instanceof ApiError) {
        res.status(error.status).json({
          message: error.message,
          ...(error.code ? { code: error.code } : {}),
        })
        return
      }

      const maybeHttpError = error as { status?: number; message?: string }

      if (maybeHttpError?.status === 400 && maybeHttpError.message) {
        res.status(400).json({
          message: "The request body could not be read.",
          code: "BAD_REQUEST",
        })
        return
      }

      console.error("[api] request failed", error)
      res.status(500).json({
        message: "Something went wrong. Please try again.",
        code: "INTERNAL_ERROR",
      })
    },
  )

  return app
}
