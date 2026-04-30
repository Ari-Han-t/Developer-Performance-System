import { Router, type IRouter } from "express";
import { db, challengesTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import {
  GetActiveChallengeResponse,
  CreateChallengeBody,
  CreateChallengeResponse,
  ListChallengeTemplatesResponse,
} from "@workspace/api-zod";
import { getOrCreateUser } from "../lib/user";
import {
  todayInTimezone,
  addDaysToDate,
} from "../lib/dates";
import { getActiveChallenge, challengeToWire } from "../lib/dailyLog";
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

export default router;
