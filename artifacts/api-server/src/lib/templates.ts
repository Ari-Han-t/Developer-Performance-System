export type ChallengeTemplate = {
  id: string;
  title: string;
  tagline: string;
  durationDays: number;
  focusAreas: string[];
  dailyProblems: number;
  dailyCommits: number;
  requireProjectProof: boolean;
  mvdProblems: number;
  mvdCommits: number;
};

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    id: "internship-50",
    title: "Crack Internship in 50 Days",
    tagline:
      "DSA-heavy, project-backed, GitHub-consistent. Built for first-year CS students preparing for SDE internships.",
    durationDays: 50,
    focusAreas: ["DSA", "Backend", "AI"],
    dailyProblems: 5,
    dailyCommits: 2,
    requireProjectProof: true,
    mvdProblems: 2,
    mvdCommits: 1,
  },
  {
    id: "dsa-intensive",
    title: "DSA Intensive (30 Days)",
    tagline:
      "Pattern recognition over volume. Hard problems weighted, no excuses for empty days.",
    durationDays: 30,
    focusAreas: ["DSA"],
    dailyProblems: 6,
    dailyCommits: 1,
    requireProjectProof: false,
    mvdProblems: 3,
    mvdCommits: 0,
  },
  {
    id: "backend-builder",
    title: "Backend Builder (45 Days)",
    tagline:
      "One real backend project shipped. Daily commits, weekly milestones, deployable result.",
    durationDays: 45,
    focusAreas: ["Backend", "Cloud"],
    dailyProblems: 2,
    dailyCommits: 3,
    requireProjectProof: true,
    mvdProblems: 1,
    mvdCommits: 2,
  },
  {
    id: "ai-launch",
    title: "AI Project Launch (21 Days)",
    tagline:
      "Three weeks. One deployed AI-integrated project. Real users, real proof.",
    durationDays: 21,
    focusAreas: ["AI", "Backend"],
    dailyProblems: 1,
    dailyCommits: 2,
    requireProjectProof: true,
    mvdProblems: 0,
    mvdCommits: 1,
  },
];
