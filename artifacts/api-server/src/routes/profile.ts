import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetProfileResponse,
  UpdateProfileBody,
  UpdateProfileResponse,
} from "@workspace/api-zod";
import { requireUser } from "../lib/user";

const router: IRouter = Router();

router.get("/profile", async (req, res): Promise<void> => {
  const user = await requireUser(req, res);
  if (!user) return;
  res.json(
    GetProfileResponse.parse({
      id: user.id,
      displayName: user.displayName,
      leetcodeUsername: user.leetcodeUsername,
      githubUsername: user.githubUsername,
      timezone: user.timezone,
    }),
  );
});

router.put("/profile", async (req, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const user = await requireUser(req, res);
  if (!user) return;
  const updates: Record<string, unknown> = {};
  if (parsed.data.displayName !== undefined)
    updates.displayName = parsed.data.displayName;
  if (parsed.data.leetcodeUsername !== undefined)
    updates.leetcodeUsername = parsed.data.leetcodeUsername;
  if (parsed.data.githubUsername !== undefined)
    updates.githubUsername = parsed.data.githubUsername;
  if (parsed.data.timezone !== undefined && parsed.data.timezone)
    updates.timezone = parsed.data.timezone;
  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, user.id))
    .returning();
  if (!updated) {
    res.status(500).json({ error: "Failed to update profile" });
    return;
  }
  res.json(
    UpdateProfileResponse.parse({
      id: updated.id,
      displayName: updated.displayName,
      leetcodeUsername: updated.leetcodeUsername,
      githubUsername: updated.githubUsername,
      timezone: updated.timezone,
    }),
  );
});

export default router;
