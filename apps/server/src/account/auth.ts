// Ply has its own rules for members and invites, so Better Auth's addresses for them are closed.
import { cimd } from '@better-auth/cimd'
import { fetchClientMetadataResource } from '@better-auth/cimd/node'
import { mcp } from '@better-auth/mcp'
import { passkey } from '@better-auth/passkey'
import type { Database } from '@tracker/database'
import * as schema from '@tracker/database'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError } from 'better-auth/api'
import { jwt, magicLink, organization } from 'better-auth/plugins'
import { isAgent } from '../agent/agent-key.ts'
import { connectionScopes, findMcpAddress } from '../connection/setup/mcp-address.ts'
import type { Environment } from '../environment.ts'
import { canSignIn, canSignUp, isInviteOnly } from './can-sign-up.ts'
import type { SendEmail } from './email/send-email.ts'
import type { LocalLinks } from './local-links.ts'

type AuthOptions = {
  database: Database
  environment: Environment
  localLinks: LocalLinks
  sendEmail: SendEmail
}

function githubProvider({ GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET }: Environment) {
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) return {}
  return { github: { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET } }
}

const ownRules = [
  'invite-member',
  'cancel-invitation',
  'accept-invitation',
  'reject-invitation',
  'get-invitation',
  'list-invitations',
  'list-user-invitations',
  'remove-member',
  'update-member-role',
  'leave',
  'update',
  'delete',
].map((action) => `/organization/${action}`)

const readText = (value: unknown) => (typeof value === 'string' ? value : undefined)

export function createAuth({ database, environment, localLinks, sendEmail }: AuthOptions) {
  const { hostname } = new URL(environment.APP_URL)
  return betterAuth({
    baseURL: environment.APP_URL,
    secret: environment.AUTH_SECRET,
    trustedOrigins: [environment.APP_URL],
    disabledPaths: ['/token', '/send-verification-email', ...ownRules],
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: ({ user, newEmail, url }) =>
          sendEmail({
            to: user.email,
            subject: 'Change your email for Ply',
            text: `Someone signed in as you wants to use ${newEmail} for Ply from now on.\n\nIf that was you, open this link. We then send a last link to the new address:\n${url}\n\nIt works for 1 hour. If it wasn't you, don't open it. Sign out your other devices in Settings.`,
          }),
      },
    },
    emailVerification: {
      sendVerificationEmail: ({ user, url }) =>
        sendEmail({
          to: user.email,
          subject: 'Confirm your new email for Ply',
          text: `Open this link to use this address for Ply:\n${url}\n\nIt works for 1 hour.`,
        }),
    },
    database: drizzleAdapter(database, { provider: 'pg', schema }),
    databaseHooks: {
      user: {
        create: {
          before: async ({ email, emailVerified }) => {
            if (!isInviteOnly(environment)) return
            if (!emailVerified || !(await canSignUp(database, environment, email))) {
              throw new APIError('FORBIDDEN', { message: 'You need an invite to join' })
            }
          },
        },
      },
      session: {
        create: {
          before: async ({ userId }) => {
            if (await isAgent(database, userId)) {
              throw new APIError('FORBIDDEN', { message: 'Agents connect with a key' })
            }
          },
        },
      },
    },
    socialProviders: githubProvider(environment),
    plugins: [
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          if (!(await canSignIn(database, environment, email))) return
          localLinks.save(email, url)
          await sendEmail({
            to: email,
            subject: 'Sign in to Ply',
            text: `Open this link to sign in to Ply:\n${url}\n\nIt works once and expires in 5 minutes.`,
          })
        },
      }),
      passkey({ rpID: hostname, rpName: 'Ply', origin: environment.APP_URL }),
      organization(),
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        loginPage: '/api/connect',
        consentPage: '/api/connect',
        resource: findMcpAddress(environment),
        scopes: connectionScopes,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        clientRegistrationDefaultApplicationType: 'infer',
        postLogin: {
          page: '/api/connect',
          shouldRedirect: () => false,
          consentReferenceId: ({ session }) => readText(session.activeOrganizationId),
        },
        customAccessTokenClaims: ({ referenceId }) => ({ workspace: referenceId }),
      }),
      cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>
