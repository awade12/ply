// The server sends to these addresses by itself, so only the push services of real browsers are allowed.
// An iPhone gives a code instead of an address. Builds made by hand use Apple's test service.
import { z } from 'zod'
import { timeZoneName } from '../time/time-zone.ts'

const pushHosts =
  /^(fcm\.googleapis\.com|(.+\.)?(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))$/

const endpoint = z
  .url({ protocol: /^https$/, hostname: pushHosts, error: 'This browser is not supported' })
  .max(2000)

export const addDeviceInput = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
})

export const addPhoneInput = z.object({
  token: z.string().regex(/^[0-9a-f]{64,200}$/),
  isTest: z.boolean(),
})

export const forgetDeviceInput = z.object({ endpoint })

export const notificationInput = z
  .object({ byEmail: z.boolean(), forDueDates: z.boolean(), timeZone: timeZoneName })
  .partial()
  .refine((input) => Object.keys(input).length > 0, 'Choose something to change')

export type NotificationInput = z.infer<typeof notificationInput>
