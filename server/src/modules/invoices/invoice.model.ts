import { Schema, Types, model, type HydratedDocument } from "mongoose"

import {
  SERVICE_CATEGORIES,
  SERVICE_TYPES,
  type ServiceCategory,
  type ServiceType,
} from "../services/service.model.js"

export const INVOICE_STATUSES = [
  "paid",
  "partially-paid",
  "unpaid",
  "cancelled",
] as const

export const DISCOUNT_MODES = ["amount", "percent"] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]
export type DiscountMode = (typeof DISCOUNT_MODES)[number]

export interface InvoiceLineSnapshot {
  serviceId: Types.ObjectId | null
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  qty: number
  /** Whole rupees at the moment the invoice was issued. */
  unitPrice: number
  lineTotal: number
}

export interface Invoice {
  shop: Types.ObjectId
  number: string
  sequence: number
  customerName: string
  phoneNumber: string
  address: string
  jobReference: string
  issuedAt: Date
  status: InvoiceStatus
  lines: InvoiceLineSnapshot[]
  subtotal: number
  discountMode: DiscountMode
  discountValue: number
  discountAmount: number
  grandTotal: number
  paidAmount: number
  balance: number
  notes: string
  createdBy: Types.ObjectId
  cancelledAt: Date | null
  cancelledBy: Types.ObjectId | null
  createdAt: Date
  updatedAt: Date
}

const invoiceLineSchema = new Schema<InvoiceLineSnapshot>(
  {
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      default: null,
    },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: "", maxlength: 300 },
    category: { type: String, enum: SERVICE_CATEGORIES, required: true },
    type: { type: String, enum: SERVICE_TYPES, required: true },
    qty: { type: Number, required: true, min: 1, max: 999 },
    unitPrice: { type: Number, required: true, min: 0, max: 10_000_000 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const invoiceSchema = new Schema<Invoice>(
  {
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    number: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 32,
    },
    sequence: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    address: { type: String, trim: true, default: "", maxlength: 200 },
    jobReference: { type: String, trim: true, default: "", maxlength: 160 },
    issuedAt: { type: Date, required: true },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      required: true,
      default: "unpaid",
    },
    lines: {
      type: [invoiceLineSchema],
      required: true,
      validate: {
        validator: (lines: InvoiceLineSnapshot[]) => lines.length > 0,
        message: "An invoice needs at least one line.",
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    discountMode: {
      type: String,
      enum: DISCOUNT_MODES,
      required: true,
      default: "amount",
    },
    discountValue: { type: Number, required: true, min: 0, default: 0 },
    discountAmount: { type: Number, required: true, min: 0, default: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, required: true, min: 0, default: 0 },
    balance: { type: Number, required: true, min: 0, default: 0 },
    notes: { type: String, trim: true, default: "", maxlength: 500 },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    cancelledAt: { type: Date, default: null },
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

invoiceSchema.index({ shop: 1, issuedAt: -1 })
invoiceSchema.index({ shop: 1, status: 1, issuedAt: -1 })
invoiceSchema.index({ shop: 1, customerName: 1 })
invoiceSchema.index({ shop: 1, phoneNumber: 1 })

export const InvoiceModel = model<Invoice>("Invoice", invoiceSchema)

export type InvoiceDocument = HydratedDocument<Invoice>
