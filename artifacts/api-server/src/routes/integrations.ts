import { Router, type IRouter } from "express";
import {
  PreviewLeetcodeQueryParams,
  PreviewLeetcodeResponse,
  PreviewGithubQueryParams,
  PreviewGithubResponse,
} from "@workspace/api-zod";
import { fetchLeetcodeStats } from "../lib/leetcode";
import { fetchGithubActivityForDate } from "../lib/github";
import { todayInTimezone } from "../lib/dates";
import { requireUser } from "../lib/user";

const router: IRouter = Router();

router.get(
  "/integrations/leetcode/preview",
  async (req, res): Promise<void> => {
    const parsed = PreviewLeetcodeQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const stats = await fetchLeetcodeStats(parsed.data.username);
    res.json(PreviewLeetcodeResponse.parse(stats));
  },
);

router.get(
  "/integrations/github/preview",
  async (req, res): Promise<void> => {
    const parsed = PreviewGithubQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const user = await requireUser(req, res);
    if (!user) return;
    const today = todayInTimezone(user.timezone);
    const activity = await fetchGithubActivityForDate(
      parsed.data.username,
      today,
    );
    res.json(PreviewGithubResponse.parse(activity));
  },
);

export default router;
