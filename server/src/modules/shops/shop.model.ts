import { Schema, model, type HydratedDocument } from "mongoose"

/** A tenant shop on the PrintFix platform. */
export interface Shop {
  name: string
  /** Lower-cased lookup key used to enforce case-insensitive unique names. */
  nameKey: string
  address: string
  phone: string
  logoUrl: string | null
  logoPublicId: string | null
  /** Null for platform-managed shops; self-serve shops expire after a trial. */
  trialEndsAt: Date | null
  /** Active subscription plan type. */
  plan: 'trial' | 'monthly' | 'six-months' | 'one-year' | 'lifetime' | null
  /** When the current plan was activated. */
  planStartedAt: Date | null
  /** When the current plan expires (null means lifetime/no expiry). */
  planExpiresAt: Date | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

const shopSchema = new Schema<Shop>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    nameKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    address: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 40,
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
    trialEndsAt: {
      type: Date,
      default: null,
    },
    plan: {
      type: String,
      enum: ['trial', 'monthly', 'six-months', 'one-year', 'lifetime', null],
      default: null,
    },
    planStartedAt: {
      type: Date,
      default: null,
    },
    planExpiresAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

shopSchema.index({ isActive: 1, createdAt: -1 })

export function shopNameKey(name: string) {
  return name.trim().toLowerCase()
}

export const ShopModel = model<Shop>("Shop", shopSchema)

export type ShopDocument = HydratedDocument<Shop>
