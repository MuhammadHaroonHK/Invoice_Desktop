import { env } from "../config/env.js"
import { connectDatabase, disconnectDatabase } from "../db/mongoose.js"
import { hashPassword } from "../lib/password.js"
import { UserModel } from "../modules/auth/user.model.js"
import {
  CounterModel,
  INVOICE_COUNTER_ID,
  formatInvoiceNumber,
} from "../modules/invoices/invoice-number.model.js"
import {
  InvoiceModel,
  type InvoiceLineSnapshot,
  type InvoiceStatus,
} from "../modules/invoices/invoice.model.js"
import { PaymentModel, type PaymentMethod } from "../modules/payments/payment.model.js"
import {
  ServiceModel,
  type ServiceCategory,
  type ServiceType,
} from "../modules/services/service.model.js"
import { ShopModel, shopNameKey } from "../modules/shops/shop.model.js"

interface CatalogSeed {
  name: string
  description: string
  category: ServiceCategory
  type: ServiceType
  unitPrice: number
  isActive?: boolean
}

/**
 * 24 catalog entries matching the "03 - Services & Items" Figma frame:
 * 6 service rows (including service charges), 8 toner refills and 10 items.
 */
const catalogSeed: CatalogSeed[] = [
  {
    name: "Printer General Service",
    description: "Full check-up and written fault report",
    category: "Service",
    type: "Service",
    unitPrice: 1_500,
  },
  {
    name: "Printer Repair (labour)",
    description: "Cleaning, lubrication and test print",
    category: "Service",
    type: "Service",
    unitPrice: 2_000,
  },
  {
    name: "Toner Refill – HP 85A / 12A",
    description: "Deep nozzle cleaning and alignment",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_200,
  },
  {
    name: "Toner Refill – HP 26A / 80A",
    description: "Labour for fuser repair or replacement",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_800,
  },
  {
    name: "Ink Cartridge Refill",
    description: "OEM-grade replacement fuser film",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 600,
  },
  {
    name: "Service / Checking Charges",
    description: "Basic checking and fault diagnosis",
    category: "Service Charges",
    type: "Charge",
    unitPrice: 500,
  },
  {
    name: "Home Pickup & Delivery",
    description: "Within city limits, per visit",
    category: "Service Charges",
    type: "Charge",
    unitPrice: 500,
    isActive: false,
  },
  {
    name: "Toner Cartridge 85A (Compatible)",
    description: "Black, approx. 1,600-page yield",
    category: "New Item",
    type: "Sale",
    unitPrice: 3_800,
  },
  {
    name: "New Pickup Roller – HP P1102",
    description: "Genuine replacement roller",
    category: "New Item",
    type: "Sale",
    unitPrice: 1_200,
  },
  {
    name: "New Drum Unit – HP 26A",
    description: "Imaging drum unit",
    category: "New Item",
    type: "Sale",
    unitPrice: 3_400,
  },
  {
    name: "Printer Installation & Setup",
    description: "Driver setup, network test and demo print",
    category: "Service",
    type: "Service",
    unitPrice: 2_500,
  },
  {
    name: "Scanner Glass Cleaning",
    description: "Streak removal and optics cleaning",
    category: "Service",
    type: "Service",
    unitPrice: 800,
  },
  {
    name: "Toner Refill – HP 12A",
    description: "Standard yield black refill",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 900,
  },
  {
    name: "Toner Refill – HP 88A",
    description: "Standard yield black refill",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_000,
  },
  {
    name: "Toner Refill – HP 05A",
    description: "Standard yield black refill",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_100,
  },
  {
    name: "Toner Refill – HP 16A",
    description: "High-yield black refill",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_400,
  },
  {
    name: "Toner Refill – HP 78A",
    description: "High-yield black refill",
    category: "Toner Refilling",
    type: "Refill",
    unitPrice: 1_600,
  },
  {
    name: "Fuser Assembly – HP P1102",
    description: "OEM-grade fuser unit",
    category: "New Item",
    type: "Sale",
    unitPrice: 3_200,
  },
  {
    name: "Transfer Belt Unit",
    description: "Colour laser transfer belt",
    category: "New Item",
    type: "Sale",
    unitPrice: 4_500,
  },
  {
    name: "Paper Pickup Tray",
    description: "250-sheet input tray",
    category: "New Item",
    type: "Sale",
    unitPrice: 2_800,
  },
  {
    name: "Printhead Assembly",
    description: "Replacement inkjet printhead",
    category: "New Item",
    type: "Sale",
    unitPrice: 5_600,
  },
  {
    name: "Power Supply Board",
    description: "Internal printer PSU",
    category: "New Item",
    type: "Sale",
    unitPrice: 4_800,
  },
  {
    name: "Wi-Fi Card",
    description: "Wireless network module",
    category: "New Item",
    type: "Sale",
    unitPrice: 2_200,
  },
  {
    name: "USB Cable",
    description: "1.5m shielded printer cable",
    category: "New Item",
    type: "Sale",
    unitPrice: 500,
  },
]

