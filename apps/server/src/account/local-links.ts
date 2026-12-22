// Lets people running the app on their own computer sign in without email. Never active in production.
import type { Environment } from '../environment.ts'
import { canSendEmail } from './email/send-email.ts'

type Settings = Pick<Environment, 'APP_URL' | 'NODE_ENV' | 'RESEND_API_KEY' | 'SMTP_URL'>

const ownComputer = new Set(['localhost', '127.0.0.1'])

export function createLocalLinks(settings: Settings) {
  const { APP_URL, NODE_ENV } = settings
  const isActive =
    !canSendEmail(settings) &&
    NODE_ENV !== 'production' &&
    ownComputer.has(new URL(APP_URL).hostname)
  const links = new Map<string, string>()

  return {
    save(email: string, link: string) {
      if (isActive) links.set(email.toLowerCase(), link)
    },
    take(email: string, hostname: string) {
      if (!isActive || !ownComputer.has(hostname)) return null
      const key = email.toLowerCase()
      const link = links.get(key) ?? null
      links.delete(key)
      return link
    },
  }
}

export type LocalLinks = ReturnType<typeof createLocalLinks>
