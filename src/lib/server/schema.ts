import {
  index,
  pgTable,
  check,
  customType,
  uuid,
  text,
  timestamp,
  integer,
  numeric,
  bigint,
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
  websiteLocale: text(),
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
export const profileOptions = pgTable(
  'profile_options',
  {
    id: id(),
    field: text().notNull(),
    key: text().notNull(),
    value: text().notNull(),
  },
  (t) => [uniqueIndex('profile_options_field_key').on(t.field, t.key)],
)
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
  summary: text(),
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
  restoredFrom: uuid().references(() => profiles.id),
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
  restoredFrom: uuid().references(() => profiles.id),
  draftVersion: uuid().unique(),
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

export const campaigns = pgTable('campaigns', {
  revision: uuid(),
  closedAt: time(),
  released: time(),
  id: id(),
  slug: text().unique().notNull(),
  title: text().notNull(),
  purpose: text().notNull(),
  target: integer().notNull(),
  closes: time().notNull(),
  open: boolean().default(false).notNull(),
})
export const orders = pgTable('payment_orders', {
  currency: text().notNull().default('CHF'),
  receiptEmail: text(),
  campaignVersion: uuid(),
  id: id(),
  request: uuid().unique().notNull(),
  payer: uuid().references(() => user.id),
  animal: uuid().references(() => animals.id),
  campaign: uuid().references(() => campaigns.id),
  method: text().notNull(),
  rappen: integer().notNull(),
  status: text().notNull().default('pending'),
  created: time().defaultNow().notNull(),
  locale: text().notNull(),
})
const orderRef = () =>
  uuid()
    .notNull()
    .references(() => orders.id)
export const mandates = pgTable('mandates', {
  nextAmount: integer(),
  contract: orderRef().primaryKey(),
  state: text().notNull(),
  anchor: time().notNull(),
  due: time().notNull(),
  period: integer().notNull(),
  failure: time(),
  cancelled: time(),
  stopKind: text(),
  confirmed: time(),
})
export const paymentBindings = pgTable(
  'payment_bindings',
  {
    intent: uuid('intent')
      .primaryKey()
      .references(() => orders.id),
    method: text('method').notNull(),
    account: text('account').notNull(),
    agreement: text('agreement').notNull(),
  },
  (t) => [uniqueIndex('provider_agreement').on(t.method, t.account, t.agreement)],
)
export const providerEvents = pgTable('local_provider_events', {
  id: uuid().primaryKey(),
  reference: text().notNull(),
  intent: uuid().notNull(),
  method: text().notNull(),
  account: text().notNull(),
  currency: text().notNull(),
  amount: integer().notNull(),
  kind: text().notNull(),
  period: integer().notNull(),
  occurred: time().notNull(),
  processed: time(),
  result: text(),
})
export const ecbRates = pgTable('ecb_rates', {
  day: date().primaryKey(),
  rate: numeric({ precision: 10, scale: 6 }).notNull(),
})
export const entries = pgTable('ledger', {
  rateDay: date().references(() => ecbRates.day),
  reportingChf: bigint({ mode: 'number' }),
  id: id(),
  event: uuid()
    .notNull()
    .unique()
    .references(() => providerEvents.id),
  reference: text().notNull().unique(),
  intent: orderRef(),
  period: integer().notNull(),
  amount: integer().notNull(),
  currency: text().notNull(),
  booked: time().defaultNow().notNull(),
  accepted: boolean().notNull(),
})
export const coverage = pgTable(
  'coverage',
  {
    contract: orderRef(),
    period: integer().notNull(),
    entry: uuid()
      .notNull()
      .references(() => entries.id),
    starts: time().notNull(),
    ends: time().notNull(),
  },
  (t) => [primaryKey({ columns: [t.contract, t.period] })],
)
export const exceptions = pgTable('payment_cases', {
  id: id(),
  event: uuid()
    .notNull()
    .unique()
    .references(() => providerEvents.id),
  reason: text().notNull(),
  created: time().notNull().defaultNow(),
  checked: time(),
})
export const notices = pgTable('notices', {
  renewalDue: time(),
  id: id(),
  operation: text().unique().notNull(),
  recipient: uuid().references(() => user.id),
  purpose: text().notNull(),
  target: uuid().notNull(),
  state: text().notNull().default('queued'),
  created: time().notNull().defaultNow(),
})

export const preferences = pgTable('preferences', {
  member: owner().primaryKey(),
  shared: boolean().default(true).notNull(),
  personal: boolean().default(true).notNull(),
  answers: boolean().default(true).notNull(),
  locale: text().notNull(),
  version: uuid().defaultRandom().notNull(),
})
export const updates = pgTable('supporter_updates', {
  correctionOf: uuid().unique(),
  discarded: time(),
  edited: time(),
  baseline: jsonb(),
  id: id(),
  animal: uuid()
    .notNull()
    .references(() => animals.id),
  author: owner(),
  recipient: uuid().references(() => user.id),
  content: jsonb().notNull(),
  photo: uuid(),
  video: uuid().unique(),
  videoChecksum: text(),
  playback: uuid(),
  duration: integer(),
  bytes: integer(),
  rejected: boolean().notNull().default(false),
  checksum: text(),
  version: uuid().notNull().defaultRandom(),
  approval: uuid().unique(),
  review: jsonb(),
  published: time(),
  created: time().notNull().defaultNow(),
})

export const taskNotes = pgTable('editor_task_notes', {
  id: id(),
  task: uuid()
    .notNull()
    .references(() => updates.id),
  author: owner(),
  body: text().notNull(),
  created: time().notNull().defaultNow(),
})

export const settlementReports = pgTable('settlement_reports', {
  eurProvider: text().notNull().default('0'),
  eurBooked: text().notNull().default('0'),
  day: date().primaryKey(),
  checked: time().notNull(),
  provider: text().notNull(),
  booked: text().notNull(),
  issues: jsonb().notNull(),
})

export const gifts = pgTable('gifts', {
  design: text().notNull().default('cute'),
  contract: orderRef().primaryKey(),
  startDay: date().notNull(),
  endDay: date().notNull(),
  months: integer().notNull(),
  sender: text().notNull(),
  recipient: text().notNull(),
  message: text().notNull(),
  email: text(),
  issued: time(),
  generation: uuid().defaultRandom().notNull(),
  digest: text().unique(),
  delivery: text().default('pending').notNull(),
  beneficiary: uuid().references(() => user.id),
  claimed: time(),
})

export const farewells = pgTable('farewells', {
  animal: uuid()
    .primaryKey()
    .references(() => animals.id),
  actor: owner(),
  recorded: time().notNull().defaultNow(),
  died: date().notNull(),
})
export const followups = pgTable(
  'followups',
  {
    id: id(),
    animal: uuid()
      .notNull()
      .references(() => farewells.animal),
    contract: orderRef(),
    kind: text().notNull(),
    contact: text(),
    resolution: text(),
    actor: uuid().references(() => user.id),
    completed: time(),
  },
  (t) => [uniqueIndex('followup_once').on(t.contract, t.kind)],
)

export const memorials = pgTable(
  'memorials',
  {
    discarded: time(),
    version: id(),
    animal: uuid()
      .notNull()
      .references(() => farewells.animal),
    author: owner(),
    created: time().notNull().defaultNow(),
    previous: uuid(),
    content: jsonb().notNull(),
    photo: uuid(),
    review: jsonb(),
    approval: uuid().unique(),
    published: time(),
  },
  (t) => [
    uniqueIndex('one_memorial')
      .on(t.animal)
      .where(sql`${t.published} is not null`),
  ],
)

export const pendingContacts = pgTable('pending_contacts', {
  id: id(),
  owner: owner(),
  proof: text().notNull(),
  topic: integer().notNull(),
  locale: text().notNull(),
  body: text().notNull(),
  expires: time().notNull(),
})
export const questions = pgTable(
  'questions',
  {
    id: id(),
    contactTopic: integer(),
    certificateYear: integer(),
    readVersion: uuid(),
    animal: uuid().references(() => animals.id),
    asker: owner(),
    locale: text().notNull(),
    version: uuid().defaultRandom().notNull(),
    created: time().notNull().defaultNow(),
    updated: time().notNull().defaultNow(),
    closed: time(),
    closedBy: uuid().references(() => user.id),
  },
  (t) => [
    check(
      'certificate_question',
      sql`${t.certificateYear} is null or (${t.contactTopic} is not distinct from 5 and ${t.certificateYear} between 1900 and 9999)`,
    ),
    check(
      'question_origin',
      sql`(${t.animal} is not null and ${t.contactTopic} is null) or (${t.animal} is null and ${t.contactTopic} is not null and ${t.contactTopic} between 3 and 5)`,
    ),
  ],
)
export const messages = pgTable('question_messages', {
  id: uuid().primaryKey(),
  question: uuid()
    .notNull()
    .references(() => questions.id),
  author: owner(),
  answer: boolean().notNull(),
  body: text().notNull(),
  sent: time().notNull().defaultNow(),
})

export const messageEdits = pgTable(
  'question_message_edits',
  {
    id: uuid().primaryKey().defaultRandom(),
    message: uuid()
      .notNull()
      .references(() => messages.id),
    previous: text().notNull(),
    edited: time().notNull().defaultNow(),
  },
  (t) => [index('message_edit_history').on(t.message, t.edited)],
)

export const answerReviews = pgTable('answer_reviews', {
  edited: time(),
  question: uuid()
    .primaryKey()
    .references(() => questions.id),
  version: uuid().notNull(),
  editor: owner(),
  recipient: owner(),
  address: text().notNull(),
  body: text().notNull(),
  approval: uuid().unique().defaultRandom().notNull(),
})
export const stories = pgTable('story_revisions', {
  discarded: time(),
  restoredFrom: uuid(),
  campaign: uuid().references(() => campaigns.id),
  version: id(),
  entry: uuid().notNull(),
  previous: uuid(),
  author: owner(),
  content: jsonb().notNull(),
  photo: uuid(),
  checksum: text(),
  approval: uuid().unique(),
  review: jsonb(),
  created: time().notNull().defaultNow(),
  published: time(),
})

export const campaignRevisions = pgTable('campaign_revisions', {
  discarded: time(),
  restoredFrom: uuid(),
  version: id(),
  campaign: uuid()
    .notNull()
    .references(() => campaigns.id),
  previous: uuid(),
  author: owner(),
  content: jsonb().notNull(),
  target: integer().notNull(),
  closes: time().notNull(),
  photo: uuid(),
  checksum: text(),
  approval: uuid().unique(),
  review: jsonb(),
  created: time().notNull().defaultNow(),
  published: time(),
})

export const editorialDispatch = pgTable('editorial_dispatch', {
  id: id(),
  notice: uuid()
    .notNull()
    .references(() => notices.id),
  state: text().notNull(),
  at: time(),
})

export const pageRevisions = pgTable('page_revisions', {
  version: id(),
  section: text().notNull(),
  author: owner(),
  previous: uuid(),
  base: uuid(),
  content: jsonb().notNull(),
  language: text().notNull(),
  created: time().notNull().defaultNow(),
  approval: uuid().unique(),
  published: time(),
  discarded: time(),
})

export const editorialSuggestions = pgTable('editorial_suggestions', {
  photoSet: text().unique(),
  coat: text(),
  id: id(),
  actor: owner(),
  target: text().notNull(),
  version: uuid(),
  language: text().notNull(),
  model: text().notNull(),
  inputTokens: integer(),
  outputTokens: integer(),
  state: text().notNull(),
  created: time().notNull().defaultNow(),
})

export const transfers = pgTable('editor_transfers', {
  client: uuid().primaryKey(),
  author: owner(),
  device: uuid().notNull(),
  manifest: jsonb().notNull(),
  parts: jsonb().notNull(),
  draft: uuid()
    .unique()
    .references(() => updates.id),
  updated: time().notNull().defaultNow(),
})

export const instagramAccount = pgTable('instagram_account', {
  handle: text().primaryKey(),
  activated: time().notNull(),
  synced: time(),
  denied: boolean().default(false).notNull(),
  cursor: text(),
})
export const instagramPosts = pgTable('instagram_posts', {
  source: text().primaryKey(),
  handle: text()
    .notNull()
    .references(() => instagramAccount.handle),
  posted: time().notNull(),
  kind: text().notNull(),
  caption: text().notNull(),
  media: text().array().notNull(),
  closed: time(),
  reviewer: uuid().references(() => user.id),
})
export const instagramTargets = pgTable(
  'instagram_targets',
  {
    draft: uuid().primaryKey(),
    source: text()
      .notNull()
      .references(() => instagramPosts.source),
    animal: uuid()
      .notNull()
      .references(() => animals.id),
    destination: text().notNull(),
    position: integer().notNull(),
  },
  (t) => [uniqueIndex('instagram_assignment').on(t.source, t.animal, t.destination)],
)
export const instagramAliases = pgTable(
  'instagram_aliases',
  {
    animal: uuid()
      .notNull()
      .references(() => animals.id),
    alias: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.animal, t.alias] })],
)

