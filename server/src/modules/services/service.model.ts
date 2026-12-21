import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

/** Catalog categories shown as chips in the Services & Items table. */
export const SERVICE_CATEGORIES = [
  "Service",
  "Toner Refilling",
  "Service Charges",
  "New Item",
] as const

/** Billing type: labour, refill, flat charge or a physical item sale. */
export const SERVICE_TYPES = ["Service", "Refill", "Charge", "Sale"] as const

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number]
export type ServiceType = (typeof SERVICE_TYPES)[number]

export interface ServiceItem {
  shop: Types.ObjectId
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  /** Whole rupees, matching the billing UI. */
  unitPrice: number
  isActive: boolean
  /** Manual catalog order (Figma's first page is not alphabetical). */
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

const serviceSchema = new Schema<ServiceItem>(
  {
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: true,
    },
    type: {
      type: String,
      enum: SERVICE_TYPES,
      required: true,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      max: 10_000_000,
      validate: Number.isInteger,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

serviceSchema.index(
  { shop: 1, name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
)
serviceSchema.index({ shop: 1, category: 1, isActive: 1, sortOrder: 1 })

export const ServiceModel = model<ServiceItem>("Service", serviceSchema)

export type ServiceDocument = HydratedDocument<ServiceItem>
