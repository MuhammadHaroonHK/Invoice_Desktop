import { Types } from "mongoose"

import { ApiError } from "../../lib/api-error.js"

import {
  InvoiceModel,
  type Invoice,
} from "../invoices/invoice.model.js"
import {
  getInvoice,
  loadUserNames,
  mapPaymentToPublic,
  type PublicInvoiceDetail,
  type PublicPayment,
} from "../invoices/invoice.service.js"

import { PaymentModel, type Payment } from "./payment.model.js"
import type {
  CreatePaymentInput,
  ListPaymentsQuery,
} from "./payment.schemas.js"

type LeanPayment = Payment & { _id: Types.ObjectId }
type LeanInvoice = Invoice & { _id: Types.ObjectId }

async function findInvoiceReference(reference: string, shopId: string) {
  const trimmed = reference.trim()
  const shop = new Types.ObjectId(shopId)

  return Types.ObjectId.isValid(trimmed)
    ? InvoiceModel.findOne({ _id: trimmed, shop }).lean<LeanInvoice | null>()
    : InvoiceModel.findOne({
        number: trimmed.toUpperCase(),
        shop,
      }).lean<LeanInvoice | null>()
}

export async function listPayments(
  query: ListPaymentsQuery,
  shopId: string,
): Promise<PublicPayment[]> {
  const shop = new Types.ObjectId(shopId)

  if (!query.invoiceId) {
    const payments = await PaymentModel.find({ shop })
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(100)
      .lean<LeanPayment[]>()

    const names = await loadUserNames(
      payments.map((payment) => payment.recordedBy),
    )

    return payments.map((payment) => mapPaymentToPublic(payment, names))
  }

  const invoice = await findInvoiceReference(query.invoiceId, shopId)

  if (!invoice) {
    throw ApiError.notFound("Invoice not found.")
  }

  const payments = await PaymentModel.find({
    invoice: invoice._id,
    shop,
  })
    .sort({ paidAt: 1, createdAt: 1 })
    .lean<LeanPayment[]>()

  const names = await loadUserNames(
    payments.map((payment) => payment.recordedBy),
  )

  return payments.map((payment) => mapPaymentToPublic(payment, names))
}

export async function createPayment(
  input: CreatePaymentInput,
  userId: string,
  shopId: string,
): Promise<{ payment: PublicPayment; invoice: PublicInvoiceDetail }> {
  const shop = new Types.ObjectId(shopId)
  const invoice = await findInvoiceReference(input.invoiceId, shopId)

  if (!invoice) {
    throw ApiError.notFound("Invoice not found.")
  }

  if (invoice.status === "cancelled") {
    throw ApiError.conflict("Payments cannot be recorded against a cancelled invoice.")
  }

  if (invoice.balance <= 0) {
    throw ApiError.conflict("This invoice is already fully paid.")
  }

  if (input.amount > invoice.balance) {
    throw ApiError.unprocessable(
      "The payment is greater than the outstanding balance.",
    )
  }

  const paidAt = input.paidAt ? new Date(input.paidAt) : new Date()

  if (Number.isNaN(paidAt.getTime())) {
    throw ApiError.badRequest("The payment date is invalid.")
  }

  const updated = await InvoiceModel.findOneAndUpdate(
    {
      _id: invoice._id,
      shop,
      status: { $ne: "cancelled" },
      balance: { $gte: input.amount },
    },
    { $inc: { paidAmount: input.amount, balance: -input.amount } },
    { new: true },
  )

  if (!updated) {
    throw ApiError.conflict(
      "The invoice balance changed while recording the payment. Refresh and try again.",
    )
  }

  updated.status = updated.balance === 0 ? "paid" : "partially-paid"
  await updated.save()

  let payment: LeanPayment

  try {
    const created = await PaymentModel.create({
      shop,
      invoice: updated._id,
      amount: input.amount,
      method: input.method,
      paidAt,
      note: input.note,
      recordedBy: new Types.ObjectId(userId),
    })

    payment = created.toObject() as LeanPayment
  } catch (error) {
    // Keep the invoice totals consistent if the payment document fails.
    await InvoiceModel.updateOne(
      { _id: updated._id },
      { $inc: { paidAmount: -input.amount, balance: input.amount } },
    )

    throw error
  }

  const invoiceDetail = await getInvoice(updated.number, shopId)
  const publicPayment =
    invoiceDetail.payments.find(
      (entry) => entry.id === payment._id.toString(),
    ) ?? mapPaymentToPublic(payment)

  return {
    payment: publicPayment,
    invoice: invoiceDetail,
  }
}
