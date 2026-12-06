import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  eventDate: text("event_date").notNull(),
  eventCode: text("event_code").notNull().unique(),
  pinHash: text("pin_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chandloEntries = pgTable("chandlo_entries", {
  id: uuid("id").primaryKey(), // Client-generated UUID for idempotent offline sync
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  guestName: text("guest_name").notNull(),
  villageOrCity: text("village_or_city").notNull(),
  side: text("side").notNull().default("common"), // 'bride' | 'groom' | 'common'
  amount: integer("amount").notNull(),
  paymentMode: text("payment_mode").notNull().default("cash"), // 'cash' | 'upi' | 'envelope'
  phone: text("phone"),
  note: text("note"),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const entryAuditLogs = pgTable("entry_audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  entryId: uuid("entry_id")
    .notNull()
    .references(() => chandloEntries.id, { onDelete: "cascade" }),
  action: text("action").notNull(), // 'create' | 'update' | 'delete'
  previousData: jsonb("previous_data"),
  changedAt: timestamp("changed_at").defaultNow().notNull(),
});

export type EventRecord = typeof events.$inferSelect;
export type ChandloEntry = typeof chandloEntries.$inferSelect;
