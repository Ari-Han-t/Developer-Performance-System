import {
  pgTable,
  serial,
  integer,
  text,
  date,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const dailyLogsTable = pgTable(
  "daily_logs",
  {
    id: serial("id").primaryKey(),
    challengeId: integer("challenge_id").notNull(),
    date: date("date").notNull(),
    dayIndex: integer("day_index").notNull(),
    problemsSolved: integer("problems_solved").notNull().default(0),
    easyCount: integer("easy_count").notNull().default(0),
    mediumCount: integer("medium_count").notNull().default(0),
    hardCount: integer("hard_count").notNull().default(0),
    leetcodeBaseline: integer("leetcode_baseline").notNull().default(0),
    leetcodeBaselineEasy: integer("leetcode_baseline_easy")
      .notNull()
      .default(0),
    leetcodeBaselineMedium: integer("leetcode_baseline_medium")
      .notNull()
      .default(0),
    leetcodeBaselineHard: integer("leetcode_baseline_hard")
      .notNull()
      .default(0),
    commits: integer("commits").notNull().default(0),
    reposTouched: integer("repos_touched").notNull().default(0),
    projectProof: text("project_proof"),
    reflection: text("reflection"),
    status: text("status").notNull().default("pending"),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("daily_logs_challenge_date").on(t.challengeId, t.date)],
);

export type DailyLog = typeof dailyLogsTable.$inferSelect;
export type InsertDailyLog = typeof dailyLogsTable.$inferInsert;
