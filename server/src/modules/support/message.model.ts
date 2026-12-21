import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

import type { SupportSenderType } from "./conversation.model.js"

export interface SupportMessage {
  conversation: Types.ObjectId
  senderType: SupportSenderType
  senderUser: Types.ObjectId | null
  senderName: string
  body: string
  visibility: "public" | "internal"
  readByAdminAt: Date | null
  readByVisitorAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const messageSchema = new Schema<SupportMessage>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "SupportConversation",
      required: true,
      index: true,
    },
    senderType: {
      type: String,
      enum: ["guest", "user", "admin", "system"],
      required: true,
    },
    senderUser: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    senderName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    visibility: {
      type: String,
      enum: ["public", "internal"],
      default: "public",
      required: true,
    },
    readByAdminAt: {
      type: Date,
      default: null,
    },
    readByVisitorAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

messageSchema.index({ conversation: 1, createdAt: 1 })

export const SupportMessageModel = model<SupportMessage>(
  "SupportMessage",
  messageSchema,
)

export type SupportMessageDocument = HydratedDocument<SupportMessage>
