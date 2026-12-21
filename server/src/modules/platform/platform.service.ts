import { deleteCloudinaryImage } from "../../lib/cloudinary.js"

import {
  PlatformSettingsModel,
  createDefaultPlatformPricing,
  type PlatformPlanPricing,
  type PlatformPaymentAccount,
  type PlatformPricing,
  type PlatformSettingsDocument,
} from "./platform.model.js"
import type { UpdatePlatformSettingsInput } from "./platform.schemas.js"

export interface PublicPlatformSettings {
  name: string
  logoUrl: string | null
  supportEmail: string
  supportPhone: string
  whatsappNumber: string
  address: string
  pricing: PlatformPricing
  updatedAt: string
}

export interface AdminPlatformSettings extends PublicPlatformSettings {
  paymentAccount: PlatformPaymentAccount
}

function mergePlan(
  fallback: PlatformPlanPricing,
  value: PlatformPlanPricing | undefined,
): PlatformPlanPricing {
  return {
    name: value?.name || fallback.name,
    price: value?.price ?? fallback.price,
    period: value?.period || fallback.period,
    description: value?.description ?? fallback.description,
  }
}

function toPublicPricing(value: PlatformPricing | undefined): PlatformPricing {
  const fallback = createDefaultPlatformPricing()

  return {
    currency: value?.currency || fallback.currency,
    trialDays: value?.trialDays ?? fallback.trialDays,
    monthly: mergePlan(fallback.monthly, value?.monthly),
    sixMonths: mergePlan(fallback.sixMonths, value?.sixMonths),
    oneYear: mergePlan(fallback.oneYear, value?.oneYear),
    oneTime: mergePlan(fallback.oneTime, value?.oneTime),
  }
}

function toPublic(
  settings: PlatformSettingsDocument,
): PublicPlatformSettings {
  return {
    name: settings.name,
    logoUrl: settings.logoUrl ?? null,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    whatsappNumber: settings.whatsappNumber ?? "",
    address: settings.address,
    pricing: toPublicPricing(settings.pricing),
    updatedAt: settings.updatedAt.toISOString(),
  }
}

function toAdmin(
  settings: PlatformSettingsDocument,
): AdminPlatformSettings {
  return {
    ...toPublic(settings),
    paymentAccount: settings.paymentAccount,
  }
}

async function ensurePlatformSettings(): Promise<PlatformSettingsDocument> {
  const existing = await PlatformSettingsModel.findOne({ key: "platform" })

  if (existing) return existing

  return PlatformSettingsModel.findOneAndUpdate(
    { key: "platform" },
    {
      $setOnInsert: {
        key: "platform",
        name: "PrintFix",
        supportEmail: "support@printfix.local",
        supportPhone: "",
        whatsappNumber: "",
        address: "",
        logoUrl: null,
        logoPublicId: null,
        pricing: createDefaultPlatformPricing(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).orFail()
}

export async function getPlatformSettings(): Promise<AdminPlatformSettings> {
  return toAdmin(await ensurePlatformSettings())
}

export async function getPlatformPaymentAccount(): Promise<PlatformPaymentAccount> {
  return (await ensurePlatformSettings()).paymentAccount
}

/** Public branding and landing-page content used before/without a session. */
export async function getPublicPlatformBranding(): Promise<PublicPlatformSettings> {
  return toPublic(await ensurePlatformSettings())
}

export async function updatePlatformSettings(
  input: UpdatePlatformSettingsInput,
): Promise<AdminPlatformSettings> {
  const settings = await ensurePlatformSettings()
  const previousLogoPublicId = settings.logoPublicId

  if (input.name !== undefined) settings.name = input.name
  if (input.supportEmail !== undefined) {
    settings.supportEmail = input.supportEmail.toLowerCase()
  }
  if (input.supportPhone !== undefined) settings.supportPhone = input.supportPhone
  if (input.whatsappNumber !== undefined) {
    settings.whatsappNumber = input.whatsappNumber
  }
  if (input.address !== undefined) settings.address = input.address
  if (input.pricing !== undefined) settings.pricing = input.pricing
  if (input.paymentAccount !== undefined) {
    const currentPaymentAccount = settings.paymentAccount
    settings.paymentAccount = {
      bankName:
        input.paymentAccount.bankName ?? currentPaymentAccount.bankName,
      accountHolderName:
        input.paymentAccount.accountHolderName ??
        currentPaymentAccount.accountHolderName,
      accountNumber:
        input.paymentAccount.accountNumber ?? currentPaymentAccount.accountNumber,
      iban: input.paymentAccount.iban ?? currentPaymentAccount.iban,
      branchName:
        input.paymentAccount.branchName ?? currentPaymentAccount.branchName,
      branchCode:
        input.paymentAccount.branchCode ?? currentPaymentAccount.branchCode,
    }
  }

  if (input.logoUrl !== undefined) {
    settings.logoUrl = input.logoUrl || null

    // Removing the logo must also forget the Cloudinary asset id.
    if (!settings.logoUrl) settings.logoPublicId = null
  }

  if (input.logoPublicId !== undefined) {
    settings.logoPublicId = input.logoPublicId || null
  }

  await settings.save()

  if (
    previousLogoPublicId &&
    previousLogoPublicId !== settings.logoPublicId
  ) {
    await deleteCloudinaryImage(previousLogoPublicId)
  }

  return toAdmin(settings)
}
