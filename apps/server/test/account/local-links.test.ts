import { describe, expect, it } from 'vitest'
import { createLocalLinks } from '../../src/account/local-links.ts'

const local = {
  APP_URL: 'http://localhost:5173',
  NODE_ENV: undefined,
  RESEND_API_KEY: undefined,
  SMTP_URL: undefined,
}

function takeLink(settings: Parameters<typeof createLocalLinks>[0], hostname = 'localhost') {
  const links = createLocalLinks(settings)
  links.save('Sana@example.com', 'link')
  return links.take('sana@example.com', hostname)
}

describe('local sign-in links', () => {
  it('works on your own computer', () => {
    expect(takeLink(local)).toBe('link')
  })

  it('stays off everywhere else', () => {
    expect(takeLink({ ...local, NODE_ENV: 'production' })).toBeNull()
    expect(takeLink({ ...local, APP_URL: 'https://tracker.example.com' })).toBeNull()
    expect(takeLink({ ...local, SMTP_URL: 'smtp://mail.example.com' })).toBeNull()
    expect(takeLink({ ...local, RESEND_API_KEY: 'made-up' })).toBeNull()
    expect(takeLink(local, 'evil.example.com')).toBeNull()
  })
})
