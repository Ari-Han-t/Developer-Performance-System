import { useState } from "react";
import {
  usePauseChallenge,
  useResumeChallenge,
  useCancelChallenge,
  getGetActiveChallengeQueryKey,
  getGetTodayLogQueryKey,
  getGetStreakInfoQueryKey,
  getGetDashboardSummaryQueryKey,
  getGetCalendarHeatmapQueryKey,
  getGetWeeklyTrendQueryKey,
  getGetDifficultyMixQueryKey,
  getGetProofFeedQueryKey,
  getListLogsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Pause, Play, XCircle } from "lucide-react";
import { useLocation } from "wouter";

type Mode = "pause" | "cancel" | null;

interface Props {
  status: "active" | "paused" | "cancelled" | "completed";
}

export function ProtocolControl({ status }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>(null);
  const [reason, setReason] = useState("");

  const pause = usePauseChallenge();
  const resume = useResumeChallenge();
  const cancel = useCancelChallenge();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: getGetActiveChallengeQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetTodayLogQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStreakInfoQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetCalendarHeatmapQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetWeeklyTrendQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDifficultyMixQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetProofFeedQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListLogsQueryKey() });
  };

  const close = () => {
    setMode(null);
    setReason("");
  };

  const submit = () => {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      toast.error("Log a reason of at least 3 characters.");
      return;
    }
    if (mode === "pause") {
      pause.mutate(
        { data: { reason: trimmed } },
        {
          onSuccess: () => {
            toast.success("Protocol paused. Clock stopped.");
            invalidateAll();
            close();
          },
          onError: () => toast.error("Failed to pause protocol."),
        },
      );
    } else if (mode === "cancel") {
      cancel.mutate(
        { data: { reason: trimmed } },
        {
          onSuccess: () => {
            toast.success("Protocol terminated.");
            invalidateAll();
            close();
            setLocation("/");
          },
          onError: () => toast.error("Failed to cancel protocol."),
        },
      );
    }
  };

  const handleResume = () => {
    resume.mutate(undefined, {
      onSuccess: () => {
        toast.success("Protocol resumed. End date extended.");
        invalidateAll();
      },
      onError: () => toast.error("Failed to resume protocol."),
    });
  };

  const submitting = pause.isPending || cancel.isPending;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {status === "active" && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode("pause")}
            className="font-mono text-xs h-9 border-sky-500/40 text-sky-400 hover:bg-sky-500/10 hover:text-sky-400"
          >
            <Pause className="mr-2 h-3.5 w-3.5" />
            PAUSE
          </Button>
        )}
        {status === "paused" && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleResume}
            disabled={resume.isPending}
            className="font-mono text-xs h-9 border-primary/50 text-primary hover:bg-primary/10 hover:text-primary"
          >
            <Play className="mr-2 h-3.5 w-3.5" />
            {resume.isPending ? "RESUMING..." : "RESUME"}
          </Button>
        )}
        {(status === "active" || status === "paused") && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMode("cancel")}
            className="font-mono text-xs h-9 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <XCircle className="mr-2 h-3.5 w-3.5" />
            ABORT
          </Button>
        )}
      </div>

      <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-wider">
              {mode === "pause" ? "Pause Protocol" : "Abort Protocol"}
            </DialogTitle>
            <DialogDescription>
              {mode === "pause"
                ? "Document the reason. Paused days will not count against your streak, and your end date will extend on resume."
                : "This permanently ends the active protocol. Document the reason — you can review it later in your records."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="reason" className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Reason
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                mode === "pause"
                  ? "e.g. Family vacation, sick, midterms week..."
                  : "e.g. Switching to a longer plan, life event..."
              }
              rows={4}
              className="font-mono text-sm"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={close} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={submitting}
              className={
                mode === "cancel"
                  ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground font-mono uppercase"
                  : "font-mono uppercase"
              }
            >
              {submitting
                ? "Working..."
                : mode === "pause"
                  ? "Confirm Pause"
                  : "Confirm Abort"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
