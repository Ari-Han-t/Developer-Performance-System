import { Router, type IRouter } from "express";
import { db, dailyLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListLogsResponse,
  GetTodayLogResponse,
  UpdateTodayProofBody,
  UpdateTodayProofResponse,
  SyncTodayResponse,
} from "@workspace/api-zod";
import { requireUser } from "../lib/user";
import { todayInTimezone } from "../lib/dates";
import {
  ChallengePausedError,
  ensureLogExists,
  evaluateStatus,
  getActiveChallenge,
  logToWire,
  syncDailyLog,
} from "../lib/dailyLog";

const router: IRouter = Router();

router.get("/logs", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.json([]);
    return;
  }
  const logs = await db
    .select()
    .from(dailyLogsTable)
    .where(eq(dailyLogsTable.challengeId, challenge.id))
    .orderBy(dailyLogsTable.date);
  res.json(ListLogsResponse.parse(logs.map(logToWire)));
});

router.get("/logs/today", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const log = await ensureLogExists(challenge, today);
  res.json(GetTodayLogResponse.parse(logToWire(log)));
});

router.put("/logs/today/proof", async (req, res): Promise<void> => {
  const parsed = UpdateTodayProofBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const user = await requireUser(req, res);
  if (!user) return;
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  if (challenge.status === "paused") {
    res.status(409).json({ error: "Challenge is paused" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  const log = await ensureLogExists(challenge, today);
  const newProjectProof =
    parsed.data.projectProof !== undefined
      ? parsed.data.projectProof
      : log.projectProof;
  const newReflection =
    parsed.data.reflection !== undefined
      ? parsed.data.reflection
      : log.reflection;
  const newStatus = evaluateStatus(
    challenge,
    {
      problemsSolved: log.problemsSolved,
      commits: log.commits,
      projectProof: newProjectProof,
    },
    true,
  );
  const [updated] = await db
    .update(dailyLogsTable)
    .set({
      projectProof: newProjectProof,
      reflection: newReflection,
      status: newStatus,
    })
    .where(eq(dailyLogsTable.id, log.id))
    .returning();
  if (!updated) {
    res.status(500).json({ error: "Failed to update proof" });
    return;
  }
  res.json(UpdateTodayProofResponse.parse(logToWire(updated)));
});

router.post("/logs/today/sync", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  const challenge = await getActiveChallenge(user.id);
  if (!challenge) {
    res.status(404).json({ error: "No active challenge" });
    return;
  }
  const today = todayInTimezone(user.timezone);
  try {
    const log = await syncDailyLog(user, challenge, today);
    res.json(SyncTodayResponse.parse(logToWire(log)));
  } catch (err) {
    if (err instanceof ChallengePausedError) {
      res.status(409).json({ error: "Challenge is paused" });
      return;
    }
    throw err;
  }
});

export default router;
