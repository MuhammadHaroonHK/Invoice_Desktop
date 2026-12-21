import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

export type SupportConversationKind = "guest" | "account"
export type SupportConversationStatus = "open" | "closed"
export type SupportTopic =
  | "trial"
  | "pricing"
  | "demo"
  | "technical"
  | "other"
export type SupportSenderType = "guest" | "user" | "admin" | "system"

export interface SupportConversation {
  kind: SupportConversationKind
  status: SupportConversationStatus
  topic: SupportTopic

  visitorName: string
  visitorEmail: string
  visitorPhone: string
  sourcePage: string
  referrer: string
  ipHash: string
  userAgent: string
  lastSeenAt: Date

  user: Types.ObjectId | null
  shop: Types.ObjectId | null
  /** Snapshot shown in the inbox without a join. */
  shopName: string

  lastMessageAt: Date
  lastMessageBy: SupportSenderType
  lastMessagePreview: string

  unreadForAdmin: number
  unreadForVisitor: number
  adminLastReadAt: Date | null
  visitorLastReadAt: Date | null

  closedAt: Date | null
  closedBy: Types.ObjectId | null

  createdAt: Date
  updatedAt: Date
}

const conversationSchema = new Schema<SupportConversation>(
  {
    kind: {
      type: String,
      enum: ["guest", "account"],
      required: true,
      default: "guest",
      index: true,
    },
    status: {
      type: String,
      enum: ["open", "closed"],
      required: true,
      default: "open",
      index: true,
    },
    topic: {
      type: String,
      enum: ["trial", "pricing", "demo", "technical", "other"],
      required: true,
      default: "other",
    },

    visitorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    visitorEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      index: true,
    },
    visitorPhone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 40,
    },
    sourcePage: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },
    referrer: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },
    ipHash: {
      type: String,
      trim: true,
      default: "",
      maxlength: 64,
    },
    userAgent: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    lastSeenAt: {
      type: Date,
      default: () => new Date(),
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      default: null,
    },
    shopName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },

    lastMessageAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    lastMessageBy: {
      type: String,
      enum: ["guest", "user", "admin", "system"],
      required: true,
      default: "guest",
    },
    lastMessagePreview: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },

    unreadForAdmin: {
      type: Number,
      default: 0,
      min: 0,
    },
    unreadForVisitor: {
      type: Number,
      default: 0,
      min: 0,
    },
    adminLastReadAt: {
      type: Date,
      default: null,
    },
    visitorLastReadAt: {
      type: Date,
      default: null,
    },

    closedAt: {
      type: Date,
      default: null,
    },
    closedBy: {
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

conversationSchema.index({ status: 1, lastMessageAt: -1 })
conversationSchema.index({ unreadForAdmin: 1, status: 1, lastMessageAt: -1 })
conversationSchema.index({ visitorEmail: 1, createdAt: -1 })
conversationSchema.index({ user: 1, status: 1, lastMessageAt: -1 })

export const SupportConversationModel = model<SupportConversation>(
  "SupportConversation",
  conversationSchema,
)

export type SupportConversationDocument =
  HydratedDocument<SupportConversation>