export const editorChats = pgTable(
  'editor_chats',
  {
    id: id(),
    author: owner(),
    revision: integer().notNull(),
    state: jsonb().notNull(),
    updated: time().defaultNow().notNull(),
  },
  (t) => [uniqueIndex('editor_chats_author_updated').on(t.author, t.updated, t.id)],
)

export const withdrawals = pgTable('kai_withdrawals', {
  kind: text().notNull(),
  version: uuid().primaryKey(),
  actor: owner(),
  reason: text().notNull(),
  withdrawn: time().notNull().defaultNow(),
})
export const providerCases = pgTable('kai_provider_cases', {
  source: uuid().primaryKey(),
  ticket: text().notNull().unique(),
  expected: integer(),
  actor: owner(),
  opened: time().notNull().defaultNow(),
  outcome: text(),
  evidence: uuid()
    .unique()
    .references(() => providerEvents.id),
  reviewer: uuid().references(() => user.id),
  settled: time(),
})

export const instagramConnection = pgTable('kai_instagram', {
  handle: text().primaryKey(),
  remote: text().notNull(),
  activated: time().notNull().defaultNow(),
  synced: time(),
  cursor: text(),
  denied: boolean().notNull().default(false),
  started: time(),
})
export const compositions = pgTable('kai_compositions', {
  id: id(),
  actor: owner(),
  previous: uuid(),
  selection: jsonb().notNull(),
  created: time().notNull().defaultNow(),
  published: time(),
})
export const optionChanges = pgTable('kai_options', {
  id: id(),
  actor: owner(),
  field: text().notNull(),
  key: text().notNull(),
  prior: text().notNull(),
  replacement: text(),
  operation: text().notNull(),
  affected: jsonb().notNull(),
  created: time().notNull().defaultNow(),
})

