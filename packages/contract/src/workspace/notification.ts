// The server sends to these addresses by itself, so only the push services of real browsers are allowed.
import { z } from 'zod'

const pushHosts =
  /^(fcm\.googleapis\.com|(.+\.)?(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))$/

const endpoint = z
  .url({ protocol: /^https$/, hostname: pushHosts, error: 'This browser is not supported' })
  .max(2000)

export const addDeviceInput = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
})

export const forgetDeviceInput = z.object({ endpoint })

export const notificationInput = z.object({ byEmail: z.boolean() })
