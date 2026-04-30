import { db, challengesTable, dailyLogsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { todayInTimezone, diffDaysInclusive } from "./dates";
import type { Challenge, DailyLog } from "@workspace/db";
import type { User } from "@workspace/db";
import { fetchLeetcodeStats } from "./leetcode";
import { fetchGithubActivityForDate } from "./github";

export type LogStatus = "pending" | "complete" | "saved" | "failed" | "paused";

export class ChallengePausedError extends Error {
  constructor() {
    super("Challenge is paused");
    this.name = "ChallengePausedError";
  }
}

export async function getActiveChallenge(
  userId: number,
): Promise<Challenge | null> {
  const [challenge] = await db
    .select()
    .from(challengesTable)
    .where(
      and(
        eq(challengesTable.userId, userId),
        eq(challengesTable.active, true),
      ),
    );
  return challenge ?? null;
}

export function dayIndexFor(challenge: Challenge, isoDate: string): number {
  return diffDaysInclusive(challenge.startDate, isoDate);
}

export function isWithinChallenge(
  challenge: Challenge,
  isoDate: string,
): boolean {
  return isoDate >= challenge.startDate && isoDate <= challenge.endDate;
}

export function evaluateStatus(
  challenge: Challenge,
  log: Pick<DailyLog, "problemsSolved" | "commits" | "projectProof">,
  isToday: boolean,
): LogStatus {
  const meetsFull =
    log.problemsSolved >= challenge.dailyProblems &&
    log.commits >= challenge.dailyCommits &&
    (!challenge.requireProjectProof ||
      (log.projectProof != null && log.projectProof.trim().length > 0));
  if (meetsFull) return "complete";
  const meetsMvd =
    log.problemsSolved >= challenge.mvdProblems &&
    log.commits >= challenge.mvdCommits;
  if (meetsMvd) return "saved";
  if (isToday) return "pending";
  return "failed";
}

export async function ensureLogExists(
  challenge: Challenge,
  isoDate: string,
): Promise<DailyLog> {
  const [existing] = await db
    .select()
    .from(dailyLogsTable)
    .where(
      and(
        eq(dailyLogsTable.challengeId, challenge.id),
        eq(dailyLogsTable.date, isoDate),
      ),
    );
  if (existing) return existing;
  const dayIndex = dayIndexFor(challenge, isoDate);
  const initialStatus: LogStatus =
    challenge.status === "paused" ? "paused" : "pending";
  const [created] = await db
    .insert(dailyLogsTable)
    .values({
      challengeId: challenge.id,
      date: isoDate,
      dayIndex,
      status: initialStatus,
    })
    .returning();
  if (!created) throw new Error("Failed to create daily log");
  return created;
}

// Sync today's stats from external APIs and re-evaluate status.
// Captures a per-day baseline of LeetCode totals on first sync so we can
// count problems solved today (even though LeetCode only exposes lifetime totals).
export async function syncDailyLog(
  user: User,
  challenge: Challenge,
  isoDate: string,
): Promise<DailyLog> {
  if (challenge.status === "paused") {
    throw new ChallengePausedError();
  }
  const log = await ensureLogExists(challenge, isoDate);
  const isToday = isoDate === todayInTimezone(user.timezone);

  const lc = await fetchLeetcodeStats(user.leetcodeUsername ?? "");
  const gh = await fetchGithubActivityForDate(
    user.githubUsername ?? "",
    isoDate,
  );

  let baselineTotal = log.leetcodeBaseline;
  let baselineEasy = log.leetcodeBaselineEasy;
  let baselineMedium = log.leetcodeBaselineMedium;
  let baselineHard = log.leetcodeBaselineHard;
  let problemsSolved = log.problemsSolved;
  let easyCount = log.easyCount;
  let mediumCount = log.mediumCount;
  let hardCount = log.hardCount;

  if (lc.ok) {
    if (log.lastSyncedAt == null) {
      // First sync today — set baseline; today's solved count is 0 from baseline.
      baselineTotal = lc.totalSolved;
      baselineEasy = lc.easySolved;
      baselineMedium = lc.mediumSolved;
      baselineHard = lc.hardSolved;
    }
    problemsSolved = Math.max(0, lc.totalSolved - baselineTotal);
    easyCount = Math.max(0, lc.easySolved - baselineEasy);
    mediumCount = Math.max(0, lc.mediumSolved - baselineMedium);
    hardCount = Math.max(0, lc.hardSolved - baselineHard);
  }

  const commits = gh.ok ? gh.commitsToday : log.commits;
  const reposTouched = gh.ok ? gh.reposTouchedToday : log.reposTouched;

  const status = evaluateStatus(
    challenge,
    {
      problemsSolved,
      commits,
      projectProof: log.projectProof,
    },
    isToday,
  );

  const [updated] = await db
    .update(dailyLogsTable)
    .set({
      problemsSolved,
      easyCount,
      mediumCount,
      hardCount,
      leetcodeBaseline: baselineTotal,
      leetcodeBaselineEasy: baselineEasy,
      leetcodeBaselineMedium: baselineMedium,
      leetcodeBaselineHard: baselineHard,
      commits,
      reposTouched,
      status,
      lastSyncedAt: new Date(),
    })
    .where(eq(dailyLogsTable.id, log.id))
    .returning();
  if (!updated) throw new Error("Failed to update daily log");
  return updated;
}

export function logToWire(log: DailyLog) {
  return {
    id: log.id,
    date: log.date,
    dayIndex: log.dayIndex,
    problemsSolved: log.problemsSolved,
    easyCount: log.easyCount,
    mediumCount: log.mediumCount,
    hardCount: log.hardCount,
    commits: log.commits,
    reposTouched: log.reposTouched,
    projectProof: log.projectProof,
    reflection: log.reflection,
    status: log.status as LogStatus,
    lastSyncedAt: log.lastSyncedAt
      ? log.lastSyncedAt.toISOString()
      : null,
  };
}

export function challengeToWire(challenge: Challenge, todayIso: string) {
  return {
    id: challenge.id,
    title: challenge.title,
    startDate: challenge.startDate,
    endDate: challenge.endDate,
    durationDays: challenge.durationDays,
    focusAreas: challenge.focusAreas,
    dailyProblems: challenge.dailyProblems,
    dailyCommits: challenge.dailyCommits,
    requireProjectProof: challenge.requireProjectProof,
    mvdProblems: challenge.mvdProblems,
    mvdCommits: challenge.mvdCommits,
    currentDayIndex: Math.max(
      1,
      Math.min(challenge.durationDays, dayIndexFor(challenge, todayIso)),
    ),
    status: challenge.status as
      | "active"
      | "paused"
      | "cancelled"
      | "completed",
    pausedAt: challenge.pausedAt,
    pauseReason: challenge.pauseReason,
    totalPauseDays: challenge.totalPauseDays,
  };
}