interface CustomerSeed {
  name: string
  phone: string
}

const customerSeed: CustomerSeed[] = [
  { name: "Kohinoor Printing Press", phone: "0300-5551234" },
  { name: "Bilal Ahmed", phone: "0321-4402211" },
  { name: "Al-Noor School", phone: "051-4433221" },
  { name: "Zain Computers", phone: "0333-7788990" },
  { name: "Ayesha Khan", phone: "0345-1239876" },
  { name: "Rawal Photostat", phone: "0300-9988776" },
  { name: "Fatima Clinic", phone: "051-5566778" },
  { name: "Hamza Traders", phone: "0312-6655443" },
  { name: "Usman Graphics", phone: "0301-2233445" },
  { name: "City Notaries", phone: "051-5123456" },
]

interface InvoiceSeed {
  customer: CustomerSeed
  daysAgo: number
  lineCount: number
  grandTotal: number
  paidAmount: number
  status: InvoiceStatus
}

const firstPageSeed: InvoiceSeed[] = [
  {
    customer: customerSeed[0]!,
    daysAgo: 0,
    lineCount: 4,
    grandTotal: 10_000,
    paidAmount: 7_000,
    status: "partially-paid",
  },
  {
    customer: customerSeed[1]!,
    daysAgo: 0,
    lineCount: 2,
    grandTotal: 3_000,
    paidAmount: 3_000,
    status: "paid",
  },
  {
    customer: customerSeed[2]!,
    daysAgo: 0,
    lineCount: 3,
    grandTotal: 8_000,
    paidAmount: 0,
    status: "unpaid",
  },
  {
    customer: customerSeed[3]!,
    daysAgo: 1,
    lineCount: 5,
    grandTotal: 6_200,
    paidAmount: 6_200,
    status: "paid",
  },
  {
    customer: customerSeed[4]!,
    daysAgo: 1,
    lineCount: 1,
    grandTotal: 1_800,
    paidAmount: 1_800,
    status: "paid",
  },
  {
    customer: customerSeed[5]!,
    daysAgo: 2,
    lineCount: 6,
    grandTotal: 15_800,
    paidAmount: 10_000,
    status: "partially-paid",
  },
  {
    customer: customerSeed[6]!,
    daysAgo: 2,
    lineCount: 2,
    grandTotal: 4_000,
    paidAmount: 0,
    status: "cancelled",
  },
  {
    customer: customerSeed[7]!,
    daysAgo: 3,
    lineCount: 3,
    grandTotal: 6_000,
    paidAmount: 6_000,
    status: "paid",
  },
  {
    customer: customerSeed[8]!,
    daysAgo: 3,
    lineCount: 2,
    grandTotal: 5_000,
    paidAmount: 0,
    status: "unpaid",
  },
  {
    customer: customerSeed[9]!,
    daysAgo: 4,
    lineCount: 1,
    grandTotal: 1_000,
    paidAmount: 1_000,
    status: "paid",
  },
]

const paidTotals = [
  ...Array.from({ length: 90 }, (_, index) => 4_000 + (index % 6) * 1_000),
  10_000,
  10_000,
  10_600,
]

