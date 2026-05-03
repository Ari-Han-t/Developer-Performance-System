import { useState } from "react";
import { useGetActiveChallenge, useGetCalendarHeatmap, getGetCalendarHeatmapQueryKey } from "@workspace/api-client-react";
import type { HeatmapDay } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Calendar as CalendarIcon, CheckCircle2, AlertTriangle, XCircle, Clock, Pause } from "lucide-react";
import { format, parseISO } from "date-fns";

export default function Calendar() {
  const { data: activeChallengeRes, isLoading: challengeLoading } = useGetActiveChallenge();
  const challenge = activeChallengeRes?.challenge;
  
  const { data: heatmap, isLoading: heatmapLoading } = useGetCalendarHeatmap({
    query: { enabled: !!challenge, queryKey: getGetCalendarHeatmapQueryKey() }
  });

  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null);

  if (challengeLoading || heatmapLoading) {
    return (
      <div className="space-y-6 animate-in fade-in">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[500px] w-full" />
      </div>
    );
  }

  if (!challenge || !heatmap) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <CalendarIcon className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold font-mono">No Active Protocol</h2>
        <p className="text-muted-foreground mt-2 max-w-md">Initialize a challenge to view your execution calendar.</p>
      </div>
    );
  }

  const getIntensityClass = (intensity: number, status: string) => {
    if (status === "failed") return "bg-chart-3 animate-pulse border-chart-3 shadow-[0_0_10px_hsl(var(--chart-3)/0.5)]";
    if (status === "pending") return "bg-card border-border hover:bg-secondary";
    if (status === "saved") return "bg-chart-2/80 border-chart-2/50";
    if (status === "paused") return "bg-sky-500/20 border-sky-500/40 [background-image:repeating-linear-gradient(45deg,transparent,transparent_3px,hsl(199_89%_48%/0.25)_3px,hsl(199_89%_48%/0.25)_6px)]";
    
    // complete status - gradient intensity
    switch(intensity) {
      case 1: return "bg-primary/30 border-primary/20";
      case 2: return "bg-primary/50 border-primary/40";
      case 3: return "bg-primary/80 border-primary/60";
      case 4: return "bg-primary border-primary shadow-[0_0_8px_hsl(var(--primary)/0.4)]";
      default: return "bg-primary/10 border-primary/10";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "complete": return <CheckCircle2 className="h-5 w-5 text-chart-1" />;
      case "saved": return <AlertTriangle className="h-5 w-5 text-chart-2" />;
      case "failed": return <XCircle className="h-5 w-5 text-chart-3" />;
      case "pending": return <Clock className="h-5 w-5 text-muted-foreground" />;
      case "paused": return <Pause className="h-5 w-5 text-sky-400" />;
      default: return null;
    }
  };

  // Group heatmap days by week (7 days) for display
  const weeks = [];
  for (let i = 0; i < heatmap.length; i += 7) {
    weeks.push(heatmap.slice(i, i + 7));
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-primary/20 pb-6">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div>
          <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">Chronology</div>
          <h1 className="text-3xl font-bold tracking-tight text-holo">Execution Heatmap</h1>
          <p className="text-muted-foreground mt-1">
            Visual record of protocol adherence. Scars are permanent.
          </p>
        </div>
      </div>

      <Card className="future-card shadow-none overflow-hidden">
        <CardContent className="p-8">
          <div className="flex justify-between items-end mb-8 text-xs font-mono text-muted-foreground uppercase">
            <span>Day 1</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><div className="w-3 h-3 bg-chart-3 border border-chart-3/50" /> Failed</span>
              <span className="flex items-center gap-1"><div className="w-3 h-3 bg-chart-2 border border-chart-2/50" /> Saved</span>
              <span className="flex items-center gap-1"><div className="w-3 h-3 bg-sky-500/30 border border-sky-500/50" /> Paused</span>
              <span className="flex items-center gap-1"><div className="w-3 h-3 bg-primary border border-primary/50" /> Complete</span>
            </div>
            <span>Day {challenge.durationDays}</span>
          </div>

          <div className="flex flex-wrap gap-2 md:gap-3 justify-start max-w-5xl mx-auto">
            {heatmap.map((day) => (
              <button
                key={day.date}
                onClick={() => setSelectedDay(day)}
                className={`w-10 h-10 md:w-12 md:h-12 border rounded-sm transition-all duration-200 
                  ${getIntensityClass(day.intensity, day.status)}
                  ${day.status === "failed" ? "scale-95 opacity-80" : "hover:scale-110 hover:z-10 relative"}`}
                title={`Day ${day.dayIndex}: ${format(parseISO(day.date), "MMM d")}`}
              >
                <span className="sr-only">Day {day.dayIndex}</span>
                {day.status === "failed" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-50">
                    <XCircle className="w-6 h-6 text-background" strokeWidth={3} />
                  </div>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={selectedDay !== null} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="border-border bg-card text-foreground font-sans">
          {selectedDay && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3 mb-2">
                  {getStatusIcon(selectedDay.status)}
                  <DialogTitle className="text-xl font-bold font-mono uppercase tracking-wider">
                    {selectedDay.status}
                  </DialogTitle>
                </div>
                <DialogDescription className="text-base text-foreground font-mono">
                  Day {selectedDay.dayIndex} — {format(parseISO(selectedDay.date), "MMMM d, yyyy")}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="bg-background border border-border p-4 flex flex-col gap-1 rounded-sm">
                  <span className="text-xs font-mono text-muted-foreground uppercase">Problems</span>
                  <span className="text-2xl font-bold font-mono">{selectedDay.problemsSolved}</span>
                </div>
                <div className="bg-background border border-border p-4 flex flex-col gap-1 rounded-sm">
                  <span className="text-xs font-mono text-muted-foreground uppercase">Commits</span>
                  <span className="text-2xl font-bold font-mono">{selectedDay.commits}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
