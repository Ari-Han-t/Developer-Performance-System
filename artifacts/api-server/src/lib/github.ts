import { logger } from "./logger";

export type GithubDayActivity = {
  username: string;
  commitsToday: number;
  reposTouchedToday: number;
  ok: boolean;
  message: string | null;
};

type GithubEvent = {
  type: string;
  created_at: string;
  repo?: { name?: string };
  payload?: {
    commits?: { sha: string; message: string; author?: { email?: string } }[];
    distinct_size?: number;
    size?: number;
  };
};

function isCommitMessageMeaningful(message: string): boolean {
  const trimmed = message.trim();
  if (trimmed.length < 3) return false;
  const lowered = trimmed.toLowerCase();
  if (
    lowered === "wip" ||
    lowered === "test" ||
    lowered === "tmp" ||
    lowered === "."
  ) {
    return false;
  }
  return true;
}

export async function fetchGithubActivityForDate(
  username: string,
  isoDate: string,
): Promise<GithubDayActivity> {
  const empty: GithubDayActivity = {
    username,
    commitsToday: 0,
    reposTouchedToday: 0,
    ok: false,
    message: null,
  };
  if (!username) {
    return { ...empty, message: "No GitHub username configured" };
  }
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "ProofTrack/1.0",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      { headers },
    );
    if (!res.ok) {
      logger.warn(
        { username, status: res.status },
        "GitHub events API returned non-OK status",
      );
      return { ...empty, message: `GitHub API ${res.status}` };
    }
    const events = (await res.json()) as GithubEvent[];
    if (!Array.isArray(events)) {
      return { ...empty, message: "Unexpected GitHub response" };
    }
    let commits = 0;
    const repos = new Set<string>();
    const seen = new Set<string>();
    for (const ev of events) {
      const day = ev.created_at?.slice(0, 10);
      if (day !== isoDate) continue;
      if (ev.type === "PushEvent") {
        const list = ev.payload?.commits ?? [];
        for (const c of list) {
          if (!c?.sha || seen.has(c.sha)) continue;
          if (!isCommitMessageMeaningful(c.message ?? "")) continue;
          seen.add(c.sha);
          commits += 1;
        }
        if (ev.repo?.name && list.length > 0) repos.add(ev.repo.name);
      }
    }
    return {
      username,
      commitsToday: commits,
      reposTouchedToday: repos.size,
      ok: true,
      message: null,
    };
  } catch (err) {
    logger.error({ err, username }, "GitHub fetch failed");
    return { ...empty, message: "Failed to reach GitHub" };
  }
}