const partialTotals = [
  8_000, 9_000, 10_000, 11_000, 12_000, 13_000, 8_500, 9_500, 10_500, 11_500,
  12_500, 4_500,
]

const partialBalances = [
  5_800, 6_400, 7_000, 7_600, 8_200, 8_800, 6_100, 6_700, 7_300, 7_900, 8_500,
  2_700,
]

const paymentMethods: PaymentMethod[] = [
  "cash",
  "card",
  "bank-transfer",
  "easypaisa",
  "jazzcash",
]

function dateAtDaysAgo(daysAgo: number) {
  const now = new Date()

  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysAgo,
    12,
    0,
    0,
    0,
  )
}

function shuffle<T>(items: T[]) {
  const copy = [...items]
  let seed = 42

  function random() {
    seed = (seed * 1_664_525 + 1_013_904_223) >>> 0
    return seed / 4_294_967_296
  }

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    const current = copy[index]!
    copy[index] = copy[target]!
    copy[target] = current
  }

  return copy
}

function buildGeneratedSeed(): InvoiceSeed[] {
  const paid = paidTotals.map<InvoiceSeed>((grandTotal, index) => ({
    customer: customerSeed[index % customerSeed.length]!,
    daysAgo: 0,
    lineCount: (index % 6) + 1,
    grandTotal,
    paidAmount: grandTotal,
    status: "paid",
  }))

  const partial = partialTotals.map<InvoiceSeed>((grandTotal, index) => ({
    customer: customerSeed[(index + 3) % customerSeed.length]!,
    daysAgo: 0,
    lineCount: (index % 5) + 2,
    grandTotal,
    paidAmount: grandTotal - partialBalances[index]!,
    status: "partially-paid",
  }))

  const unpaid = Array.from({ length: 5 }, (_, index) => ({
    customer: customerSeed[(index + 6) % customerSeed.length]!,
    daysAgo: 0,
    lineCount: (index % 4) + 1,
    grandTotal: 4_000,
    paidAmount: 0,
    status: "unpaid" as const,
  }))

  const cancelled = [5_000, 6_000].map<InvoiceSeed>((grandTotal, index) => ({
    customer: customerSeed[(index + 8) % customerSeed.length]!,
    daysAgo: 0,
    lineCount: 2,
    grandTotal,
    paidAmount: 0,
    status: "cancelled",
  }))

  const merged = shuffle([...paid, ...partial, ...unpaid, ...cancelled])

  // Spread the generated invoices over roughly five months so the monthly
  // report has a realistic history. The quadratic curve keeps more of the
  // activity in recent weeks while still filling June–September.
  return merged.map((invoice, index) => ({
    ...invoice,
    daysAgo:
      5 +
      Math.round(
        (index / Math.max(1, merged.length - 1)) ** 2 * 140,
      ),
  }))
}

function buildLines(
  invoice: InvoiceSeed,
  services: Array<{
    _id: unknown
    name: string
    description: string
    category: ServiceCategory
    type: ServiceType
  }>,
  offset: number,
): InvoiceLineSnapshot[] {
  const count = Math.max(1, Math.min(invoice.lineCount, 6))
  const lines: InvoiceLineSnapshot[] = []
  let remaining = invoice.grandTotal

  for (let index = 0; index < count; index += 1) {
    const service = services[(offset + index * 3) % services.length]
    const slotsLeft = count - index
    const target = Math.max(50, Math.round(invoice.grandTotal / count / 50) * 50)
    const amount =
      slotsLeft === 1
        ? remaining
        : Math.max(50, Math.min(target, remaining - (slotsLeft - 1) * 50))

    remaining -= amount

    lines.push({
      serviceId: null,
      name: service?.name ?? "Repair service",
      description: service?.description ?? "",
      category: service?.category ?? "Service",
      type: service?.type ?? "Service",
      qty: 1,
      unitPrice: amount,
      lineTotal: amount,
    })
  }

  return lines
}

