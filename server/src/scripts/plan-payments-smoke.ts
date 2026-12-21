import assert from "node:assert/strict"
import { MongoMemoryServer } from "mongodb-memory-server"

async function main() {
  process.env.NODE_ENV = "test"
  process.env.COOKIE_SECURE = "false"

  const mongod = await MongoMemoryServer.create({
    binary: { version: "8.2.6" },
  })
  process.env.MONGODB_URI = mongod.getUri("printfix_plan_payment_smoke")

  let disconnectDatabase: (() => Promise<void>) | undefined

  try {
    const database = await import("../db/mongoose.js")
    disconnectDatabase = database.disconnectDatabase

    const { ShopModel, shopNameKey } = await import(
      "../modules/shops/shop.model.js"
    )
    const { UserModel } = await import("../modules/auth/user.model.js")
    const { createTrialShop } = await import(
      "../modules/signup/signup.service.js"
    )
    const { PlanPaymentModel } = await import(
      "../modules/plan-payments/plan-payment.model.js"
    )
    const {
      createPlanPayment,
      getPlanPaymentScreenshot,
      getPlanPaymentSummary,
      listPlanPayments,
      reviewPlanPayment,
    } = await import("../modules/plan-payments/plan-payment.service.js")

    await database.connectDatabase()

    const signupId = Date.now()
    const trialSignup = await createTrialShop({
      shopName: `Trial smoke ${signupId}`,
      shopPhone: "+923009876543",
      shopAddress: "",
      name: "Trial Payer",
      username: `trial${signupId}`,
      email: `trial${signupId}@example.test`,
      password: "SmokeTestPassword123",
    })
    const trialShop = await ShopModel.findById(trialSignup.shop.id).lean()
    assert.equal(trialShop?.plan, "trial")
    assert.ok(trialShop?.planStartedAt)
    assert.equal(
      trialShop?.planExpiresAt?.getTime(),
      trialShop?.trialEndsAt?.getTime(),
      "trial expiry must also populate the admin plan expiry",
    )

    const shopName = `Payment smoke ${Date.now()}`
    const shop = await ShopModel.create({
      name: shopName,
      nameKey: shopNameKey(shopName),
      phone: "+923001234567",
    })
    const payer = await UserModel.create({
      username: `payer${Date.now()}`,
      email: `payer${Date.now()}@example.test`,
      name: "Shop Payer",
      passwordHash: "unused-in-smoke-test",
      role: "admin",
      shop: shop._id,
      isActive: true,
    })
    const reviewer = await UserModel.create({
      username: `reviewer${Date.now()}`,
      email: `reviewer${Date.now()}@example.test`,
      name: "Platform Admin",
      passwordHash: "unused-in-smoke-test",
      role: "admin",
      shop: null,
      isActive: true,
    })
    const input = {
      planKey: "monthly" as const,
      bankName: "Example Bank",
      accountHolderName: "Shop Payer",
      accountNumber: "1234567890",
      iban: "",
      transactionReference: "TX-1001",
      screenshotDataUrl: "data:image/png;base64,iVBORw0KGgo=",
    }
    const payerInfo = {
      id: payer._id.toString(),
      name: payer.name,
      email: payer.email,
    }

    const rejectedRequest = await createPlanPayment(
      input,
      shop._id.toString(),
      payerInfo,
    )
    assert.equal(rejectedRequest.status, "pending")
    assert.equal(rejectedRequest.amount, 2500)

    const screenshot = await getPlanPaymentScreenshot(rejectedRequest.id)
    assert.equal(screenshot.mimeType, "image/png")
    assert.equal(screenshot.bytes.length, 8)

    await reviewPlanPayment(
      rejectedRequest.id,
      { decision: "reject" },
      reviewer._id.toString(),
    )
    const unchangedShop = await ShopModel.findById(shop._id).lean()
    assert.equal(unchangedShop?.plan, null, "reject must not activate a plan")

    const approvedRequest = await createPlanPayment(
      { ...input, planKey: "sixMonths" },
      shop._id.toString(),
      payerInfo,
    )
    const activationStart = new Date(Date.now() - 1_000)
    await PlanPaymentModel.updateOne(
      { _id: approvedRequest.id },
      { $set: { status: "processing", reviewedAt: activationStart } },
    )

    const approval = await reviewPlanPayment(
      approvedRequest.id,
      { decision: "approve" },
      reviewer._id.toString(),
    )
    assert.equal(approval.status, "approved")

    const activatedShop = await ShopModel.findById(shop._id).lean()
    assert.equal(activatedShop?.plan, "six-months")
    assert.equal(
      activatedShop?.planStartedAt?.getTime(),
      activationStart.getTime(),
      "retries keep the original activation start time",
    )
    assert.ok(
      activatedShop?.planExpiresAt &&
        activatedShop.planExpiresAt.getTime() > Date.now(),
    )

    const list = await listPlanPayments({
      status: "all",
      page: 1,
      pageSize: 10,
    })
    assert.equal(list.items.length, 2)
    assert.ok(
      !("screenshotDataUrl" in list.items[0]!),
      "payment list must not include screenshot data",
    )
    assert.equal(list.counts.approved, 1)
    assert.equal(list.counts.rejected, 1)
    assert.equal(list.counts.all, 2)

    const summary = await getPlanPaymentSummary({})
    assert.equal(summary.allTimeEarnings, 12_000)
    assert.equal(summary.totals.earnings, 12_000)
    assert.equal(summary.totals.approvedCount, 1)
    assert.equal(summary.totals.rejectedCount, 1)
    assert.equal(summary.totals.pendingCount, 0)
    assert.equal(summary.monthly.length, 6)

    const emptyRange = await getPlanPaymentSummary({
      from: "2000-01-01",
      to: "2000-01-02",
    })
    assert.equal(emptyRange.totals.earnings, 0)
    assert.equal(emptyRange.totals.requestCount, 0)

    const filteredList = await listPlanPayments({
      status: "all",
      from: "2000-01-01",
      to: "2000-01-02",
      page: 1,
      pageSize: 10,
    })
    assert.equal(filteredList.items.length, 0)
    assert.equal(filteredList.counts.all, 0)

    console.log(
      "Plan payment smoke passed: submission, secure screenshot read, rejection without activation, idempotent approval, date-range filtering and earnings summary.",
    )
  } finally {
    await disconnectDatabase?.()
    await mongod.stop()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
