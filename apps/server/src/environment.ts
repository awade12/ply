import { z } from 'zod'

const claudeAddress = 'https://api.anthropic.com'

const optionalText = z
  .string()
  .optional()
  .transform((value) => value || undefined)

const orUsual = <Shape extends z.ZodType>(shape: Shape) =>
  z.preprocess((value) => value || undefined, shape)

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
    CLAUDE_API_URL: orUsual(z.url().default(claudeAddress)),
    STORAGE_URL: orUsual(z.url().optional()),
    STORAGE_BUCKET: orUsual(z.string().default('ply')),
    STORAGE_REGION: orUsual(z.string().default('us-east-1')),
    STORAGE_ACCESS_KEY: optionalText,
    STORAGE_SECRET_KEY: optionalText,
    MAX_FILE_MB: orUsual(z.coerce.number().positive().default(100)),
    APPLE_TEAM_ID: optionalText,
    APPLE_PUSH_KEY_ID: optionalText,
    APPLE_PUSH_KEY: optionalText,
    APPLE_APP_ID: orUsual(z.string().default('com.wadeholdings.ply')),
    GITHUB_CLIENT_ID: optionalText,
    GITHUB_CLIENT_SECRET: optionalText,
  })
  .refine(({ RESEND_API_KEY, MAIL_FROM }) => !RESEND_API_KEY || MAIL_FROM, {
    path: ['MAIL_FROM'],
    error: 'Resend needs MAIL_FROM, an address on a domain you verified there',
  })
  .refine((found) => !found.STORAGE_URL || (found.STORAGE_ACCESS_KEY && found.STORAGE_SECRET_KEY), {
    path: ['STORAGE_URL'],
    error: 'Storage needs STORAGE_ACCESS_KEY and STORAGE_SECRET_KEY too',
  })
  .refine(
    ({ APPLE_TEAM_ID, APPLE_PUSH_KEY_ID, APPLE_PUSH_KEY }) =>
      Boolean(APPLE_TEAM_ID) === Boolean(APPLE_PUSH_KEY) &&
      Boolean(APPLE_PUSH_KEY_ID) === Boolean(APPLE_PUSH_KEY),
    {
      path: ['APPLE_PUSH_KEY'],
      error: 'Notifications on iPhones need APPLE_TEAM_ID, APPLE_PUSH_KEY_ID and APPLE_PUSH_KEY',
    },
  )

export type Environment = z.infer<typeof environmentSchema>

export function readEnvironment(source: NodeJS.ProcessEnv = process.env): Environment {
  const result = environmentSchema.safeParse(source)
  if (!result.success) {
    throw new Error(`Check your .env file:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