// Direct arrangements recorded by the association never produce payment orders.
export const directDonors = pgTable('direct_donors', {
  id: id(),
  version: uuid().notNull().defaultRandom(),
  email: text().notNull().unique(),
  name: text().notNull(),
  language: text().notNull(),
  address: text().notNull(),
  phone: text().notNull(),
  history: jsonb().notNull(),
  delivery: text().notNull().default('draft'),
  sent: time(),
  member: uuid()
    .unique()
    .references(() => user.id),
  accepted: time(),
  ...dates(),
})
export const directSponsorships = pgTable(
  'direct_sponsorships',
  {
    online: uuid()
      .unique()
      .references(() => orders.id),
    switched: time(),
    donor: uuid()
      .notNull()
      .references(() => directDonors.id, { onDelete: 'cascade' }),
    animal: uuid()
      .notNull()
      .references(() => animals.id),
    starts: date().notNull(),
    ends: date(),
    amount: integer().notNull(),
  },
  (t) => [primaryKey({ columns: [t.donor, t.animal] })],
)

export const sponsorNames = pgTable(
  'sponsor_names',
  {
    person: owner(),
    animal: uuid()
      .notNull()
      .references(() => animals.id),
    display: text().notNull(),
    pending: uuid().references(() => orders.id),
    consented: time().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.person, t.animal] })],
)

export const invitationAttempts = pgTable('invitation_attempts', {
  id: id(),
  donor: uuid().references(() => directDonors.id, { onDelete: 'set null' }),
  version: uuid().notNull().unique(),
  started: time().notNull().defaultNow(),
  outcome: text().notNull().default('pending'),
  finished: time(),
})

export const certificateUploads = pgTable(
  'certificate_uploads',
  {
    id: id(),
    member: owner(),
    year: integer().notNull(),
    pdf: customType<{ data: Buffer }>({ dataType: () => 'bytea' })().notNull(),
    actor: owner(),
    created: time().defaultNow().notNull(),
  },
  (t) => [uniqueIndex('certificate_member_year').on(t.member, t.year)],
)
