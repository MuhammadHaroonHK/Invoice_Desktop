import { Schema, model, type HydratedDocument } from "mongoose"

/** One plan card shown on the public landing page and edited in platform settings. */
export interface PlatformPlanPricing {
  name: string
  price: number
  period: string
  description: string
}

/** Platform-configured trial and plan pricing for the landing page and checkout. */
export interface PlatformPricing {
  currency: string
  trialDays: number
  monthly: PlatformPlanPricing
  sixMonths: PlatformPlanPricing
  oneYear: PlatformPlanPricing
  oneTime: PlatformPlanPricing
}

export interface PlatformPaymentAccount {
  bankName: string
  accountHolderName: string
  accountNumber: string
  iban: string
  branchName: string
  branchCode: string
}

function createDefaultPlatformPaymentAccount(): PlatformPaymentAccount {
  return {
    bankName: "",
    accountHolderName: "",
    accountNumber: "",
    iban: "",
    branchName: "",
    branchCode: "",
  }
}

export function createDefaultPlatformPricing(): PlatformPricing {
  return {
    currency: "Rs",
    trialDays: 7,
    monthly: {
      name: "Monthly",
      price: 2500,
      period: "per month",
      description: "Flexible billing for a single repair shop.",
    },
    sixMonths: {
      name: "6 Months",
      price: 12000,
      period: "every 6 months",
      description: "Save more with a six-month plan.",
    },
    oneYear: {
      name: "1 Year",
      price: 20000,
      period: "per year",
      description: "Save more with a full-year plan.",
    },
    oneTime: {
      name: "One-time",
      price: 45000,
      period: "one-time",
      description: "Pay once and use PrintFix for life.",
    },
  }
}

const planPricingSchema = new Schema<PlatformPlanPricing>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
      default: "Plan",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 10_000_000,
      default: 0,
    },
    period: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
  },
  { _id: false },
)

const platformPricingSchema = new Schema<PlatformPricing>(
  {
    currency: {
      type: String,
      trim: true,
      maxlength: 8,
      default: "Rs",
    },
    trialDays: {
      type: Number,
      min: 0,
      max: 365,
      default: 7,
    },
    monthly: {
      type: planPricingSchema,
      default: () => createDefaultPlatformPricing().monthly,
    },
    sixMonths: {
      type: planPricingSchema,
      default: () => createDefaultPlatformPricing().sixMonths,
    },
    oneYear: {
      type: planPricingSchema,
      default: () => createDefaultPlatformPricing().oneYear,
    },
    oneTime: {
      type: planPricingSchema,
      default: () => createDefaultPlatformPricing().oneTime,
    },
  },
  { _id: false },
)

const platformPaymentAccountSchema = new Schema<PlatformPaymentAccount>(
  {
    bankName: { type: String, trim: true, maxlength: 120, default: "" },
    accountHolderName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    accountNumber: { type: String, trim: true, maxlength: 64, default: "" },
    iban: { type: String, trim: true, uppercase: true, maxlength: 34, default: "" },
    branchName: { type: String, trim: true, maxlength: 120, default: "" },
    branchCode: { type: String, trim: true, maxlength: 32, default: "" },
  },
  { _id: false },
)

/** Singleton platform branding, landing-page content and support details. */
export interface PlatformSettings {
  key: string
  name: string
  logoUrl: string | null
  logoPublicId: string | null
  supportEmail: string
  supportPhone: string
  whatsappNumber: string
  address: string
  pricing: PlatformPricing
  paymentAccount: PlatformPaymentAccount
  createdAt: Date
  updatedAt: Date
}

const platformSettingsSchema = new Schema<PlatformSettings>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "platform",
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    logoUrl: {
      type: String,
      trim: true,
      default: null,
      maxlength: 2048,
    },
    logoPublicId: {
      type: String,
      trim: true,
      default: null,
      maxlength: 255,
    },
    supportEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      maxlength: 254,
    },
    supportPhone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 11,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: "",
      maxlength: 11,
    },
    address: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },
    pricing: {
      type: platformPricingSchema,
      default: createDefaultPlatformPricing,
    },
    paymentAccount: {
      type: platformPaymentAccountSchema,
      default: createDefaultPlatformPaymentAccount,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export const PlatformSettingsModel = model<PlatformSettings>(
  "PlatformSettings",
  platformSettingsSchema,
)

export type PlatformSettingsDocument = HydratedDocument<PlatformSettings>
