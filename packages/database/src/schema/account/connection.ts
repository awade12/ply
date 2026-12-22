// Apps that people connected through MCP. Better Auth reads and writes these tables, so their names must match its docs.
import { boolean, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { session, user } from './sign-in.ts'

const id = () => text().primaryKey()
const moment = () => timestamp({ withTimezone: true })
const list = () => text().array()

export const jwks = pgTable('jwks', {
  id: id(),
  publicKey: text().notNull(),
  privateKey: text().notNull(),
  createdAt: moment().notNull(),
  expiresAt: moment(),
  alg: text(),
  crv: text(),
})

export const oauthClient = pgTable(
  'oauth_client',
  {
    id: id(),
    clientId: text().notNull().unique(),
    clientSecret: text(),
    clientDiscoveryId: text(),
    disabled: boolean().default(false),
    skipConsent: boolean(),
    enableEndSession: boolean(),
    subjectType: text(),
    scopes: list(),
    clientCredentialsScopes: list(),
    userId: text().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: moment(),
    updatedAt: moment(),
    name: text(),
    uri: text(),
    icon: text(),
    contacts: list(),
    tos: text(),
    policy: text(),
    softwareId: text(),
    softwareVersion: text(),
    softwareStatement: text(),
    redirectUris: list().notNull(),
    postLogoutRedirectUris: list(),
    backchannelLogoutUri: text(),
    backchannelLogoutSessionRequired: boolean(),
    tokenEndpointAuthMethod: text(),
    applicationType: text(),
    jwks: text(),
    jwksUri: text(),
    grantTypes: list(),
    responseTypes: list(),
    requirePKCE: boolean('require_pkce'),
    dpopBoundAccessTokens: boolean(),
    referenceId: text(),
    metadata: jsonb(),
  },
  (table) => [index().on(table.userId)],
)

const clientId = () =>
  text()
    .notNull()
    .references(() => oauthClient.clientId, { onDelete: 'cascade' })

export const oauthResource = pgTable('oauth_resource', {
  id: id(),
  identifier: text().notNull().unique(),
  name: text().notNull(),
  accessTokenTtl: integer(),
  refreshTokenTtl: integer(),
  signingAlgorithm: text(),
  signingKeyId: text(),
  allowedScopes: list(),
  customClaims: jsonb(),
  dpopBoundAccessTokensRequired: boolean(),
  disabled: boolean(),
  createdAt: moment(),
  updatedAt: moment(),
  policyVersion: integer(),
  metadata: jsonb(),
})

export const oauthClientResource = pgTable(
  'oauth_client_resource',
  {
    id: id(),
    clientId: clientId(),
    resourceId: text()
      .notNull()
      .references(() => oauthResource.identifier, { onDelete: 'cascade' }),
    metadata: jsonb(),
    createdAt: moment(),
  },
  (table) => [index().on(table.clientId), index().on(table.resourceId)],
)

const describeGrant = () => ({
  clientId: clientId(),
  userId: text().references(() => user.id, { onDelete: 'cascade' }),
  referenceId: text(),
  resources: list(),
  requestedUserInfoClaims: list(),
  scopes: list().notNull(),
  createdAt: moment().notNull(),
})

const describeToken = () => ({
  ...describeGrant(),
  token: text().notNull().unique(),
  sessionId: text().references(() => session.id, { onDelete: 'set null' }),
  authorizationCodeId: text(),
  expiresAt: moment().notNull(),
  revoked: moment(),
  confirmation: jsonb(),
})

export const oauthRefreshToken = pgTable(
  'oauth_refresh_token',
  {
    id: id(),
    ...describeToken(),
    rotatedAt: moment(),
    rotationReplayResponse: text(),
    rotationReplayExpiresAt: moment(),
    authTime: moment(),
  },
  (table) => [
    index().on(table.clientId),
    index().on(table.sessionId),
    index().on(table.userId),
    index().on(table.authorizationCodeId),
  ],
)

export const oauthAccessToken = pgTable(
  'oauth_access_token',
  {
    id: id(),
    ...describeToken(),
    refreshId: text().references(() => oauthRefreshToken.id, { onDelete: 'cascade' }),
  },
  (table) => [
    index().on(table.clientId),
    index().on(table.sessionId),
    index().on(table.userId),
    index().on(table.authorizationCodeId),
    index().on(table.refreshId),
  ],
)

export const oauthConsent = pgTable(
  'oauth_consent',
  { id: id(), ...describeGrant(), updatedAt: moment().notNull() },
  (table) => [index().on(table.clientId), index().on(table.userId)],
)

export const oauthClientAssertion = pgTable('oauth_client_assertion', {
  id: id(),
  expiresAt: moment().notNull(),
})
