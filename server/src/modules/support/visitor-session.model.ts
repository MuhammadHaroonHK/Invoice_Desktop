import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

/**
 * A long-lived browser session for an unidentified (visitor) chat user.
 * Only a hash of the random cookie value is stored, so a database leak cannot
 * be replayed as a valid chat session.
 */
export interface SupportVisitorSession {
  visitor: Types.ObjectId
  tokenHash: string
  expiresAt: Date
  lastUsedAt: Date | null
  userAgent: string
  createdAt: Date
  updatedAt: Date
}

const visitorSessionSchema = new Schema<SupportVisitorSession>(
  {
    visitor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 64,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    userAgent: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

visitorSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const SupportVisitorSessionModel = model<SupportVisitorSession>(
  "SupportVisitorSession",
  visitorSessionSchema,
)

export type SupportVisitorSessionDocument =
  HydratedDocument<SupportVisitorSession>
