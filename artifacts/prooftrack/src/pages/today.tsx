import { useEffect, useRef, useState } from "react";
import { 
  useGetActiveChallenge, 
  useGetTodayLog, 
  useUpdateTodayProof, 
  useSyncToday,
  getGetTodayLogQueryKey,
  getGetProofFeedQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetStreakInfoQueryKey,
  getGetWeeklyTrendQueryKey,
  getGetDifficultyMixQueryKey,
  getGetCalendarHeatmapQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Target, RefreshCw, Save, Github, Code } from "lucide-react";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { format, parseISO } from "date-fns";

export default function Today() {
  const queryClient = useQueryClient();
  const { data: activeChallengeRes, isLoading: challengeLoading } = useGetActiveChallenge();
  const challenge = activeChallengeRes?.challenge;

  const { data: todayLog, isLoading: logLoading } = useGetTodayLog({
    query: { enabled: !!challenge, queryKey: getGetTodayLogQueryKey() }
  });

  const updateProof = useUpdateTodayProof();
  const syncToday = useSyncToday();

  const [proof, setProof] = useState("");
  const [reflection, setReflection] = useState("");
  const initializedId = useRef<number | null>(null);

  useEffect(() => {
    if (todayLog && initializedId.current !== todayLog.id) {
      initializedId.current = todayLog.id;
      setProof(todayLog.projectProof || "");
      setReflection(todayLog.reflection || "");
    }
  }, [todayLog]);

  const handleSave = () => {
    updateProof.mutate({ data: { projectProof: proof, reflection } }, {
      onSuccess: () => {
        toast.success("Log secured.", {
          description: "Proof and reflection updated."
        });
        queryClient.invalidateQueries({ queryKey: getGetTodayLogQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetProofFeedQueryKey() });
      },
      onError: () => toast.error("Failed to secure log.")
    });
  };

  const handleSync = () => {
    syncToday.mutate(undefined, {
      onSuccess: () => {
        toast.success("Telemetry synchronized.", {
          description: "LeetCode and GitHub data refreshed."
        });
        queryClient.invalidateQueries({ queryKey: getGetTodayLogQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStreakInfoQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetWeeklyTrendQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDifficultyMixQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCalendarHeatmapQueryKey() });
      },
      onError: () => toast.error("Sync failed.")
    });
  };

  if (challengeLoading || logLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] lg:col-span-2" />
          <Skeleton className="h-[400px]" />
        </div>
      </div>
    );
  }

  if (!challenge || !todayLog) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Target className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold font-mono">No Active Protocol</h2>
        <p className="text-muted-foreground mt-2 max-w-md">Initialize a challenge to access today's verification matrix.</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete": return "text-chart-1 border-chart-1 bg-chart-1/10";
      case "saved": return "text-chart-2 border-chart-2 bg-chart-2/10";
      case "failed": return "text-chart-3 border-chart-3 bg-chart-3/10";
      default: return "text-muted-foreground border-border bg-secondary";
    }
  };

  const probsReq = challenge.dailyProblems;
  const probsMvd = challenge.mvdProblems;
  const probsDone = todayLog.problemsSolved;
  const probsPct = Math.min(100, Math.max(0, (probsDone / Math.max(probsReq, 1)) * 100));

  const commitsReq = challenge.dailyCommits;
  const commitsMvd = challenge.mvdCommits;
  const commitsDone = todayLog.commits;
  const commitsPct = Math.min(100, Math.max(0, (commitsDone / Math.max(commitsReq, 1)) * 100));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="relative flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-primary/20 pb-6">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div>
          <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">Day {todayLog.dayIndex} / {challenge.durationDays}</div>
          <h1 className="text-3xl font-bold tracking-tight text-holo">Verification Matrix</h1>
        </div>
        
        <div className={`status-glow px-6 py-3 border-2 font-mono font-bold uppercase tracking-widest text-lg ${getStatusColor(todayLog.status)}`}>
          {todayLog.status === 'pending' ? 'Verification Pending' :
           todayLog.status === 'complete' ? 'Mission Accomplished' :
           todayLog.status === 'saved' ? 'Minimum Viable Day' : 'Execution Failed'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="future-card shadow-none">
            <CardHeader className="pb-4">
              <CardTitle className="font-mono uppercase tracking-wider">Manual Entry</CardTitle>
              <CardDescription>
                Submit markdown proof and private reflections. 
                {challenge.requireProjectProof && <span className="text-chart-2 ml-1">Project proof is mandatory for success.</span>}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-mono font-bold text-foreground flex items-center justify-between">
                  <span>Project Proof (Markdown)</span>
                  {challenge.requireProjectProof && <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded border border-primary/30">REQUIRED</span>}
                </label>
                <Textarea 
                  value={proof} 
                  onChange={(e) => setProof(e.target.value)} 
                  placeholder="Link PRs, paste code snippets, or detail system design..."
                  className="min-h-[150px] font-mono text-sm bg-background border-border"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-mono font-bold text-foreground">Reflection / Notes</label>
                <Textarea 
                  value={reflection} 
                  onChange={(e) => setReflection(e.target.value)} 
                  placeholder="Where did you get stuck? What did you learn?"
                  className="min-h-[100px] text-sm bg-background border-border"
                />
              </div>
              <Button 
                onClick={handleSave} 
                disabled={updateProof.isPending}
                className="neon-button w-full font-mono font-bold"
              >
                {updateProof.isPending ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                COMMIT LOG
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="future-card shadow-none">
            <CardHeader className="pb-4 flex flex-row items-center justify-between">
              <CardTitle className="font-mono uppercase tracking-wider text-sm text-primary">Telemetry</CardTitle>
              <Button size="icon" variant="ghost" onClick={handleSync} disabled={syncToday.isPending} className="h-8 w-8 text-primary hover:bg-primary/20">
                <RefreshCw className={`h-4 w-4 ${syncToday.isPending ? 'animate-spin' : ''}`} />
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-3">
                <div className="flex justify-between items-end font-mono text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <Code className="h-4 w-4 text-primary" />
                    <span>Problems</span>
                  </div>
                  <span className="font-bold">
                    {probsDone} / {probsReq}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-secondary overflow-hidden rounded-full">
                   <div className="absolute top-0 bottom-0 left-0 bg-primary transition-all duration-500" style={{ width: `${probsPct}%` }} />
                   {probsMvd > 0 && (
                     <div className="absolute top-0 bottom-0 w-0.5 bg-chart-2 z-10" style={{ left: `${(probsMvd/probsReq)*100}%` }} title="MVD Threshold" />
                   )}
                </div>
                <div className="flex gap-2 text-[10px] font-mono text-muted-foreground uppercase">
                  <span>E: {todayLog.easyCount}</span>
                  <span>M: {todayLog.mediumCount}</span>
                  <span>H: {todayLog.hardCount}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-end font-mono text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <Github className="h-4 w-4 text-primary" />
                    <span>Commits</span>
                  </div>
                  <span className="font-bold">
                    {commitsDone} / {commitsReq}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-secondary overflow-hidden rounded-full">
                   <div className="absolute top-0 bottom-0 left-0 bg-primary transition-all duration-500" style={{ width: `${commitsPct}%` }} />
                   {commitsMvd > 0 && (
                     <div className="absolute top-0 bottom-0 w-0.5 bg-chart-2 z-10" style={{ left: `${(commitsMvd/commitsReq)*100}%` }} title="MVD Threshold" />
                   )}
                </div>
                <div className="text-[10px] font-mono text-muted-foreground uppercase">
                  Repos Touched: {todayLog.reposTouched}
                </div>
              </div>

              {todayLog.lastSyncedAt && (
                <div className="pt-4 border-t border-border text-[10px] text-muted-foreground font-mono">
                  Last Sync: {format(parseISO(todayLog.lastSyncedAt), "HH:mm:ss")}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
