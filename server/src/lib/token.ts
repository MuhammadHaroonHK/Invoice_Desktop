import { createHash, randomUUID, timingSafeEqual } from "node:crypto"

import jwt, { type JwtPayload } from "jsonwebtoken"

import { env } from "../config/env.js"

const ISSUER = "printfix-api"
const AUDIENCE = "printfix-web"
const ALGORITHM = "HS256"

export interface AccessTokenClaims {
  sub: string
  type: "access"
}

export interface RefreshTokenClaims {
  sub: string
  sid: string
  type: "refresh"
}

function isObjectPayload(value: string | JwtPayload): value is JwtPayload {
  return typeof value !== "string"
}

export function signAccessToken(userId: string) {
  return jwt.sign({ type: "access" }, env.jwtAccessSecret, {
    subject: userId,
    expiresIn: env.accessTokenTtlSeconds,
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithm: ALGORITHM,
  })
}

export function signRefreshToken(userId: string, sessionId: string) {
  return jwt.sign(
    { type: "refresh", sid: sessionId, jti: randomUUID() },
    env.jwtRefreshSecret,
    {
      subject: userId,
      expiresIn: env.refreshTokenTtlSeconds,
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithm: ALGORITHM,
    },
  )
}

function verifyToken(token: string, secret: string) {
  const decoded = jwt.verify(token, secret, {
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithms: [ALGORITHM],
  })

  if (!isObjectPayload(decoded)) {
    throw new Error("Invalid token payload")
  }

  return decoded
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  const payload = verifyToken(token, env.jwtAccessSecret)

  if (payload.type !== "access" || typeof payload.sub !== "string") {
    throw new Error("Invalid access token")
  }

  return { sub: payload.sub, type: "access" }
}

export function verifyRefreshToken(token: string): RefreshTokenClaims {
  const payload = verifyToken(token, env.jwtRefreshSecret)

  if (
    payload.type !== "refresh" ||
    typeof payload.sub !== "string" ||
    typeof payload.sid !== "string"
  ) {
    throw new Error("Invalid refresh token")
  }

  return { sub: payload.sub, sid: payload.sid, type: "refresh" }
}

/** Refresh tokens are stored hashed; a database leak cannot be replayed. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export function tokensMatch(hashA: string, hashB: string) {
  const a = Buffer.from(hashA)
  const b = Buffer.from(hashB)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function refreshExpiryDate() {
  return new Date(Date.now() + env.refreshTokenTtlSeconds * 1000)
}
