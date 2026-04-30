import { Router, type IRouter } from "express";
import { db, dailyLogsTable } from "@workspace/db";
import { and, eq, desc, lte } from "drizzle-orm";
import {
  GetDashboardSummaryResponse,
  GetStreakInfoResponse,
  GetCalendarHeatmapResponse,
  GetWeeklyTrendResponse,
  GetDifficultyMixResponse,
  GetProofFeedResponse,
} from "@workspace/api-zod";
import { getOrCreateUser } from "../lib/user";
import {
  addDaysToDate,
  hoursLeftInDay,
  todayInTimezone,
} from "../lib/dates";
import {
  dayIndexFor,
  ensureLogExists,
  getActiveChallenge,
} from "../lib/dailyLog";
import type { DailyLog } from "@workspace/db";

const router: IRouter = Router();

function intensityFor(
  status: string,
  problems: number,
  commits: number,
): number {
  if (status === "failed") return 0;
  if (status === "pending") return 0;
  if (status === "paused") return 1;
  if (status === "saved") return 2;
  // complete
  const score = problems + commits;
  if (score >= 10) return 4;
  if (score >= 6) return 3;
  return 2;
}

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id));
  let daysCompleted = 0;
  let daysSaved = 0;
  let daysFailed = 0;
  let daysPaused = 0;
  let totalProblems = 0;
  let totalCommits = 0;
  for (const log of logs) {
    if (log.status === "complete") daysCompleted += 1;
    else if (log.status === "saved") daysSaved += 1;
    else if (log.status === "failed") daysFailed += 1;
    else if (log.status === "paused") daysPaused += 1;
    totalProblems += log.problemsSolved;
    totalCommits += log.commits;
  }
  const currentDayIndex = Math.max(
    1,
    Math.min(challenge.durationDays, dayIndexFor(challenge, today)),
  );
  const elapsed = Math.max(1, currentDayIndex - daysPaused);
  const completionPercent = (daysCompleted / challenge.durationDays) * 100;
  res.json(
    GetDashboardSummaryResponse.parse({
      challengeTitle: challenge.title,
      currentDayIndex,
      totalDays: challenge.durationDays,
      daysCompleted,
      daysSaved,
      daysFailed,
      daysPaused,
      completionPercent,
      totalProblemsSolved: totalProblems,
      totalCommits,
      averageProblemsPerDay: totalProblems / elapsed,
    }),
  );
});

router.get("/dashboard/streak", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  await ensureLogExists(challenge, today);
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id))
    .orderBy(dailyLogsTable.date);
  const byDate = new Map<string, DailyLog>();
  for (const l of logs) byDate.set(l.date, l);
  // Current streak: walk back from today, counting complete or saved days,
  // including today only if it's currently complete or saved.
  let currentStreak = 0;
  let cursor = today;
  while (true) {
    const log = byDate.get(cursor);
    if (!log) break;
    if (log.status === "complete" || log.status === "saved") {
      currentStreak += 1;
    } else if (cursor === today && log.status === "pending") {
      // skip today silently — streak is preserved while today is unfinished
    } else if (log.status === "paused") {
      // paused days don't add to the streak but don't break it either
    } else {
      break;
    }
    cursor = addDaysToDate(cursor, -1);
    if (cursor < challenge.startDate) break;
  }
  // Longest streak across all days
  let longest = 0;
  let run = 0;
  let day = challenge.startDate;
  while (day <= today) {
    const log = byDate.get(day);
    if (log && (log.status === "complete" || log.status === "saved")) {
      run += 1;
      if (run > longest) longest = run;
    } else if (day === today && log && log.status === "pending") {
      // don't break the running streak just because today isn't done yet
    } else if (log && log.status === "paused") {
      // paused days are neutral — keep the run alive
    } else {
      run = 0;
    }
    day = addDaysToDate(day, 1);
  }
  const todayLog = byDate.get(today);
  const todayStatus = (todayLog?.status ?? "pending") as
    | "pending"
    | "complete"
    | "saved"
    | "failed"
    | "paused";
  const hoursLeft = hoursLeftInDay(user.timezone);
  const atRisk =
    challenge.status === "active" &&
    todayStatus !== "complete" &&
    todayStatus !== "saved" &&
    todayStatus !== "paused";
  res.json(
    GetStreakInfoResponse.parse({
      currentStreak,
      longestStreak: longest,
      atRisk,
      hoursLeft,
      todayStatus,
    }),
  );
});

router.get("/dashboard/heatmap", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id));
  const byDate = new Map<string, DailyLog>();
  for (const l of logs) byDate.set(l.date, l);

  const entries: {
    date: string;
    dayIndex: number;
    status: "pending" | "complete" | "saved" | "failed" | "paused";
    problemsSolved: number;
    commits: number;
    intensity: number;
  }[] = [];
  for (let i = 0; i < challenge.durationDays; i += 1) {
    const date = addDaysToDate(challenge.startDate, i);
    const log = byDate.get(date);
    let status: "pending" | "complete" | "saved" | "failed" | "paused" =
      "pending";
    if (log) {
      status = log.status as typeof status;
    } else if (date < today) {
      status = "failed";
    }
    const problems = log?.problemsSolved ?? 0;
    const commits = log?.commits ?? 0;
    entries.push({
      date,
      dayIndex: i + 1,
      status,
      problemsSolved: problems,
      commits,
      intensity: intensityFor(status, problems, commits),
    });
  }
  res.json(GetCalendarHeatmapResponse.parse(entries));
});

router.get("/dashboard/weekly-trend", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const start = addDaysToDate(today, -6);
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(
      and(
        eq(dailyLogsTable.challengeId, challenge.id),
        lte(dailyLogsTable.date, today),
      ),
    );
  const byDate = new Map<string, DailyLog>();
  for (const l of logs) byDate.set(l.date, l);
  const points: {
    date: string;
    dayLabel: string;
    problems: number;
    commits: number;
  }[] = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let i = 0; i < 7; i += 1) {
    const date = addDaysToDate(start, i);
    const log = byDate.get(date);
    const [y, m, d] = date.split("-").map(Number);
    const dt = new Date(Date.UTC(y!, (m ?? 1) - 1, d ?? 1));
    points.push({
      date,
      dayLabel: dayNames[dt.getUTCDay()] ?? date.slice(5),
      problems: log?.problemsSolved ?? 0,
      commits: log?.commits ?? 0,
    });
  }
  res.json(GetWeeklyTrendResponse.parse(points));
});

router.get("/dashboard/difficulty-mix", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id));
  let easy = 0;
  let medium = 0;
  let hard = 0;
  for (const l of logs) {
    easy += l.easyCount;
    medium += l.mediumCount;
    hard += l.hardCount;
  }
  res.json(GetDifficultyMixResponse.parse({ easy, medium, hard }));
});

router.get("/dashboard/feed", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.json([]);
    return;
  }
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id))
    .orderBy(desc(dailyLogsTable.date))
    .limit(30);
  const items = logs.map((l) => ({
    date: l.date,
    dayIndex: l.dayIndex,
    problemsSolved: l.problemsSolved,
    commits: l.commits,
    status: l.status as
      | "pending"
      | "complete"
      | "saved"
      | "failed"
      | "paused",
    projectProof: l.projectProof,
    reflection: l.reflection,
  }));
  res.json(GetProofFeedResponse.parse(items));
});

export default router;
