import { z } from 'zod'

const claudeAddress = 'https://api.anthropic.com'

const optionalText = z
  .string()
  .optional()
  .transform((value) => value || undefined)

const emailList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .toLowerCase()
      .split(/[\s,]+/)
      .filter(Boolean),
  )
  .refine((emails) => emails.every((each) => /^[^@]*@[^@]+$/.test(each)), {
    error: 'List addresses, or company endings like @company.com, with commas between them',
  })

const environmentSchema = z
  .object({
    DATABASE_URL: z.url(),
    APP_URL: z.url(),
    AUTH_SECRET: z.string().min(32),
    NODE_ENV: optionalText,
    PORT: z.coerce.number().default(3000),
    WEB_FOLDER: optionalText,
    RESEND_API_KEY: optionalText,
    SMTP_URL: optionalText,
    MAIL_FROM: optionalText,
    SIGN_UP_EMAILS: emailList,
    WEBHOOKS_CAN_REACH_PRIVATE: optionalText,
    CLAUDE_API_URL: z.preprocess((value) => value || undefined, z.url().default(claudeAddress)),
    GITHUB_CLIENT_ID: optionalText,
    GITHUB_CLIENT_SECRET: optionalText,
  })
  .refine(({ RESEND_API_KEY, MAIL_FROM }) => !RESEND_API_KEY || MAIL_FROM, {
    path: ['MAIL_FROM'],
    error: 'Resend needs MAIL_FROM, an address on a domain you verified there',
  })

export type Environment = z.infer<typeof environmentSchema>

export function readEnvironment(source: NodeJS.ProcessEnv = process.env): Environment {
  const result = environmentSchema.safeParse(source)
  if (!result.success) {
    throw new Error(`Check your .env file:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
