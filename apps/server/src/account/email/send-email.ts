// Resend is used when it has a key, then SMTP. Without either, emails are printed in the server log.
import { createTransport } from 'nodemailer'
import type { Environment } from '../../environment.ts'
import { createResendSender } from './send-with-resend.ts'

export type Email = { to: string; subject: string; text: string }

export type SendEmail = (email: Email) => Promise<void>

type EmailSettings = Pick<Environment, 'RESEND_API_KEY' | 'SMTP_URL' | 'MAIL_FROM'>

export const canSendEmail = (settings: Pick<EmailSettings, 'RESEND_API_KEY' | 'SMTP_URL'>) =>
  Boolean(settings.RESEND_API_KEY || settings.SMTP_URL)

export function createSendEmail(settings: EmailSettings): SendEmail {
  const { RESEND_API_KEY, SMTP_URL, MAIL_FROM } = settings
  if (RESEND_API_KEY && MAIL_FROM) return createResendSender(RESEND_API_KEY, MAIL_FROM)
  if (!SMTP_URL) {
    return async ({ to, text }) => console.log(`\nEmail to ${to}\n${text}\n`)
  }
  const transport = createTransport(SMTP_URL)
  return async (email) => {
    await transport.sendMail({ from: MAIL_FROM, ...email })
  }
}
