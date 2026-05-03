import { 
  useGetActiveChallenge, 
  useGetDashboardSummary, 
  useGetStreakInfo,
  useGetWeeklyTrend,
  useGetDifficultyMix,
  useGetTodayLog,
  useSyncToday,
  getGetTodayLogQueryKey,
  getGetStreakInfoQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetWeeklyTrendQueryKey,
  getGetDifficultyMixQueryKey,
  getGetCalendarHeatmapQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, GitCommit, Target, Flame, AlertTriangle, RefreshCw, CheckCircle2, Circle, Pause, ClipboardList, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { ProtocolControl } from "@/components/protocol-control";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
  PieChart, Pie
} from "recharts";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: activeChallengeRes, isLoading: challengeLoading } = useGetActiveChallenge();
  
  const hasChallenge = activeChallengeRes?.challenge != null;
  const challenge = activeChallengeRes?.challenge;

  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary({
    query: { enabled: hasChallenge, queryKey: getGetDashboardSummaryQueryKey() }
  });
  
  const { data: streak, isLoading: streakLoading } = useGetStreakInfo({
    query: { enabled: hasChallenge, queryKey: getGetStreakInfoQueryKey() }
  });

  const { data: trend, isLoading: trendLoading } = useGetWeeklyTrend({
    query: { enabled: hasChallenge, queryKey: getGetWeeklyTrendQueryKey() }
  });

  const { data: mix, isLoading: mixLoading } = useGetDifficultyMix({
    query: { enabled: hasChallenge, queryKey: getGetDifficultyMixQueryKey() }
  });

  const { data: todayLog } = useGetTodayLog({
    query: { enabled: hasChallenge, queryKey: getGetTodayLogQueryKey() }
  });

  const syncToday = useSyncToday();

  const handleSync = () => {
    syncToday.mutate(undefined, {
      onSuccess: () => {
        toast.success("Telemetry synchronized.");
        queryClient.invalidateQueries({ queryKey: getGetTodayLogQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStreakInfoQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyTrendQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDifficultyMixQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCalendarHeatmapQueryKey() });
      },
      onError: () => {
        toast.error("Sync failed. Check integrations.");
      }
    });
  };

  const isPaused = challenge?.status === "paused";

  if (challengeLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!hasChallenge) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center space-y-6 max-w-md mx-auto">
        <div className="bg-primary/10 p-6 rounded-full mb-4">
          <Target className="h-16 w-16 text-primary" />
        </div>
        <h1 className="text-3xl font-bold font-mono tracking-tight">No Active Protocol</h1>
        <p className="text-muted-foreground">
          You are currently not tracking any execution protocol. Configure a challenge to begin logging telemetry.
        </p>
        <Button size="lg" className="w-full h-14 font-mono text-lg" onClick={() => setLocation("/challenge/new")}>
          INITIALIZE CHALLENGE
        </Button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete": return "text-chart-1 border-chart-1 bg-chart-1/10";
      case "saved": return "text-chart-2 border-chart-2 bg-chart-2/10";
      case "failed": return "text-chart-3 border-chart-3 bg-chart-3/10";
      case "paused": return "text-sky-400 border-sky-500/50 bg-sky-500/10";
      default: return "text-muted-foreground border-border bg-secondary";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending": return "Awaiting Execution";
      case "complete": return "Mission Accomplished";
      case "saved": return "Minimum Viable Day";
      case "failed": return "Execution Failed";
      case "paused": return "Protocol Paused";
      default: return status;
    }
  };

  // Today's remaining objectives
  const dailyProblems = challenge?.dailyProblems ?? 0;
  const dailyCommits = challenge?.dailyCommits ?? 0;
  const requireProof = challenge?.requireProjectProof ?? false;
  const problemsDone = todayLog?.problemsSolved ?? 0;
  const commitsDone = todayLog?.commits ?? 0;
  const proofDone = !!todayLog?.projectProof && todayLog.projectProof.trim().length > 0;
  const problemsRemaining = Math.max(0, dailyProblems - problemsDone);
  const commitsRemaining = Math.max(0, dailyCommits - commitsDone);
  const problemsPct = dailyProblems > 0 ? Math.min(100, (problemsDone / dailyProblems) * 100) : 100;
  const commitsPct = dailyCommits > 0 ? Math.min(100, (commitsDone / dailyCommits) * 100) : 100;
  const allTargetsHit = problemsRemaining === 0 && commitsRemaining === 0 && (!requireProof || proofDone);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-primary/20 pb-6">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div>
          <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">Protocol Active</div>
          <h1 className="text-3xl font-bold tracking-tight text-holo">{challenge?.title}</h1>
          <p className="text-muted-foreground mt-1">
            Day <span className="text-foreground font-mono font-bold">{challenge?.currentDayIndex}</span> of {challenge?.durationDays}
          </p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          {streak?.todayStatus && (
            <div className={`status-glow px-4 py-2 font-mono font-bold uppercase tracking-wider text-sm border ${getStatusColor(streak.todayStatus)}`}>
              {getStatusLabel(streak.todayStatus)}
            </div>
          )}
          {!isPaused && (
            <Button 
              variant="outline" 
              onClick={handleSync}
              disabled={syncToday.isPending}
              className="neon-button font-mono text-xs h-10 border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${syncToday.isPending ? "animate-spin" : ""}`} />
              SYNC TELEMETRY
            </Button>
          )}
          {challenge?.status && (
            <ProtocolControl status={challenge.status} />
          )}
        </div>
      </div>

      {isPaused && (
        <div className="bg-sky-500/10 border border-sky-500/40 p-4 flex items-start gap-3 rounded-md">
          <Pause className="h-5 w-5 shrink-0 mt-0.5 text-sky-400" />
          <div className="flex-1">
            <h3 className="font-bold uppercase tracking-wide text-sm font-mono text-sky-400">Protocol Paused</h3>
            <p className="text-sm text-foreground/90 mt-1">
              Clock stopped on <span className="font-mono">{challenge?.pausedAt}</span>. Streak is frozen. Your end date will extend by the number of paused days when you resume.
            </p>
            {challenge?.pauseReason && (
              <p className="text-xs text-muted-foreground mt-2 font-mono">
                Reason: {challenge.pauseReason}
              </p>
            )}
          </div>
        </div>
      )}

      {!isPaused && streak?.atRisk && streak.todayStatus === "pending" && (
        <div className="bg-destructive/10 border border-destructive/30 text-destructive p-4 flex items-start gap-3 rounded-md">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold uppercase tracking-wide text-sm">Streak At Risk</h3>
            <p className="text-sm opacity-90 mt-1">
              You have {streak.hoursLeft} hours remaining to complete today's objectives before the cycle resets.
            </p>
          </div>
        </div>
      )}

      {/* Today's Objectives */}
      {!isPaused && (
        <Card className="future-card shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" />
                Today's Objectives
              </CardTitle>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setLocation("/today")}
                className="font-mono text-xs h-8 text-primary hover:bg-primary/10 hover:text-primary"
              >
                Open Verification <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {allTargetsHit ? (
              <div className="flex items-center gap-3 text-chart-1 py-2">
                <CheckCircle2 className="h-5 w-5" />
                <p className="font-mono text-sm uppercase tracking-wider">
                  All targets hit. Lock it in via the verification page.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <ObjectiveRow
                  label="Problems"
                  done={problemsDone}
                  target={dailyProblems}
                  remaining={problemsRemaining}
                  pct={problemsPct}
                  unit="solved"
                />
                <ObjectiveRow
                  label="Commits"
                  done={commitsDone}
                  target={dailyCommits}
                  remaining={commitsRemaining}
                  pct={commitsPct}
                  unit="pushed"
                />
                {requireProof && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider">
                      <span className="text-muted-foreground">Project Proof</span>
                      {proofDone ? (
                        <span className="text-chart-1 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Logged
                        </span>
                      ) : (
                        <span className="text-chart-3 flex items-center gap-1">
                          <Circle className="h-3 w-3" /> Pending
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-bold font-mono">
                      {proofDone ? "OK" : "--"}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {proofDone
                        ? "Evidence on file."
                        : "Submit shipped proof on the verification page."}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="future-card shadow-none">
          <CardContent className="p-6">
            <div className="metric-orbit" />
            <div className="flex items-center justify-between space-y-0 pb-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Progress</p>
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono">
              {summaryLoading ? <Skeleton className="h-8 w-16" /> : `${summary?.completionPercent}%`}
            </div>
            <div className="mt-4">
              <Progress value={summary?.completionPercent || 0} className="h-1 bg-secondary" />
              <p className="text-xs text-muted-foreground mt-2">
                {summary?.daysCompleted} pure wins / {summary?.daysSaved} survived
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="future-card shadow-none">
          <CardContent className="p-6">
            <div className="metric-orbit" />
            <div className="flex items-center justify-between space-y-0 pb-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Current Streak</p>
              <Flame className={`h-4 w-4 ${streak?.currentStreak ? 'text-chart-2' : 'text-muted-foreground'}`} />
            </div>
            <div className="text-2xl font-bold font-mono">
              {streakLoading ? <Skeleton className="h-8 w-16" /> : streak?.currentStreak}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Longest: {streak?.longestStreak} days
            </p>
          </CardContent>
        </Card>

        <Card className="future-card shadow-none">
          <CardContent className="p-6">
            <div className="metric-orbit" />
            <div className="flex items-center justify-between space-y-0 pb-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Problems</p>
              <Target className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono">
              {summaryLoading ? <Skeleton className="h-8 w-16" /> : summary?.totalProblemsSolved}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Avg {summary?.averageProblemsPerDay.toFixed(1)} / day
            </p>
          </CardContent>
        </Card>

        <Card className="future-card shadow-none">
          <CardContent className="p-6">
            <div className="metric-orbit" />
            <div className="flex items-center justify-between space-y-0 pb-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Commits</p>
              <GitCommit className="h-4 w-4 text-primary" />
            </div>
            <div className="text-2xl font-bold font-mono">
              {summaryLoading ? <Skeleton className="h-8 w-16" /> : summary?.totalCommits}
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Total execution output
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="future-card lg:col-span-2 shadow-none">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Weekly Throughput</CardTitle>
          </CardHeader>
          <CardContent>
            {trendLoading ? (
              <Skeleton className="h-[250px] w-full" />
            ) : (
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="dayLabel" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--secondary))' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Bar dataKey="problems" name="Problems" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="commits" name="Commits" fill="hsl(var(--chart-4))" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="future-card shadow-none">
          <CardHeader>
            <CardTitle className="text-sm font-mono uppercase tracking-wider text-muted-foreground">Difficulty Vector</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center">
            {mixLoading ? (
              <Skeleton className="h-[200px] w-[200px] rounded-full" />
            ) : mix && (mix.easy > 0 || mix.medium > 0 || mix.hard > 0) ? (
              <>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Easy', value: mix.easy, color: 'hsl(var(--chart-1))' },
                          { name: 'Medium', value: mix.medium, color: 'hsl(var(--chart-2))' },
                          { name: 'Hard', value: mix.hard, color: 'hsl(var(--chart-3))' },
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                        stroke="none"
                      >
                        {
                          [
                            { name: 'Easy', value: mix.easy, color: 'hsl(var(--chart-1))' },
                            { name: 'Medium', value: mix.medium, color: 'hsl(var(--chart-2))' },
                            { name: 'Hard', value: mix.hard, color: 'hsl(var(--chart-3))' },
                          ].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))
                        }
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0' }}
                        itemStyle={{ color: 'hsl(var(--foreground))' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex w-full justify-between text-xs font-mono mt-4 px-4">
                  <div className="flex items-center gap-2"><div className="w-2 h-2 bg-chart-1" />Easy: {mix.easy}</div>
                  <div className="flex items-center gap-2"><div className="w-2 h-2 bg-chart-2" />Med: {mix.medium}</div>
                  <div className="flex items-center gap-2"><div className="w-2 h-2 bg-chart-3" />Hard: {mix.hard}</div>
                </div>
              </>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm font-mono text-center">
                Insufficient data.<br/>Execute problems to generate vector.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ObjectiveRow({
  label,
  done,
  target,
  remaining,
  pct,
  unit,
}: {
  label: string;
  done: number;
  target: number;
  remaining: number;
  pct: number;
  unit: string;
}) {
  const hit = remaining === 0;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider">
        <span className="text-muted-foreground">{label}</span>
        {hit ? (
          <span className="text-chart-1 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> Hit
          </span>
        ) : (
          <span className="text-chart-3">{remaining} to go</span>
        )}
      </div>
      <div className="text-2xl font-bold font-mono">
        {done}<span className="text-muted-foreground text-base"> / {target}</span>
      </div>
      <Progress value={pct} className="h-1 bg-secondary" />
      <p className="text-xs text-muted-foreground">{unit}</p>
    </div>
  );
}
