import { Router, type IRouter } from "express";
import { db, challengesTable, dailyLogsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import {
  GetActiveChallengeResponse,
  CreateChallengeBody,
  CreateChallengeResponse,
  ListChallengeTemplatesResponse,
  PauseChallengeBody,
  PauseChallengeResponse,
  ResumeChallengeResponse,
  CancelChallengeBody,
  CancelChallengeResponse,
} from "@workspace/api-zod";
import { getOrCreateUser } from "../lib/user";
import {
  todayInTimezone,
  addDaysToDate,
  diffDaysInclusive,
} from "../lib/dates";
import {
  getActiveChallenge,
  challengeToWire,
  ensureLogExists,
} from "../lib/dailyLog";
import { CHALLENGE_TEMPLATES } from "../lib/templates";

const router: IRouter = Router();

router.get("/challenge", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  const today = todayInTimezone(user.timezone);
  res.json(
    GetActiveChallengeResponse.parse({
      challenge: challenge ? challengeToWire(challenge, today) : null,
    }),
  );
});

router.post("/challenge", async (req, res): Promise<void> => {
  const parsed = CreateChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const user = await getOrCreateUser();
  const today = todayInTimezone(user.timezone);
  const endDate = addDaysToDate(today, parsed.data.durationDays - 1);

  await db
    .update(challengesTable)
    .set({ active: false })
    .where(
      and(
        eq(challengesTable.userId, user.id),
        eq(challengesTable.active, true),
      ),
    );

  const [created] = await db
    .insert(challengesTable)
    .values({
      userId: user.id,
      title: parsed.data.title,
      startDate: today,
      endDate,
      durationDays: parsed.data.durationDays,
      focusAreas: parsed.data.focusAreas,
      dailyProblems: parsed.data.dailyProblems,
      dailyCommits: parsed.data.dailyCommits,
      requireProjectProof: parsed.data.requireProjectProof,
      mvdProblems: parsed.data.mvdProblems,
      mvdCommits: parsed.data.mvdCommits,
      active: true,
    })
    .returning();
  if (!created) {
    res.status(500).json({ error: "Failed to create challenge" });
    return;
  }
  res.json(CreateChallengeResponse.parse(challengeToWire(created, today)));
});

router.get("/challenge/templates", async (_req, res): Promise<void> => {
  res.json(ListChallengeTemplatesResponse.parse(CHALLENGE_TEMPLATES));
});

router.post("/challenge/pause", async (req, res): Promise<void> => {
  const parsed = PauseChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const reason = parsed.data.reason.trim();
  if (!reason) {
    res.status(400).json({ error: "Reason is required" });
    return;
  }
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  if (challenge.status === "paused") {
    res.status(409).json({ error: "Challenge is already paused" });
    return;
  }
  if (challenge.status !== "active") {
    res.status(409).json({ error: "Challenge is not active" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const [updated] = await db
    .update(challengesTable)
    .set({
      status: "paused",
      pausedAt: today,
      pauseReason: reason,
    })
    .where(eq(challengesTable.id, challenge.id))
    .returning();
  if (!updated) {
    res.status(500).json({ error: "Failed to pause challenge" });
    return;
  }
  // Mark today's log as paused too so the UI reflects the new state immediately.
  const log = await ensureLogExists(updated, today);
  await db
    .update(dailyLogsTable)
    .set({ status: "paused" })
    .where(eq(dailyLogsTable.id, log.id));
  res.json(PauseChallengeResponse.parse(challengeToWire(updated, today)));
});

router.post("/challenge/resume", async (_req, res): Promise<void> => {
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  if (challenge.status !== "paused" || !challenge.pausedAt) {
    res.status(409).json({ error: "Challenge is not paused" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const pauseStart = challenge.pausedAt;
  // Days the challenge spent paused (inclusive of the start day, exclusive
  // of today — today resumes immediately).
  const daysOff = Math.max(1, diffDaysInclusive(pauseStart, today));
  // Backfill every day in the pause window as "paused" so the heatmap reflects it.
  for (let d = 0; d < daysOff; d += 1) {
    const iso = addDaysToDate(pauseStart, d);
    if (iso > today) break;
    if (iso < challenge.startDate) continue;
    const log = await ensureLogExists(challenge, iso);
    if (
      log.status === "pending" ||
      log.status === "paused" ||
      log.status === "failed"
    ) {
      await db
        .update(dailyLogsTable)
        .set({ status: "paused" })
        .where(eq(dailyLogsTable.id, log.id));
    }
  }
  const newEnd = addDaysToDate(challenge.endDate, daysOff);
  const [updated] = await db
    .update(challengesTable)
    .set({
      status: "active",
      pausedAt: null,
      pauseReason: null,
      totalPauseDays: challenge.totalPauseDays + daysOff,
      endDate: newEnd,
      durationDays: challenge.durationDays + daysOff,
    })
    .where(eq(challengesTable.id, challenge.id))
    .returning();
  if (!updated) {
    res.status(500).json({ error: "Failed to resume challenge" });
    return;
  }
  // Reset today's log to pending so the user can grind today.
  const todayLog = await ensureLogExists(updated, today);
  if (todayLog.status === "paused") {
    await db
      .update(dailyLogsTable)
      .set({ status: "pending" })
      .where(eq(dailyLogsTable.id, todayLog.id));
  }
  res.json(ResumeChallengeResponse.parse(challengeToWire(updated, today)));
});

router.post("/challenge/cancel", async (req, res): Promise<void> => {
  const parsed = CancelChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const reason = parsed.data.reason.trim();
  if (!reason) {
    res.status(400).json({ error: "Reason is required" });
    return;
  }
  const user = await getOrCreateUser();
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  await db
    .update(challengesTable)
    .set({
      active: false,
      status: "cancelled",
      cancelledAt: new Date(),
      cancelReason: reason,
    })
    .where(eq(challengesTable.id, challenge.id));
  res.json(CancelChallengeResponse.parse({ ok: true }));
});

export default router;
