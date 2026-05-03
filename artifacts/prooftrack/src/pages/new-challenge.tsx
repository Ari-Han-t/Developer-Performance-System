import { useState } from "react";
import { useLocation } from "wouter";
import { 
  useListChallengeTemplates, 
  useCreateChallenge,
  getGetActiveChallengeQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Target, Zap, ShieldAlert, Crosshair, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function NewChallenge() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: templates, isLoading: templatesLoading } = useListChallengeTemplates();
  const createChallenge = useCreateChallenge();

  const [mode, setMode] = useState<"select" | "custom">("select");

  // Custom form state
  const [title, setTitle] = useState("75 Hard: Developer Edition");
  const [duration, setDuration] = useState(75);
  const [dailyProbs, setDailyProbs] = useState(1);
  const [dailyCommits, setDailyCommits] = useState(3);
  const [mvdProbs, setMvdProbs] = useState(0);
  const [mvdCommits, setMvdCommits] = useState(1);
  const [reqProof, setReqProof] = useState(true);
  const [focusAreas, setFocusAreas] = useState<string[]>(["DSA", "Backend"]);

  const focusOptions = ["DSA", "Backend", "Frontend", "AI", "Cloud", "Systems"];

  const toggleFocus = (area: string) => {
    if (focusAreas.includes(area)) {
      setFocusAreas(focusAreas.filter(a => a !== area));
    } else {
      setFocusAreas([...focusAreas, area]);
    }
  };

  const handleCreate = (template?: any) => {
    const payload = template ? {
      title: template.title,
      durationDays: template.durationDays,
      focusAreas: template.focusAreas,
      dailyProblems: template.dailyProblems,
      dailyCommits: template.dailyCommits,
      requireProjectProof: template.requireProjectProof,
      mvdProblems: template.mvdProblems,
      mvdCommits: template.mvdCommits
    } : {
      title,
      durationDays: Number(duration),
      focusAreas,
      dailyProblems: Number(dailyProbs),
      dailyCommits: Number(dailyCommits),
      requireProjectProof: reqProof,
      mvdProblems: Number(mvdProbs),
      mvdCommits: Number(mvdCommits)
    };

    createChallenge.mutate({ data: payload }, {
      onSuccess: () => {
        toast.success("Protocol Initialized.", {
          description: "No excuses. Execute."
        });
        queryClient.invalidateQueries({ queryKey: getGetActiveChallengeQueryKey() });
        setLocation("/");
      },
      onError: (err) => {
        toast.error("Initialization Failed.", {
          description: "Check parameters."
        });
      }
    });
  };

  if (templatesLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="relative border-b border-primary/20 pb-6 flex justify-between items-end">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div>
          <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">System Configuration</div>
          <h1 className="text-3xl font-bold tracking-tight text-holo">Initialize Protocol</h1>
          <p className="text-muted-foreground mt-1">
            Commit to a regiment. Starting a new protocol will archive any active challenge.
          </p>
        </div>
        <div className="hidden border border-primary/20 bg-secondary/70 p-1 font-mono text-xs font-bold shadow-[0_0_22px_hsl(var(--primary)/0.08)] backdrop-blur sm:flex">
          <button 
            className={`px-4 py-2 transition-colors ${mode === 'select' ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground'}`}
            onClick={() => setMode('select')}
          >
            TEMPLATES
          </button>
          <button 
            className={`px-4 py-2 transition-colors ${mode === 'custom' ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground'}`}
            onClick={() => setMode('custom')}
          >
            CUSTOM
          </button>
        </div>
      </div>

      {/* Mobile toggle */}
      <div className="flex sm:hidden border border-primary/20 bg-secondary/70 p-1 font-mono text-xs font-bold">
        <button 
          className={`flex-1 py-2 transition-colors ${mode === 'select' ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground'}`}
          onClick={() => setMode('select')}
        >
          TEMPLATES
        </button>
        <button 
          className={`flex-1 py-2 transition-colors ${mode === 'custom' ? 'bg-primary/15 text-primary shadow-sm' : 'text-muted-foreground'}`}
          onClick={() => setMode('custom')}
        >
          CUSTOM
        </button>
      </div>

      {mode === "select" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates?.map((t) => (
            <Card key={t.id} className="future-card shadow-none flex flex-col hover:border-primary/50 transition-all duration-300 group hover:-translate-y-1">
              <CardHeader>
                <div className="w-10 h-10 bg-primary/10 flex items-center justify-center mb-4 border border-primary/20 group-hover:bg-primary/20 transition-colors shadow-[0_0_18px_hsl(var(--primary)/0.14)]">
                  <Target className="w-5 h-5 text-primary" />
                </div>
                <CardTitle className="font-mono">{t.title}</CardTitle>
                <CardDescription className="text-sm h-10">{t.tagline}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="space-y-3 font-mono text-sm border-t border-border pt-4 mt-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duration:</span>
                    <span className="font-bold text-primary">{t.durationDays} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Daily DSA:</span>
                    <span className="font-bold">{t.dailyProblems}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Daily Commits:</span>
                    <span className="font-bold">{t.dailyCommits}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Project Proof:</span>
                    <span className="font-bold">{t.requireProjectProof ? 'Required' : 'Optional'}</span>
                  </div>
                  {t.mvdProblems > 0 || t.mvdCommits > 0 ? (
                    <div className="bg-chart-2/10 text-chart-2 text-xs p-2 mt-2 border border-chart-2/20 text-center">
                      MVD: {t.mvdProblems} DSA / {t.mvdCommits} Commits
                    </div>
                  ) : (
                    <div className="bg-chart-3/10 text-chart-3 text-xs p-2 mt-2 border border-chart-3/20 text-center">
                      Hardcore: No MVD allowed.
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="neon-button w-full font-mono group-hover:bg-primary group-hover:text-primary-foreground" 
                  onClick={() => handleCreate(t)}
                  disabled={createChallenge.isPending}
                >
                  INITIALIZE
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="future-card shadow-none max-w-2xl">
          <CardHeader>
            <CardTitle className="font-mono">Custom Parameters</CardTitle>
            <CardDescription>Define your own rules of engagement.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2 sm:col-span-2">
                <Label className="font-mono uppercase text-xs">Protocol Designation</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} className="font-mono bg-background" />
              </div>
              
              <div className="space-y-2">
                <Label className="font-mono uppercase text-xs text-primary">Duration (Days)</Label>
                <Input type="number" min={1} max={365} value={duration} onChange={(e) => setDuration(e.target.valueAsNumber)} className="font-mono bg-background" />
              </div>
              
              <div className="space-y-2">
                <Label className="font-mono uppercase text-xs text-primary">Focus Vectors</Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {focusOptions.map(opt => (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => toggleFocus(opt)}
                      className={`text-xs px-2 py-1 border cursor-pointer select-none font-mono transition-colors
                        ${focusAreas.includes(opt) ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border text-muted-foreground'}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-border sm:col-span-2">
                <h3 className="font-mono uppercase text-xs text-muted-foreground tracking-widest flex items-center gap-2">
                  <Crosshair className="w-3 h-3" /> Baseline Requirements (Win)
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-xs">Problems / Day</Label>
                    <Input type="number" min={0} value={dailyProbs} onChange={(e) => setDailyProbs(e.target.valueAsNumber)} className="font-mono bg-background" />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-xs">Commits / Day</Label>
                    <Input type="number" min={0} value={dailyCommits} onChange={(e) => setDailyCommits(e.target.valueAsNumber)} className="font-mono bg-background" />
                  </div>
                </div>
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox id="reqProof" checked={reqProof} onCheckedChange={(c) => setReqProof(!!c)} />
                  <label htmlFor="reqProof" className="text-sm font-mono leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Require written project proof
                  </label>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-border sm:col-span-2">
                <h3 className="font-mono uppercase text-xs text-chart-2 tracking-widest flex items-center gap-2">
                  <ShieldAlert className="w-3 h-3" /> Minimum Viable Day (Survival)
                </h3>
                <p className="text-xs text-muted-foreground font-mono mb-2">Set to 0 to disable MVDs. If disabled, failing baseline fails the day.</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono text-xs">MVD Problems</Label>
                    <Input type="number" min={0} max={dailyProbs} value={mvdProbs} onChange={(e) => setMvdProbs(e.target.valueAsNumber)} className="font-mono bg-background" />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono text-xs">MVD Commits</Label>
                    <Input type="number" min={0} max={dailyCommits} value={mvdCommits} onChange={(e) => setMvdCommits(e.target.valueAsNumber)} className="font-mono bg-background" />
                  </div>
                </div>
              </div>

            </div>
          </CardContent>
          <CardFooter className="bg-secondary/50 border-t border-border p-6">
            <Button 
              className="neon-button w-full font-mono font-bold text-lg h-12" 
              onClick={() => handleCreate()}
              disabled={createChallenge.isPending || !title || duration < 1 || (dailyProbs === 0 && dailyCommits === 0 && !reqProof)}
            >
              {createChallenge.isPending ? "INITIALIZING..." : "INITIALIZE PROTOCOL"}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
