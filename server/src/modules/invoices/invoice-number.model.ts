import { Schema, model } from "mongoose"

/**
 * A single document sequence for invoice numbers. `findOneAndUpdate` with
 * `$inc` is atomic, so concurrent issues can never reuse a number.
 */
export interface Counter {
  _id: string
  seq: number
}

const counterSchema = new Schema<Counter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0, min: 0 },
  },
  { versionKey: false },
)

export const CounterModel = model<Counter>("Counter", counterSchema)

export const INVOICE_COUNTER_ID = "invoice"

export function formatInvoiceNumber(year: number, sequence: number) {
  return `INV-${year}-${String(sequence).padStart(4, "0")}`
}

export async function nextInvoiceSequence() {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: INVOICE_COUNTER_ID },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean<Counter | null>()

  if (!counter) {
    throw new Error("Could not allocate the next invoice number.")
  }

  return counter.seq
}

export async function peekNextInvoiceNumber(issuedAt = new Date()) {
  const counter = await CounterModel.findById(INVOICE_COUNTER_ID)
    .select("seq")
    .lean<Pick<Counter, "seq"> | null>()

  return formatInvoiceNumber(issuedAt.getFullYear(), (counter?.seq ?? 0) + 1)
}
