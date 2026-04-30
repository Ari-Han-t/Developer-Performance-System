import { logger } from "./logger";

export type LeetcodeStats = {
  username: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking: number | null;
  ok: boolean;
  message: string | null;
};

const QUERY = `
  query userSessionProgress($username: String!) {
    matchedUser(username: $username) {
      username
      profile { ranking }
      submitStatsGlobal {
        acSubmissionNum { difficulty count }
      }
    }
  }
`;

export async function fetchLeetcodeStats(username: string): Promise<LeetcodeStats> {
  const empty: LeetcodeStats = {
    username,
    totalSolved: 0,
    easySolved: 0,
    mediumSolved: 0,
    hardSolved: 0,
    ranking: null,
    ok: false,
    message: null,
  };
  if (!username) {
    return { ...empty, message: "No LeetCode username configured" };
  }
  try {
    const res = await fetch("https://leetcode.com/graphql/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: `https://leetcode.com/${username}/`,
        "User-Agent":
          "Mozilla/5.0 (compatible; ProofTrack/1.0; +https://prooftrack.app)",
      },
      body: JSON.stringify({
        query: QUERY,
        variables: { username },
      }),
    });
    if (!res.ok) {
      logger.warn(
        { username, status: res.status },
        "LeetCode API returned non-OK status",
      );
      return { ...empty, message: `LeetCode API ${res.status}` };
    }
    const json = (await res.json()) as {
      data?: {
        matchedUser?: {
          username: string;
          profile?: { ranking?: number | null } | null;
          submitStatsGlobal?: {
            acSubmissionNum: { difficulty: string; count: number }[];
          } | null;
        } | null;
      };
      errors?: { message: string }[];
    };
    const user = json.data?.matchedUser;
    if (!user) {
      return { ...empty, message: "User not found on LeetCode" };
    }
    const counts = user.submitStatsGlobal?.acSubmissionNum ?? [];
    const byDifficulty = new Map<string, number>();
    for (const c of counts) byDifficulty.set(c.difficulty, c.count);
    const easy = byDifficulty.get("Easy") ?? 0;
    const medium = byDifficulty.get("Medium") ?? 0;
    const hard = byDifficulty.get("Hard") ?? 0;
    const total = byDifficulty.get("All") ?? easy + medium + hard;
    return {
      username,
      totalSolved: total,
      easySolved: easy,
      mediumSolved: medium,
      hardSolved: hard,
      ranking: user.profile?.ranking ?? null,
      ok: true,
      message: null,
    };
  } catch (err) {
    logger.error({ err, username }, "LeetCode fetch failed");
    return { ...empty, message: "Failed to reach LeetCode" };
  }
}