async function ensureAdmin() {
  const username = (process.env.SEED_ADMIN_USERNAME ?? "admin").toLowerCase()
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@printfix.local").toLowerCase()
  const name = process.env.SEED_ADMIN_NAME ?? "Ali Shah"
  const password = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345"

  const existing = await UserModel.findOne({
    $or: [{ username }, { email }],
  })

  if (existing) {
    if (existing.shop || existing.role !== "admin") {
      throw new Error(
        `The username "${username}" is not a platform administrator. ` +
          "Set SEED_ADMIN_USERNAME and SEED_ADMIN_EMAIL to unused values.",
      )
    }

    if (!existing.isActive) {
      existing.isActive = true
      await existing.save()
    }
    return existing
  }

  return UserModel.create({
    username,
    email,
    name,
    passwordHash: await hashPassword(password),
    role: "admin",
    isActive: true,
  })
}

async function ensureDemoShop() {
  const shopName = process.env.SEED_SHOP_NAME ?? "PrintFix Repair Shop"
  const nameKey = shopNameKey(shopName)
  let shop = await ShopModel.findOne({ nameKey })

  if (!shop) {
    shop = await ShopModel.create({
      name: shopName,
      nameKey,
      address: process.env.SEED_SHOP_ADDRESS ?? "Main Boulevard, Lahore",
      phone: process.env.SEED_SHOP_PHONE ?? "+92 300 0000000",
      isActive: true,
    })
  } else if (!shop.isActive) {
    shop.isActive = true
    await shop.save()
  }

  const username = (process.env.SEED_SHOP_USERNAME ?? "shop").toLowerCase()
  const email = (
    process.env.SEED_SHOP_EMAIL ?? "shop@printfix.local"
  ).toLowerCase()
  const password = process.env.SEED_SHOP_PASSWORD ?? "Shop@12345"
  const name = process.env.SEED_SHOP_OWNER_NAME ?? shop.name

  let owner = await UserModel.findOne({
    shop: shop._id,
    role: "admin",
  })

  if (owner) {
    if (!owner.isActive) {
      owner.isActive = true
      await owner.save()
    }

    return { shop, owner }
  }

  const existing = await UserModel.findOne({
    $or: [{ username }, { email }],
  })

  if (existing) {
    if (!existing.shop && existing.role === "admin") {
      throw new Error(
        `The username "${username}" belongs to a platform administrator. ` +
          "Set SEED_SHOP_USERNAME and SEED_SHOP_EMAIL to unused values.",
      )
    }

    if (existing.shop && existing.shop.toString() !== shop._id.toString()) {
      throw new Error(
        `The username "${username}" already belongs to another shop. ` +
          "Set SEED_SHOP_USERNAME and SEED_SHOP_EMAIL to unused values.",
      )
    }

    existing.shop = shop._id
    existing.role = "admin"
    existing.name = name
    existing.isActive = true
    await existing.save()
    owner = existing
  } else {
    owner = await UserModel.create({
      username,
      email,
      name,
      passwordHash: await hashPassword(password),
      role: "admin",
      shop: shop._id,
      isActive: true,
    })
  }

  return { shop, owner }
}

