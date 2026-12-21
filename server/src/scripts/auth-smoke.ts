import assert from "node:assert/strict"
import { once } from "node:events"

/**
 * End-to-end auth smoke test against the local MongoDB:
 * login → cookie session → me → refresh rotation → logout.
 *
 * It uses a separate `printfix_smoke` database so the development data is
 * never touched. Override the database with SMOKE_MONGODB_URI if needed.
 *
 * Run with: npm run smoke:auth
 */
async function main() {
  // Must be set before the modules that validate env are imported.
  process.env.NODE_ENV = "test"
  process.env.MONGODB_URI =
    process.env.SMOKE_MONGODB_URI ??
    "mongodb://127.0.0.1:27017/printfix_smoke"
  process.env.JWT_ACCESS_SECRET =
    "smoke-test-access-secret-0123456789abcdef0123456789"
  process.env.JWT_REFRESH_SECRET =
    "smoke-test-refresh-secret-0123456789abcdef0123456789"
  process.env.COOKIE_SECURE = "false"
  process.env.COOKIE_SAME_SITE = "lax"
  process.env.CORS_ORIGINS = "http://localhost:5173"

  const { connectDatabase, disconnectDatabase } = await import(
    "../db/mongoose.js"
  )
  const { createApp } = await import("../app.js")
  const { hashPassword } = await import("../lib/password.js")
  const { UserModel } = await import("../modules/auth/user.model.js")

  await connectDatabase(process.env.MONGODB_URI)
  await UserModel.deleteMany({})
  await UserModel.create({
    username: "admin",
    email: "admin@printfix.local",
    name: "Ali Shah",
    passwordHash: await hashPassword("Admin@12345"),
    role: "admin",
    isActive: true,
  })

  const app = createApp()
  const server = app.listen(0, "127.0.0.1")
  await once(server, "listening")

  const address = server.address()

  if (!address || typeof address === "string") {
    throw new Error("Test server did not bind to a TCP port")
  }

  const baseUrl = `http://127.0.0.1:${address.port}/api`
  const jar = new Map<string, string>()

  function storeCookies(response: Response) {
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0]
      if (!pair) continue

      const separator = pair.indexOf("=")
      if (separator < 0) continue

      const name = pair.slice(0, separator)
      const value = pair.slice(separator + 1)

      if (!value) jar.delete(name)
      else jar.set(name, value)
    }
  }

  async function call(
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ) {
    const headers: Record<string, string> = {}

    if (body) headers["Content-Type"] = "application/json"

    const cookie = Array.from(jar.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join("; ")

    if (cookie) headers.Cookie = cookie

    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })

    storeCookies(response)

    const text = await response.text()

    return {
      status: response.status,
      data: text ? (JSON.parse(text) as unknown) : null,
    }
  }

  try {
    const wrongPassword = await call("POST", "/auth/login", {
      identifier: "admin",
      password: "not-the-password",
    })

    assert.equal(wrongPassword.status, 401)
    assert.equal(
      (wrongPassword.data as { code?: string }).code,
      "INVALID_CREDENTIALS",
    )

    const signedIn = await call("POST", "/auth/login", {
      identifier: "admin",
      password: "Admin@12345",
    })

    assert.equal(signedIn.status, 200)
    assert.equal(
      (signedIn.data as { user: { username: string } }).user.username,
      "admin",
    )
    assert.ok(jar.has("pf_access"), "access cookie was set")
    assert.ok(jar.has("pf_refresh"), "refresh cookie was set")

    const me = await call("GET", "/auth/me")
    assert.equal(me.status, 200)

    const refreshed = await call("POST", "/auth/refresh")
    assert.equal(refreshed.status, 200)

    const meAfterRefresh = await call("GET", "/auth/me")
    assert.equal(meAfterRefresh.status, 200)

    const signedOut = await call("POST", "/auth/logout")
    assert.equal(signedOut.status, 204)
    assert.equal(jar.size, 0, "cookies were cleared")

    const meAfterLogout = await call("GET", "/auth/me")
    assert.equal(meAfterLogout.status, 401)

    // Refresh rotation and replay detection: a token may only be used once.
    const secondLogin = await call("POST", "/auth/login", {
      identifier: "admin",
      password: "Admin@12345",
    })

    assert.equal(secondLogin.status, 200)

    const firstRefreshToken = jar.get("pf_refresh")
    assert.ok(firstRefreshToken, "refresh cookie was set")

    const rotated = await call("POST", "/auth/refresh")
    assert.equal(rotated.status, 200)

    const rotatedRefreshToken = jar.get("pf_refresh")
    assert.ok(rotatedRefreshToken, "refresh cookie was rotated")
    assert.notEqual(
      rotatedRefreshToken,
      firstRefreshToken,
      "refresh token changed on rotation",
    )

    // Replay the consumed token: the session must be revoked.
    jar.set("pf_refresh", firstRefreshToken)

    const replay = await call("POST", "/auth/refresh")
    assert.equal(replay.status, 401)
    assert.equal(
      (replay.data as { code?: string }).code,
      "SESSION_EXPIRED",
    )
    assert.equal(jar.has("pf_refresh"), false, "replay cleared the cookie")

    const meAfterReplay = await call("GET", "/auth/me")
    assert.equal(meAfterReplay.status, 401)

    console.log(
      "✅ auth smoke test passed (login, session, refresh rotation, replay rejection, logout)",
    )
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
    await disconnectDatabase()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
