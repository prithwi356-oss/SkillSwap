import {
  pgTable,
  uuid,
  text,
  smallint,
  integer,
  timestamp,
  pgEnum,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const levelEnum = pgEnum('offer_level', ['Beginner', 'Intermediate', 'Advanced']);
export const bookingStatusEnum = pgEnum('booking_status', ['Booked', 'Completed', 'Cancelled']);
export const ledgerTypeEnum = pgEnum('ledger_type', ['booking', 'refund', 'earning']);

export const workspaces = pgTable('workspaces', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).defaultNow().notNull(),
});

export const members = pgTable('members', {
  id: uuid('id').defaultRandom().primaryKey(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  avatarColor: text('avatar_color').notNull(),
});

export const offers = pgTable(
  'offers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    mentorId: uuid('mentor_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    level: levelEnum('level').notNull(),
    duration: smallint('duration').notNull(),
    cost: smallint('cost').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    catLevelIdx: index('offers_ws_cat_level_idx').on(table.workspaceId, table.category, table.level),
    mentorIdx: index('offers_ws_mentor_idx').on(table.workspaceId, table.mentorId),
  })
);

export const slots = pgTable(
  'slots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    startTime: timestamp('start_time', { withTimezone: true }).notNull(),
  },
  (table) => ({
    offerStartUnique: uniqueIndex('slots_offer_start_uq').on(table.offerId, table.startTime),
  })
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    code: text('code').notNull(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    slotId: uuid('slot_id')
      .notNull()
      .references(() => slots.id, { onDelete: 'cascade' }),
    learnerId: uuid('learner_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    status: bookingStatusEnum('status').notNull().default('Booked'),
    cost: smallint('cost').notNull(),
    rating: smallint('rating'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => ({
    codeWsUnique: uniqueIndex('bookings_ws_code_uq').on(table.workspaceId, table.code),
    activeSlotUnique: uniqueIndex('bookings_active_slot_uq')
      .on(table.slotId)
      .where(sql`status IN ('Booked', 'Completed')`),
    learnerStatusIdx: index('bookings_ws_learner_status_idx').on(
      table.workspaceId,
      table.learnerId,
      table.status
    ),
    offerIdx: index('bookings_ws_offer_idx').on(table.workspaceId, table.offerId),
  })
);

export const ledger = pgTable(
  'ledger',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    type: ledgerTypeEnum('type').notNull(),
    amount: integer('amount').notNull(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    offerTitle: text('offer_title').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    memberCreatedIdx: index('ledger_ws_member_created_idx').on(
      table.workspaceId,
      table.memberId,
      table.createdAt
    ),
  })
);

export const idempotencyKeys = pgTable('idempotency_keys', {
  key: text('key').primaryKey(),
  workspaceId: uuid('workspace_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  status: smallint('status').notNull(),
  response: text('response').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
