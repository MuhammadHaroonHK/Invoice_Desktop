import { Schema, Types, model, type HydratedDocument } from "mongoose"

/** Values match the client's payment-method select. */
export const PAYMENT_METHODS = [
  "cash",
  "card",
  "bank-transfer",
  "easypaisa",
  "jazzcash",
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export interface Payment {
  shop: Types.ObjectId
  invoice: Types.ObjectId
  amount: number
  method: PaymentMethod
  paidAt: Date
  note: string
  recordedBy: Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const paymentSchema = new Schema<Payment>(
  {
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    invoice: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      max: 10_000_000,
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paidAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    note: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    recordedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

paymentSchema.index({ shop: 1, invoice: 1, paidAt: 1 })
paymentSchema.index({ shop: 1, paidAt: -1 })

export const PaymentModel = model<Payment>("Payment", paymentSchema)

export type PaymentDocument = HydratedDocument<Payment>
