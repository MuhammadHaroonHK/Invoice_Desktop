import { z } from "zod"

const dateInput = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date.")

export const dashboardQuerySchema = z
  .object({
    date: dateInput.optional(),
    q: z.string().trim().max(120).optional(),
  })
  .strict()

export const reportSummaryQuerySchema = z
  .object({
    from: dateInput.optional(),
    to: dateInput.optional(),
  })
  .strict()
  .refine(
    (value) => !value.from || !value.to || value.from <= value.to,
    { message: "The start date must be on or before the end date.", path: ["from"] },
  )

export type DashboardQuery = z.infer<typeof dashboardQuerySchema>
export type ReportSummaryQuery = z.infer<typeof reportSummaryQuerySchema>
