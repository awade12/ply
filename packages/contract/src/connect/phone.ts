import { z } from 'zod'

const secret = z.string().regex(/^[\w-]{43}$/)

export const allowPhoneInput = z.object({ challenge: secret })

export const startPhoneInput = z.object({ code: secret, verifier: secret })

export const phoneScheme = 'ply'
