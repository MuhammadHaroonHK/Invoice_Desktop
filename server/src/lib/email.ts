import nodemailer, { type Transporter } from "nodemailer"

import { env } from "../config/env.js"

export interface MailMessage {
  to: string
  subject: string
  text: string
  html?: string
  replyTo?: string
}

export interface MailResult {
  delivered: boolean
  /** Present when delivery was skipped or failed. */
  reason?: "not_configured" | "failed"
}

let transporter: Transporter | null = null

export function isEmailConfigured() {
  const { smtpHost, from, smtpUser, smtpPass } = env.email

  // The documented setup is authenticated Gmail SMTP. Requiring both
  // credentials avoids copying the example file and then silently failing with
  // an unauthenticated relay.
  return Boolean(smtpHost && from && smtpUser && smtpPass)
}

function getTransporter(): Transporter {
  if (!transporter) {
    const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass } = env.email

    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      ...(smtpUser && smtpPass
        ? { auth: { user: smtpUser, pass: smtpPass } }
        : {}),
    })
  }

  return transporter
}

/**
 * Sends one transactional email. Development without SMTP credentials logs the
 * message to the console instead of failing, so support chat remains usable
 * before the mail account is connected.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  const { from, supportNotifyEmail } = env.email

  if (!isEmailConfigured()) {
    console.info(
      [
        "[email:console] SMTP is not configured; message not sent.",
        `To: ${message.to}`,
        `Subject: ${message.subject}`,
        "",
        message.text,
      ].join("\n"),
    )

    return { delivered: false, reason: "not_configured" }
  }

  try {
    await getTransporter().sendMail({
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
      ...(message.replyTo || supportNotifyEmail
        ? { replyTo: message.replyTo || supportNotifyEmail }
        : {}),
    })

    return { delivered: true }
  } catch (error) {
    console.error("[email] Failed to send message:", error)

    return { delivered: false, reason: "failed" }
  }
}
