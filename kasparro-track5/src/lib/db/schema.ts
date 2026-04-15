import { pgTable, uuid, text, integer, real, boolean, timestamp } from 'drizzle-orm/pg-core'

// ─── Auth tables (NextAuth v5) ────────────────────────────────────────────────

export const users = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').unique(),
  emailVerified: timestamp('email_verified'),
  image: text('image'),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const accounts = pgTable('account', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('provider_account_id').notNull(),
  refreshToken: text('refresh_token'),
  accessToken: text('access_token'),
  expiresAt: integer('expires_at'),
  tokenType: text('token_type'),
  scope: text('scope'),
  idToken: text('id_token'),
  sessionState: text('session_state'),
})

export const verificationTokens = pgTable('verificationToken', {
  identifier: text('identifier').notNull(),
  token: text('token').notNull(),
  expires: timestamp('expires').notNull(),
})

export const passwordResetTokens = pgTable('password_reset_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  used: boolean('used').default(false),
})

// ─── Diagnostic tables ────────────────────────────────────────────────────────

export const diagnosticSessions = pgTable('diagnostic_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  storeUrl: text('store_url').notNull(),
  catalogHash: text('catalog_hash').notNull(),
  status: text('status').notNull().default('pending'),
  eligibilityScore: integer('eligibility_score'),
  gapsFound: integer('gaps_found'),
  totalQueries: integer('total_queries'),
  inclusionVolatility: real('inclusion_volatility'),
  revenueExposureLow: integer('revenue_exposure_low'),
  revenueExposureHigh: integer('revenue_exposure_high'),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow(),
})

export const gapResults = pgTable('gap_results', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => diagnosticSessions.id, { onDelete: 'cascade' }),
  queryText: text('query_text').notNull(),
  queryType: text('query_type').notNull(),
  claudeAnswer: text('claude_answer').notNull(),
  confidence: real('confidence').notNull(),
  gapFound: boolean('gap_found').notNull(),
  gapDescription: text('gap_description'),
  impact: text('impact'),
  category: text('category'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const actionItems = pgTable('action_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => diagnosticSessions.id, { onDelete: 'cascade' }),
  gapResultId: uuid('gap_result_id').references(() => gapResults.id),
  priority: integer('priority').notNull(),
  category: text('category').notNull(),
  problem: text('problem').notNull(),
  suggestedFix: text('suggested_fix').notNull(),
  impact: text('impact').notNull(),
  scoreDeltaEstimate: integer('score_delta_estimate').notNull(),
})