async function main() {
  if (env.isProduction) {
    console.error("[seed:demo] Refusing to replace billing data in production.")
    process.exitCode = 1
    return
  }

  await connectDatabase()

  await ensureAdmin()
  const { shop, owner } = await ensureDemoShop()

  const counter = await CounterModel.findOne({
    _id: INVOICE_COUNTER_ID,
  }).lean<{ seq: number } | null>()

  await Promise.all([
    InvoiceModel.deleteMany({ shop: shop._id }),
    PaymentModel.deleteMany({ shop: shop._id }),
    ServiceModel.deleteMany({ shop: shop._id }),
  ])

  const services = await ServiceModel.insertMany(
    catalogSeed.map((item, index) => ({
      ...item,
      shop: shop._id,
      isActive: item.isActive ?? true,
      sortOrder: index + 1,
    })),
  )

  const year = new Date().getFullYear()
  const firstPage = firstPageSeed.map((invoice, index) => ({
    ...invoice,
    sequence: 148 - index,
  }))
  const generated = buildGeneratedSeed().map((invoice, index) => ({
    ...invoice,
    sequence: 138 - index,
  }))
  const allInvoices = [...firstPage, ...generated]

  let paymentIndex = 0
  const showcaseAnchor = new Date()

  for (const [index, invoice] of allInvoices.entries()) {
    const showcase = invoice.sequence === 148
    const issuedAt = showcase
      ? new Date(showcaseAnchor.getTime() - 130 * 60 * 1000)
      : dateAtDaysAgo(invoice.daysAgo)
    const lines = buildLines(invoice, services, index)
    const number = formatInvoiceNumber(year, invoice.sequence)

    const created = await InvoiceModel.create({
      shop: shop._id,
      number,
      sequence: invoice.sequence,
      customerName: invoice.customer.name,
      phoneNumber: invoice.customer.phone,
      address: "Rawalpindi, Pakistan",
      jobReference: `Printer service · Job #J-${String(3_600 - index)}`,
      issuedAt,
      status: invoice.status,
      lines,
      subtotal: invoice.grandTotal,
      discountMode: "amount",
      discountValue: 0,
      discountAmount: 0,
      grandTotal: invoice.grandTotal,
      paidAmount: invoice.status === "cancelled" ? 0 : invoice.paidAmount,
      balance:
        invoice.status === "cancelled"
          ? 0
          : invoice.grandTotal - invoice.paidAmount,
      notes: "",
      createdBy: owner._id,
    })

    const payments = showcase
      ? [
          {
            amount: 5_000,
            method: "cash" as const,
            paidAt: new Date(showcaseAnchor.getTime() - 127 * 60 * 1000),
            note: "Advance at drop-off",
          },
          {
            amount: 2_000,
            method: "bank-transfer" as const,
            paidAt: new Date(showcaseAnchor.getTime() - 35 * 60 * 1000),
            note: "Ref: MCB-88213",
          },
        ]
      : invoice.paidAmount > 0
        ? [
            {
              amount: invoice.paidAmount,
              method: paymentMethods[paymentIndex % paymentMethods.length]!,
              paidAt: new Date(issuedAt.getTime() + 60 * 60 * 1000),
              note:
                invoice.status === "paid"
                  ? "Paid in full"
                  : "Part payment received",
            },
          ]
        : []

    for (const payment of payments) {
      await PaymentModel.create({
        shop: shop._id,
        invoice: created._id,
        ...payment,
        recordedBy: owner._id,
      })
    }

    paymentIndex += payments.length
  }

  const nextSequence = Math.max(counter?.seq ?? 0, 148)

  await CounterModel.updateOne(
    { _id: INVOICE_COUNTER_ID },
    { $set: { seq: nextSequence } },
    { upsert: true },
  )

  const [invoiceCount, statusRows, totalsRows] = await Promise.all([
    InvoiceModel.countDocuments(),
    InvoiceModel.aggregate<{ _id: InvoiceStatus; count: number }>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    InvoiceModel.aggregate<{
      invoiced: number
      received: number
      outstanding: number
    }>([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          invoiced: { $sum: "$grandTotal" },
          received: { $sum: "$paidAmount" },
          outstanding: { $sum: "$balance" },
        },
      },
    ]),
  ])

  console.log("[seed:demo] Billing demo data ready")
  console.log(`  shop:          ${shop.name}`)
  console.log(`  shop login:    ${owner.username} / ${owner.email}`)
  console.log(`  catalog items: ${services.length}`)
  console.log(`  invoices:      ${invoiceCount}`)
  console.log(
    `  statuses:      ${statusRows
      .map((row) => `${row._id}: ${row.count}`)
      .join(", ")}`,
  )
  console.log(
    `  totals:        invoiced Rs ${totalsRows[0]?.invoiced ?? 0}, received Rs ${
      totalsRows[0]?.received ?? 0
    }, outstanding Rs ${totalsRows[0]?.outstanding ?? 0}`,
  )
  console.log(
    `  next invoice:  ${formatInvoiceNumber(year, nextSequence + 1)} (POST /api/invoices will allocate it)`,
  )
}

main()
  .catch((error) => {
    console.error("[seed:demo] failed", error)
    process.exitCode = 1
  })
  .finally(async () => {
    await disconnectDatabase()
  })
