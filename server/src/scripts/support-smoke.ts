import assert from "node:assert/strict"
import { once } from "node:events"
import type { Server } from "node:http"

import { MongoMemoryServer } from "mongodb-memory-server"

async function main() {
  process.env.NODE_ENV = "test"
  process.env.JWT_ACCESS_SECRET =
    "smoke-test-access-secret-0123456789abcdef0123456789"
  process.env.JWT_REFRESH_SECRET =
    "smoke-test-refresh-secret-0123456789abcdef0123456789"
  process.env.COOKIE_SECURE = "false"
  process.env.COOKIE_SAME_SITE = "lax"
  process.env.CORS_ORIGINS = "http://localhost:5173"
  process.env.APP_PUBLIC_URL = "http://localhost:5173"

  const mongod = await MongoMemoryServer.create({
    binary: { version: "8.2.6" },
  })
  process.env.MONGODB_URI = mongod.getUri("printfix_support_smoke")

  let disconnectDatabase: (() => Promise<void>) | undefined
  let server: Server | null = null

  try {
    const database = await import("../db/mongoose.js")
    disconnectDatabase = database.disconnectDatabase

    const { createApp } = await import("../app.js")
    const { hashPassword } = await import("../lib/password.js")
    const { UserModel } = await import("../modules/auth/user.model.js")
    const { ShopModel, shopNameKey } = await import(
      "../modules/shops/shop.model.js"
    )
    const {
      SupportConversationModel,
    } = await import("../modules/support/conversation.model.js")
    const { SupportMessageModel } = await import(
      "../modules/support/message.model.js"
    )
    const { SupportVisitorSessionModel } = await import(
      "../modules/support/visitor-session.model.js"
    )

    await database.connectDatabase()

    const stamp = Date.now()
    const shopName = `Support smoke shop ${stamp}`
    const shop = await ShopModel.create({
      name: shopName,
      nameKey: shopNameKey(shopName),
      phone: "+923001234567",
    })

    const admin = await UserModel.create({
      username: `support-admin-${stamp}`,
      email: `support-admin-${stamp}@example.test`,
      name: "Support Admin",
      passwordHash: await hashPassword("Admin@12345"),
      role: "admin",
      shop: null,
      isActive: true,
    })

    const shopUser = await UserModel.create({
      username: `support-shop-${stamp}`,
      email: `support-shop-${stamp}@example.test`,
      name: "Shop Owner",
      passwordHash: await hashPassword("Shop@12345"),
      role: "admin",
      shop: shop._id,
      isActive: true,
    })

    const app = createApp()
    server = app.listen(0, "127.0.0.1")
    await once(server, "listening")

    const address = server.address()

    if (!address || typeof address === "string") {
      throw new Error("Test server did not bind to a TCP port")
    }

    const baseUrl = `http://127.0.0.1:${address.port}/api`

    class Jar {
      readonly cookies = new Map<string, string>()

      store(response: Response) {
        for (const cookie of response.headers.getSetCookie()) {
          const pair = cookie.split(";")[0]
          if (!pair) continue

          const separator = pair.indexOf("=")
          if (separator < 0) continue

          const name = pair.slice(0, separator)
          const value = pair.slice(separator + 1)

          if (!value) this.cookies.delete(name)
          else this.cookies.set(name, value)
        }
      }

      header() {
        return Array.from(this.cookies.entries())
          .map(([name, value]) => `${name}=${value}`)
          .join("; ")
      }
    }

    async function call(
      jar: Jar,
      method: string,
      path: string,
      body?: Record<string, unknown>,
    ) {
      const headers: Record<string, string> = {}

      if (body) headers["Content-Type"] = "application/json"

      const cookie = jar.header()
      if (cookie) headers.Cookie = cookie

      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })

      jar.store(response)

      const text = await response.text()

      return {
        status: response.status,
        data: text ? (JSON.parse(text) as unknown) : null,
      }
    }

    const guest = new Jar()
    const adminJar = new Jar()
    const shopJar = new Jar()

    const config = await call(guest, "GET", "/support/config")
    assert.equal(config.status, 200)
    assert.ok(
      (config.data as { config: { topics: unknown[] } }).config.topics.length >
        0,
    )

    const emptyCurrent = await call(
      guest,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(emptyCurrent.status, 200)
    assert.equal(
      (emptyCurrent.data as { thread: unknown }).thread,
      null,
      "a new visitor has no conversation",
    )
    assert.equal(
      (emptyCurrent.data as { visitor: unknown }).visitor,
      null,
      "a new visitor has no identity",
    )

    const guestEmail = `guest-${stamp}@example.test`
    const guestPhone = "+923009999999"

    const identity = await call(guest, "POST", "/support/identity", {
      email: guestEmail,
      phone: guestPhone,
    })
    assert.equal(identity.status, 200, JSON.stringify(identity.data))
    assert.ok(guest.cookies.has("pf_chat"), "visitor chat cookie was set")

    const identityData = identity.data as {
      visitor: { email: string; phone: string }
      thread: unknown
    }
    assert.equal(identityData.visitor.email, guestEmail)
    assert.equal(identityData.visitor.phone, guestPhone)
    assert.equal(identityData.thread, null, "identity alone creates no thread")

    const visitor = await UserModel.findOne({ email: guestEmail })
    assert.ok(visitor, "visitor was stored in the users collection")
    assert.equal(visitor.role, "visitor")
    assert.equal(visitor.phone, guestPhone)
    assert.equal(visitor.shop, null)

    const visitorLogin = await call(new Jar(), "POST", "/auth/login", {
      identifier: guestEmail,
      password: "Visitor@12345",
    })
    assert.equal(visitorLogin.status, 401, "visitors cannot sign in")

    const currentAfterIdentity = await call(
      guest,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(currentAfterIdentity.status, 200)
    assert.equal(
      (currentAfterIdentity.data as { thread: unknown }).thread,
      null,
    )
    assert.equal(
      (
        currentAfterIdentity.data as {
          visitor: { email: string } | null
        }
      ).visitor?.email,
      guestEmail,
      "the cookie resolves the visitor identity",
    )

    const guestPayload = {
      message: "I would like to know which plan fits my shop.",
      topic: "pricing",
      sourcePage: "http://localhost:5173/#pricing",
      referrer: "http://localhost:5173/",
    }

    const created = await call(
      guest,
      "POST",
      "/support/conversations",
      guestPayload,
    )
    assert.equal(created.status, 201, JSON.stringify(created.data))

    const createdThread = (
      created.data as {
        thread: {
          conversation: {
            id: string
            kind: string
            status: string
            topic: string
            unreadForAdmin: number
            visitorEmail: string
            visitorPhone: string
          }
          messages: unknown[]
        }
      }
    ).thread

    assert.equal(createdThread.conversation.kind, "guest")
    assert.equal(createdThread.conversation.status, "open")
    assert.equal(createdThread.conversation.topic, "pricing")
    assert.equal(createdThread.conversation.unreadForAdmin, 1)
    assert.equal(createdThread.messages.length, 1)
    assert.equal(createdThread.conversation.visitorEmail, guestEmail)
    assert.equal(createdThread.conversation.visitorPhone, guestPhone)

    const conversationId = createdThread.conversation.id

    const guestMessage = await call(
      guest,
      "POST",
      "/support/conversations/current/messages",
      { body: "I am still deciding between monthly and yearly." },
    )
    assert.equal(guestMessage.status, 201)
    assert.equal(
      (
        guestMessage.data as {
          thread: { messages: unknown[] }
        }
      ).thread.messages.length,
      2,
    )

    const signedIn = await call(adminJar, "POST", "/auth/login", {
      identifier: admin.username,
      password: "Admin@12345",
    })
    assert.equal(signedIn.status, 200)
    assert.ok(adminJar.cookies.has("pf_access"))

    const inbox = await call(
      adminJar,
      "GET",
      "/support/conversations?status=open&page=1&pageSize=20",
    )
    assert.equal(inbox.status, 200, JSON.stringify(inbox.data))

    const inboxData = inbox.data as {
      items: Array<{
        id: string
        visitorEmail: string
        unreadForAdmin: number
        lastMessagePreview: string
      }>
      counts: { open: number; unread: number; all: number }
    }

    assert.equal(inboxData.items.length, 1)
    assert.equal(inboxData.items[0]?.visitorEmail, guestEmail)
    assert.equal(inboxData.items[0]?.unreadForAdmin, 2)
    assert.equal(inboxData.counts.open, 1)
    assert.equal(inboxData.counts.unread, 1)

    const unreadBeforeOpen = await call(
      adminJar,
      "GET",
      "/support/unread-count",
    )
    assert.equal(unreadBeforeOpen.status, 200)
    assert.deepEqual(unreadBeforeOpen.data, { count: 1, messages: 2 })

    const adminThread = await call(
      adminJar,
      "GET",
      `/support/conversations/${conversationId}`,
    )
    assert.equal(adminThread.status, 200)
    assert.equal(
      (
        adminThread.data as {
          thread: { conversation: { unreadForAdmin: number } }
        }
      ).thread.conversation.unreadForAdmin,
      0,
      "opening a thread marks it read for the admin",
    )

    const unreadAfterOpen = await call(
      adminJar,
      "GET",
      "/support/unread-count",
    )
    assert.equal(unreadAfterOpen.status, 200)
    assert.deepEqual(unreadAfterOpen.data, { count: 0, messages: 0 })

    const reply = await call(
      adminJar,
      "POST",
      `/support/conversations/${conversationId}/messages`,
      {
        body: "The six-month plan is usually the best fit. Happy to help.",
        visibility: "public",
      },
    )
    assert.equal(reply.status, 201, JSON.stringify(reply.data))

    const replyData = reply.data as {
      thread: {
        conversation: { unreadForVisitor: number; status: string }
        messages: Array<{ senderType: string; body: string }>
      }
    }

    assert.equal(replyData.thread.conversation.unreadForVisitor, 1)
    assert.equal(
      "replyLink" in replyData,
      false,
      "admin replies no longer return an email link",
    )

    const guestPoll = await call(
      guest,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(guestPoll.status, 200)
    assert.equal(
      (
        guestPoll.data as {
          thread: { conversation: { unreadForVisitor: number } }
        }
      ).thread.conversation.unreadForVisitor,
      1,
      "polling the thread must not clear the visitor's unread badge",
    )

    const updatedPhone = "+923001111111"
    const phoneUpdate = await call(guest, "POST", "/support/identity", {
      email: guestEmail,
      phone: updatedPhone,
    })
    assert.equal(phoneUpdate.status, 200, JSON.stringify(phoneUpdate.data))
    assert.equal(
      (
        phoneUpdate.data as {
          thread: { conversation: { visitorPhone: string } } | null
        }
      ).thread?.conversation.visitorPhone,
      updatedPhone,
      "an existing visitor's phone is updated",
    )

    const persistedVisitor = await UserModel.findOne({ email: guestEmail })
    assert.equal(persistedVisitor?.phone, updatedPhone)

    const secondDevice = new Jar()
    const resume = await call(secondDevice, "POST", "/support/identity", {
      email: guestEmail,
    })
    assert.equal(resume.status, 200, JSON.stringify(resume.data))
    assert.ok(
      secondDevice.cookies.has("pf_chat"),
      "resuming sets a fresh browser cookie",
    )

    const resumedThread = (
      resume.data as {
        visitor: { email: string }
        thread: {
          conversation: { id: string }
          messages: unknown[]
        } | null
      }
    ).thread

    assert.ok(resumedThread, "returning visitor gets their conversation")
    assert.equal(resumedThread.conversation.id, conversationId)
    assert.equal(
      resumedThread.messages.length,
      3,
      "the full history is available on another device",
    )

    const otherEmail = `other-${stamp}@example.test`
    const otherDevice = new Jar()
    const otherIdentity = await call(otherDevice, "POST", "/support/identity", {
      email: otherEmail,
    })
    assert.equal(otherIdentity.status, 200, JSON.stringify(otherIdentity.data))
    assert.equal(
      (otherIdentity.data as { thread: unknown }).thread,
      null,
      "a new email starts with no history",
    )

    const otherVisitor = await UserModel.findOne({ email: otherEmail })
    assert.equal(otherVisitor?.role, "visitor")

    const otherCreated = await call(
      otherDevice,
      "POST",
      "/support/conversations",
      { message: "A different visitor question." },
    )
    assert.equal(otherCreated.status, 201, JSON.stringify(otherCreated.data))
    const otherConversationId = (
      otherCreated.data as {
        thread: { conversation: { id: string } }
      }
    ).thread.conversation.id
    assert.notEqual(otherConversationId, conversationId)

    const accountConflict = await call(
      new Jar(),
      "POST",
      "/support/identity",
      { email: admin.email },
    )
    assert.equal(accountConflict.status, 409)
    assert.equal(
      (accountConflict.data as { code?: string }).code,
      "EMAIL_IS_ACCOUNT",
      "account emails cannot be used as visitor identities",
    )

    const closed = await call(
      adminJar,
      "PATCH",
      `/support/conversations/${conversationId}`,
      { status: "closed" },
    )
    assert.equal(closed.status, 200)
    assert.equal(
      (closed.data as { conversation: { status: string } }).conversation
        .status,
      "closed",
    )

    const closedReply = await call(
      secondDevice,
      "POST",
      "/support/conversations/current/messages",
      { body: "One more question." },
    )
    assert.equal(closedReply.status, 409)
    assert.equal(
      (closedReply.data as { code?: string }).code,
      "CONVERSATION_CLOSED",
    )

    const reopened = await call(
      adminJar,
      "PATCH",
      `/support/conversations/${conversationId}`,
      { status: "open" },
    )
    assert.equal(reopened.status, 200)

    const shopLogin = await call(shopJar, "POST", "/auth/login", {
      identifier: shopUser.username,
      password: "Shop@12345",
    })
    assert.equal(shopLogin.status, 200)

    const openedForShop = await call(
      adminJar,
      "POST",
      `/support/conversations/for-shop/${shop._id.toString()}`,
    )
    assert.equal(openedForShop.status, 200, JSON.stringify(openedForShop.data))

    const openedThread = (
      openedForShop.data as {
        thread: {
          conversation: {
            id: string
            kind: string
            status: string
            shopName: string
            visitorEmail: string
          }
          messages: unknown[]
        }
      }
    ).thread

    assert.equal(openedThread.conversation.kind, "account")
    assert.equal(openedThread.conversation.status, "open")
    assert.equal(openedThread.conversation.shopName, shopName)
    assert.equal(openedThread.conversation.visitorEmail, shopUser.email)
    assert.equal(
      openedThread.messages.length,
      0,
      "messaging a shop starts an empty conversation",
    )

    const reopenedForShop = await call(
      adminJar,
      "POST",
      `/support/conversations/for-shop/${shop._id.toString()}`,
    )
    assert.equal(reopenedForShop.status, 200)
    assert.equal(
      (
        reopenedForShop.data as {
          thread: { conversation: { id: string } }
        }
      ).thread.conversation.id,
      openedThread.conversation.id,
      "messaging the same shop reuses its conversation",
    )

    const firstShopMessage = await call(
      adminJar,
      "POST",
      `/support/conversations/${openedThread.conversation.id}/messages`,
      {
        body: "Hello from the platform team.",
        visibility: "public",
      },
    )
    assert.equal(
      firstShopMessage.status,
      201,
      JSON.stringify(firstShopMessage.data),
    )

    const shopOpenedCurrent = await call(
      shopJar,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(shopOpenedCurrent.status, 200)
    assert.equal(
      (
        shopOpenedCurrent.data as {
          thread: { conversation: { unreadForVisitor: number } } | null
        }
      ).thread?.conversation.unreadForVisitor,
      1,
      "admin-initiated messages reach the shop owner's chat",
    )

    const accountCreated = await call(
      shopJar,
      "POST",
      "/support/conversations",
      {
        message: "A shop user needs help with invoices.",
      },
    )
    assert.equal(accountCreated.status, 201, JSON.stringify(accountCreated.data))

    const accountThread = (
      accountCreated.data as {
        thread: {
          conversation: {
            id: string
            kind: string
            visitorName: string
            visitorEmail: string
            shopName: string
          }
        }
      }
    ).thread

    assert.equal(accountThread.conversation.kind, "account")
    assert.equal(
      accountThread.conversation.visitorName,
      "Shop Owner",
      "account identity comes from the session, not the payload",
    )
    assert.equal(
      accountThread.conversation.visitorEmail,
      shopUser.email,
      "account email comes from the session",
    )
    assert.equal(accountThread.conversation.shopName, shopName)

    const accountConversationId = accountThread.conversation.id

    const shopCurrent = await call(
      shopJar,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(shopCurrent.status, 200, JSON.stringify(shopCurrent.data))
    assert.equal(
      (
        shopCurrent.data as {
          thread: { conversation: { id: string } } | null
        }
      ).thread?.conversation.id,
      accountConversationId,
      "the logged-in shop owner sees their own thread",
    )

    const shopInbox = await call(
      adminJar,
      "GET",
      "/support/conversations?status=open&page=1&pageSize=50",
    )
    assert.equal(shopInbox.status, 200, JSON.stringify(shopInbox.data))

    const shopInboxItem = (
      shopInbox.data as {
        items: Array<{ id: string; shopName: string; kind: string }>
      }
    ).items.find((item) => item.id === accountConversationId)

    assert.ok(shopInboxItem, "the platform inbox includes shop conversations")
    assert.equal(shopInboxItem.shopName, shopName)
    assert.equal(shopInboxItem.kind, "account")

    const shopReply = await call(
      adminJar,
      "POST",
      `/support/conversations/${accountConversationId}/messages`,
      {
        body: "Admin reply to the shop owner.",
        visibility: "public",
      },
    )
    assert.equal(shopReply.status, 201, JSON.stringify(shopReply.data))

    const shopPoll = await call(
      shopJar,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(shopPoll.status, 200, JSON.stringify(shopPoll.data))

    const shopPollThread = (
      shopPoll.data as {
        thread: {
          conversation: { unreadForVisitor: number }
          messages: Array<{ senderType: string; body: string }>
        } | null
      }
    ).thread

    assert.ok(shopPollThread)
    assert.equal(shopPollThread.conversation.unreadForVisitor, 1)
    assert.equal(
      shopPollThread.messages.at(-1)?.body,
      "Admin reply to the shop owner.",
      "shop owners receive admin replies in the same chat",
    )

    const shopReplyBack = await call(
      shopJar,
      "POST",
      "/support/conversations/current/messages",
      { body: "Thanks, that answers it." },
    )
    assert.equal(shopReplyBack.status, 201, JSON.stringify(shopReplyBack.data))

    const { createTrialShop } = await import(
      "../modules/signup/signup.service.js"
    )

    const upgradedShopName = `Upgraded visitor shop ${stamp}`
    const upgraded = await createTrialShop({
      shopName: upgradedShopName,
      shopPhone: "+923005555555",
      shopAddress: "",
      name: "Upgraded Visitor",
      username: `upgraded-${stamp}`,
      email: otherEmail,
      password: "Upgraded@12345",
    })

    assert.equal(
      upgraded.user.id,
      otherVisitor._id.toString(),
      "signup upgrades the existing visitor document",
    )

    const upgradedUser = await UserModel.findOne({ email: otherEmail })
    assert.equal(upgradedUser?.role, "admin")
    assert.ok(upgradedUser?.shop)

    const upgradedJar = new Jar()
    const upgradedLogin = await call(upgradedJar, "POST", "/auth/login", {
      identifier: `upgraded-${stamp}`,
      password: "Upgraded@12345",
    })
    assert.equal(upgradedLogin.status, 200, JSON.stringify(upgradedLogin.data))

    const upgradedCurrent = await call(
      upgradedJar,
      "GET",
      "/support/conversations/current",
    )
    assert.equal(
      (
        upgradedCurrent.data as {
          thread: { conversation: { id: string } } | null
        }
      ).thread?.conversation.id,
      otherConversationId,
      "the upgraded account keeps its visitor chat history",
    )

    const validation = await call(
      new Jar(),
      "POST",
      "/support/identity",
      { email: "not-an-email" },
    )
    assert.equal(validation.status, 422)

    const deleted = await call(
      adminJar,
      "DELETE",
      `/support/conversations/${conversationId}`,
    )
    assert.equal(deleted.status, 204)
    assert.equal(
      await SupportConversationModel.countDocuments({
        _id: conversationId,
      }),
      0,
    )
    assert.equal(
      await SupportMessageModel.countDocuments({
        conversation: conversationId,
      }),
      0,
    )
    assert.ok(
      (await SupportVisitorSessionModel.countDocuments({
        visitor: visitor._id,
      })) > 0,
      "visitor sessions outlive an individual conversation",
    )

    console.log(
      "Support smoke passed: visitor identity in users, create/resume across devices, phone update, account conflict, lazy conversation creation, admin inbox, reply polling, shop-owner chat and admin replies, signup upgrade, closed-thread guard, account identity, validation and deletion.",
    )
  } finally {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => {
          if (error) reject(error)
          else resolve()
        })
      })
    }

    await disconnectDatabase?.()
    await mongod.stop()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
