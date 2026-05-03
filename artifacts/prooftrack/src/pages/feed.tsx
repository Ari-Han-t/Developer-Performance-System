import { useGetActiveChallenge, useGetProofFeed, getGetProofFeedQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Github, Code, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import ReactMarkdown from 'react-markdown';

export default function Feed() {
  const { data: activeChallengeRes, isLoading: challengeLoading } = useGetActiveChallenge();
  const challenge = activeChallengeRes?.challenge;

  const { data: feed, isLoading: feedLoading } = useGetProofFeed({
    query: { enabled: !!challenge, queryKey: getGetProofFeedQueryKey() }
  });

  if (challengeLoading || feedLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold font-mono">No Active Protocol</h2>
        <p className="text-muted-foreground mt-2 max-w-md">Initialize a challenge to access the proof timeline.</p>
      </div>
    );
  }

  if (!feed || feed.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border p-8 rounded-lg bg-card/50">
        <p className="text-muted-foreground font-mono">No telemetry logged yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
      <div className="relative border-b border-primary/20 pb-6">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">Timeline</div>
        <h1 className="text-3xl font-bold tracking-tight text-holo">Proof Feed</h1>
        <p className="text-muted-foreground mt-1">
          Unfiltered execution logs. Talk is cheap; show me the code.
        </p>
      </div>

      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/70 before:via-border before:to-accent/70">
        {feed.map((entry) => (
          <div key={entry.date} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            {/* Timeline dot */}
            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-card shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10 
              ${entry.status === 'complete' ? 'text-chart-1' : 
                entry.status === 'saved' ? 'text-chart-2' : 
                entry.status === 'failed' ? 'text-chart-3' : 'text-muted-foreground'}`}
            >
              {entry.status === 'complete' ? <CheckCircle2 className="h-5 w-5" /> : 
               entry.status === 'saved' ? <AlertTriangle className="h-5 w-5" /> : 
               entry.status === 'failed' ? <XCircle className="h-5 w-5" /> : 
               <div className="w-2 h-2 rounded-full bg-current" />}
            </div>
            
            {/* Card */}
            <Card className="future-card w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] shadow-none hover:border-primary/50 transition-colors">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-mono font-bold text-lg leading-none mb-1">Day {entry.dayIndex}</h3>
                    <time className="text-xs text-muted-foreground font-mono">{format(parseISO(entry.date), "MMM d, yyyy")}</time>
                  </div>
                  <div className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 border rounded-sm
                    ${entry.status === 'complete' ? 'text-chart-1 border-chart-1/30 bg-chart-1/10' : 
                      entry.status === 'saved' ? 'text-chart-2 border-chart-2/30 bg-chart-2/10' : 
                      entry.status === 'failed' ? 'text-chart-3 border-chart-3/30 bg-chart-3/10' : 
                      'text-muted-foreground border-border bg-secondary'}`}
                  >
                    {entry.status}
                  </div>
                </div>

                <div className="flex gap-4 mb-4 text-sm font-mono border-b border-border/50 pb-4">
                  <div className="flex items-center gap-1.5">
                    <Code className="h-4 w-4 text-primary" />
                    <span><strong className="text-foreground">{entry.problemsSolved}</strong> <span className="text-muted-foreground">probs</span></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Github className="h-4 w-4 text-primary" />
                    <span><strong className="text-foreground">{entry.commits}</strong> <span className="text-muted-foreground">commits</span></span>
                  </div>
                </div>

                <div className="space-y-4">
                  {entry.projectProof && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Proof</h4>
                      <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-background prose-pre:border prose-pre:border-border">
                        <ReactMarkdown>{entry.projectProof}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                  
                  {entry.reflection && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Reflection</h4>
                      <div className="text-sm italic text-muted-foreground border-l-2 border-primary/30 pl-3 py-1">
                        {entry.reflection}
                      </div>
                    </div>
                  )}

                  {!entry.projectProof && !entry.reflection && entry.status !== 'failed' && entry.status !== 'pending' && (
                     <div className="text-xs font-mono text-muted-foreground opacity-50 italic">
                        [Automated telemetry accepted. No manual log.]
                     </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
