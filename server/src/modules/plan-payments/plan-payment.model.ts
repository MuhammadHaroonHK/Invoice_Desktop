import { Schema, model, type HydratedDocument, Types } from "mongoose"

export type PlanPaymentKey = "monthly" | "sixMonths" | "oneYear" | "oneTime"
export type PlanPaymentStatus = "pending" | "processing" | "approved" | "rejected"
export type PaidPlanType = "monthly" | "six-months" | "one-year" | "lifetime"

export interface PlanPayment {
  shopId: Types.ObjectId
  shopName: string
  submittedBy: Types.ObjectId
  submitterName: string
  submitterEmail: string
  planKey: PlanPaymentKey
  planName: string
  planType: PaidPlanType
  amount: number
  currency: string
  bankName: string
  accountHolderName: string
  accountNumber: string
  iban: string
  transactionReference: string
  screenshotDataUrl: string
  screenshotMimeType: string
  status: PlanPaymentStatus
  reviewedBy: Types.ObjectId | null
  reviewedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const planPaymentSchema = new Schema<PlanPayment>(
  {
    shopId: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    shopName: { type: String, required: true, trim: true, maxlength: 120 },
    submittedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    submitterName: { type: String, required: true, trim: true, maxlength: 120 },
    submitterEmail: { type: String, required: true, trim: true, maxlength: 254 },
    planKey: {
      type: String,
      enum: ["monthly", "sixMonths", "oneYear", "oneTime"],
      required: true,
    },
    planName: { type: String, required: true, trim: true, maxlength: 40 },
    planType: {
      type: String,
      enum: ["monthly", "six-months", "one-year", "lifetime"],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, trim: true, maxlength: 8 },
    bankName: { type: String, required: true, trim: true, maxlength: 120 },
    accountHolderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    accountNumber: { type: String, trim: true, maxlength: 64, default: "" },
    iban: { type: String, trim: true, uppercase: true, maxlength: 34, default: "" },
    transactionReference: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    screenshotDataUrl: { type: String, required: true },
    screenshotMimeType: {
      type: String,
      enum: ["image/png", "image/jpeg", "image/webp"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "approved", "rejected"],
      default: "pending",
      required: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
)

planPaymentSchema.index({ status: 1, createdAt: -1 })
planPaymentSchema.index({ shopId: 1, createdAt: -1 })

export const PlanPaymentModel = model<PlanPayment>(
  "PlanPayment",
  planPaymentSchema,
)

export type PlanPaymentDocument = HydratedDocument<PlanPayment>
