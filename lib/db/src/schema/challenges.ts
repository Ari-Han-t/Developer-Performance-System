import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  date,
  timestamp,
} from "drizzle-orm/pg-core";

export const challengesTable = pgTable("challenges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  durationDays: integer("duration_days").notNull(),
  focusAreas: text("focus_areas").array().notNull().default([]),
  dailyProblems: integer("daily_problems").notNull().default(5),
  dailyCommits: integer("daily_commits").notNull().default(2),
  requireProjectProof: boolean("require_project_proof")
    .notNull()
    .default(true),
  mvdProblems: integer("mvd_problems").notNull().default(2),
  mvdCommits: integer("mvd_commits").notNull().default(1),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Challenge = typeof challengesTable.$inferSelect;
export type InsertChallenge = typeof challengesTable.$inferInsert;
