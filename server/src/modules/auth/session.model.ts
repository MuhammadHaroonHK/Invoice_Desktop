import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

interface AuthSession {
  user: Types.ObjectId
  tokenHash: string
  userAgent: string | null
  ip: string | null
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}

const sessionSchema = new Schema<AuthSession>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 512,
    },
    ip: {
      type: String,
      default: null,
      maxlength: 64,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

// Mongo TTL index: expired sessions are removed automatically.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
sessionSchema.index({ user: 1, expiresAt: 1 })

export const SessionModel = model<AuthSession>("AuthSession", sessionSchema)

export type SessionDocument = HydratedDocument<AuthSession>
