import {
  Schema,
  model,
  type HydratedDocument,
  type Types,
} from "mongoose"

import type { UserRole } from "./auth.types.js"

export interface User {
  username: string
  email: string
  name: string
  /** Optional contact number, mainly used by visitor chat accounts. */
  phone: string
  passwordHash: string
  role: UserRole
  /** Null for platform administrators and visitors, set for shop accounts. */
  shop: Types.ObjectId | null
  isActive: boolean
  lastLoginAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<User>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      // Shop names may be up to 120 characters; the owner display name mirrors it.
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: 40,
    },
    passwordHash: {
      type: String,
      // Visitors identify by email and never sign in, so they have no password.
      required: function (this: User) {
        return this.role !== "visitor"
      },
      // Never returned unless a query explicitly asks with .select("+passwordHash")
      select: false,
    },
    role: {
      type: String,
      enum: ["admin", "staff", "visitor"],
      default: "staff",
      required: true,
    },
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      default: null,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export const UserModel = model<User>("User", userSchema)

export type UserDocument = HydratedDocument<User>
