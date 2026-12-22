import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSendEmail } from '../../../src/account/email/send-email.ts'
import { readEnvironment } from '../../../src/environment.ts'

const email = { to: 'sana@example.com', subject: 'Sign in', text: 'Open this link' }
const settings = {
  RESEND_API_KEY: 'made-up',
  SMTP_URL: 'smtp://unused',
  MAIL_FROM: 'Ply <ply@example.com>',
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function answerWith(response: Response) {
  const ask = vi.fn<typeof fetch>(async () => response)
  vi.stubGlobal('fetch', ask)
  return ask
}

describe('sending email', () => {
  it('uses Resend when it has a key, even with a mail server set', async () => {
    const ask = answerWith(Response.json({ id: 'sent' }))
    await createSendEmail(settings)(email)
    const [address, request] = ask.mock.calls[0] ?? []
    expect(address).toBe('https://api.resend.com/emails')
    expect(request?.headers).toMatchObject({ authorization: 'Bearer made-up', 'user-agent': 'ply' })
    expect(JSON.parse(String(request?.body))).toEqual({ from: settings.MAIL_FROM, ...email })
  })

  it('fails with the reason when Resend refuses', async () => {
    answerWith(Response.json({ message: 'The domain is not verified' }, { status: 403 }))
    await expect(createSendEmail(settings)(email)).rejects.toThrow('403). The domain is not')
    answerWith(new Response('Bad gateway', { status: 502 }))
    await expect(createSendEmail(settings)(email)).rejects.toThrow('502')
  })

  it('prints the email when nothing is set up', async () => {
    const ask = answerWith(new Response())
    const print = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    await createSendEmail({ ...settings, RESEND_API_KEY: undefined, SMTP_URL: undefined })(email)
    expect(print).toHaveBeenCalledWith(expect.stringContaining('Open this link'))
    expect(ask).not.toHaveBeenCalled()
  })

  it('asks for the sender when Resend has a key', () => {
    const source = {
      DATABASE_URL: 'postgres://localhost/ply',
      APP_URL: 'https://ply.example.com',
      AUTH_SECRET: 'x'.repeat(32),
      RESEND_API_KEY: 'made-up',
    }
    expect(() => readEnvironment(source)).toThrow('MAIL_FROM')
    expect(readEnvironment({ ...source, MAIL_FROM: 'ply@example.com' }).RESEND_API_KEY).toBe(
      'made-up',
    )
  })
})
