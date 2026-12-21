import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  date,
  primaryKey,
  uniqueIndex,
  jsonb,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
const id = () => uuid().defaultRandom().primaryKey()
const time = () => timestamp({ withTimezone: true })
const dates = () => ({
  createdAt: time().defaultNow().notNull(),
  updatedAt: time().defaultNow().notNull(),
})
export const user = pgTable('users', {
  id: id(),
  name: text().notNull(),
  email: text().unique().notNull(),
  emailVerified: boolean().default(false).notNull(),
  image: text(),
  ...dates(),
})
const owner = () =>
  uuid()
    .notNull()
    .references(() => user.id)
export const session = pgTable('sessions', {
  id: id(),
  userId: owner(),
  token: text().unique().notNull(),
  expiresAt: time().notNull(),
  ipAddress: text(),
  userAgent: text(),
  ...dates(),
})
export const account = pgTable('accounts', {
  id: id(),
  userId: owner(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: time(),
  refreshTokenExpiresAt: time(),
  scope: text(),
  password: text(),
  ...dates(),
})
export const verification = pgTable('verifications', {
  id: id(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: time().notNull(),
  ...dates(),
})
export const staff = pgTable(
  'staff',
  { userId: owner().primaryKey(), active: boolean().notNull().default(true), enrolUntil: time() },
  (t) => [
    uniqueIndex('one_editor')
      .on(t.active)
      .where(sql`${t.active}`),
  ],
)
export const jobs = pgTable('jobs', {
  id: id(),
  operation: text().unique().notNull(),
  kind: text().notNull(),
  attempts: integer().notNull().default(0),
  due: time().defaultNow().notNull(),
  lease: uuid(),
  done: time(),
  failure: text(),
})
export const locations = pgTable('locations', { id: id(), name: text().unique().notNull() })
export const animals = pgTable('animals', {
  id: id(),
  locationId: uuid()
    .notNull()
    .references(() => locations.id),
  name: text(),
  sex: text().notNull(),
  birth: date(),
  needs: text().array().notNull().default([]),
  listed: boolean().notNull().default(false),
  available: boolean().notNull().default(false),
  memorial: boolean().notNull().default(false),
})
export const profiles = pgTable(
  'profiles',
  {
    id: id(),
    animalId: uuid()
      .notNull()
      .references(() => animals.id),
    author: owner(),
    story: text().notNull(),
    photo: text(),
    alt: text(),
    rights: boolean().notNull().default(false),
    languages: jsonb(),
    publishedAt: time(),
    current: boolean().default(false).notNull(),
  },
  (t) => [
    uniqueIndex('current_profile')
      .on(t.animalId)
      .where(sql`${t.current}`),
  ],
)
export const favourites = pgTable(
  'favourites',
  {
    userId: owner(),
    animalId: uuid()
      .notNull()
      .references(() => animals.id),
  },
  (t) => [primaryKey({ columns: [t.userId, t.animalId] })],
)

const sessionRef = () =>
  uuid()
    .notNull()
    .references(() => session.id, { onDelete: 'cascade' })
export const passkeys = pgTable('passkeys', {
  id: text().primaryKey(),
  userId: owner(),
  publicKey: text().unique().notNull(),
  counter: integer().notNull(),
  created: time().notNull().defaultNow(),
  revoked: time(),
})
export const enrolments = pgTable('enrolments', {
  session: sessionRef().primaryKey(),
  expires: time().notNull(),
  approvedBy: text().references(() => passkeys.id),
})
export const challenges = pgTable('challenges', {
  session: sessionRef().primaryKey(),
  challenge: text().notNull(),
  registration: boolean().notNull(),
  expires: time().notNull(),
})
export const elevated = pgTable('elevated', {
  session: sessionRef().primaryKey(),
  credential: text()
    .notNull()
    .references(() => passkeys.id),
  verified: time().notNull().defaultNow(),
})
export const throttle = pgTable('throttle', {
  key: text().primaryKey(),
  hits: integer().notNull(),
  expires: time().notNull(),
})
export const audit = pgTable('audit', {
  id: id(),
  actor: owner(),
  action: text().notNull(),
  target: text().notNull(),
  at: time().defaultNow().notNull(),
  request: uuid().notNull(),
})

export const assets = pgTable('profile_assets', {
  id: id(),
  author: owner(),
  animal: uuid().notNull(),
  checksum: text().notNull(),
  created: time().notNull().defaultNow(),
})
export const drafts = pgTable('profile_drafts', {
  animal: uuid().primaryKey(),
  author: owner(),
  base: uuid().references(() => profiles.id),
  version: uuid().notNull().defaultRandom(),
  content: jsonb().notNull(),
  asset: uuid().references(() => assets.id),
  approval: uuid().unique(),
  review: jsonb(),
  updated: time().notNull().defaultNow(),
})
export const publications = pgTable('profile_publications', {
  operation: uuid().primaryKey(),
  revision: uuid()
    .unique()
    .notNull()
    .references(() => profiles.id),
  previous: uuid().references(() => profiles.id),
  asset: uuid()
    .notNull()
    .references(() => assets.id),
  content: jsonb().notNull(),
  review: jsonb().notNull(),
  request: uuid().notNull(),
})
