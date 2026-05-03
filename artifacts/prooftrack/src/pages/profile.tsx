import { useEffect, useState } from "react";
import { 
  useGetProfile, 
  useUpdateProfile, 
  usePreviewLeetcode, 
  usePreviewGithub,
  getGetProfileQueryKey,
  getPreviewLeetcodeQueryKey,
  getPreviewGithubQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Github, Code, CheckCircle2, XCircle, Save, Globe } from "lucide-react";
import { toast } from "sonner";

export default function Profile() {
  const queryClient = useQueryClient();
  const { data: profile, isLoading: profileLoading } = useGetProfile();
  const updateProfile = useUpdateProfile();

  const [displayName, setDisplayName] = useState("");
  const [lcUser, setLcUser] = useState("");
  const [ghUser, setGhUser] = useState("");
  const [tz, setTz] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Separate states for previews to debounce/trigger manually
  const [lcPreviewUser, setLcPreviewUser] = useState("");
  const [ghPreviewUser, setGhPreviewUser] = useState("");

  const { data: lcData, isFetching: lcLoading } = usePreviewLeetcode(
    { username: lcPreviewUser }, 
    { query: { enabled: !!lcPreviewUser, retry: false, queryKey: getPreviewLeetcodeQueryKey({ username: lcPreviewUser }) } }
  );

  const { data: ghData, isFetching: ghLoading } = usePreviewGithub(
    { username: ghPreviewUser }, 
    { query: { enabled: !!ghPreviewUser, retry: false, queryKey: getPreviewGithubQueryKey({ username: ghPreviewUser }) } }
  );

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || "");
      setLcUser(profile.leetcodeUsername || "");
      setGhUser(profile.githubUsername || "");
      setTz(profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
      
      if (profile.leetcodeUsername) setLcPreviewUser(profile.leetcodeUsername);
      if (profile.githubUsername) setGhPreviewUser(profile.githubUsername);
    }
  }, [profile]);

  const handleSave = () => {
    updateProfile.mutate({
      data: {
        displayName: displayName || null,
        leetcodeUsername: lcUser || null,
        githubUsername: ghUser || null,
        timezone: tz
      }
    }, {
      onSuccess: () => {
        toast.success("Configuration saved.", { description: "Integrations are online." });
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
        setLcPreviewUser(lcUser);
        setGhPreviewUser(ghUser);
      },
      onError: () => toast.error("Failed to save configuration.")
    });
  };

  const handlePreviewLc = () => setLcPreviewUser(lcUser);
  const handlePreviewGh = () => setGhPreviewUser(ghUser);

  if (profileLoading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
      <div className="relative border-b border-primary/20 pb-6">
        <div className="absolute bottom-0 left-0 h-px w-36 bg-gradient-to-r from-primary via-accent to-transparent" />
        <div className="text-xs font-mono text-primary mb-1 uppercase tracking-widest">Configuration</div>
        <h1 className="text-3xl font-bold tracking-tight text-holo">Identity & Integrations</h1>
        <p className="text-muted-foreground mt-1">
          Connect your telemetry sources. If it's not tracked, it didn't happen.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Settings Form */}
        <div className="space-y-6">
          <Card className="future-card shadow-none">
            <CardHeader>
              <CardTitle className="font-mono text-lg uppercase tracking-wider">Operator Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Display Name</Label>
                <Input 
                  value={displayName} 
                  onChange={(e) => setDisplayName(e.target.value)} 
                  placeholder="e.g. Neo"
                  className="font-mono bg-background" 
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground">Timezone</Label>
                <Select value={tz} onValueChange={setTz}>
                  <SelectTrigger className="font-mono bg-background">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">America/New_York (EST/EDT)</SelectItem>
                    <SelectItem value="America/Chicago">America/Chicago (CST/CDT)</SelectItem>
                    <SelectItem value="America/Denver">America/Denver (MST/MDT)</SelectItem>
                    <SelectItem value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</SelectItem>
                    <SelectItem value="Europe/London">Europe/London (GMT/BST)</SelectItem>
                    <SelectItem value="Europe/Paris">Europe/Paris (CET/CEST)</SelectItem>
                    <SelectItem value="Asia/Tokyo">Asia/Tokyo (JST)</SelectItem>
                    <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                    <SelectItem value="Australia/Sydney">Australia/Sydney (AEST/AEDT)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[10px] font-mono text-muted-foreground mt-1">Determines day rollover (midnight).</p>
              </div>
            </CardContent>
          </Card>

          <Card className="future-card shadow-none">
            <CardHeader>
              <CardTitle className="font-mono text-lg uppercase tracking-wider text-primary">Data Sources</CardTitle>
              <CardDescription>Target endpoints for daily telemetry.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-2">
                  <Code className="w-4 h-4 text-primary" /> LeetCode Username
                </Label>
                <div className="flex gap-2">
                  <Input 
                    value={lcUser} 
                    onChange={(e) => setLcUser(e.target.value)} 
                    onBlur={handlePreviewLc}
                    onKeyDown={(e) => e.key === 'Enter' && handlePreviewLc()}
                    placeholder="e.g. neetcode"
                    className="font-mono bg-background" 
                  />
                  <Button variant="outline" onClick={handlePreviewLc} disabled={!lcUser || lcLoading} className="font-mono shrink-0">
                    TEST
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="font-mono text-xs uppercase text-muted-foreground flex items-center gap-2">
                  <Github className="w-4 h-4 text-primary" /> GitHub Username
                </Label>
                <div className="flex gap-2">
                  <Input 
                    value={ghUser} 
                    onChange={(e) => setGhUser(e.target.value)} 
                    onBlur={handlePreviewGh}
                    onKeyDown={(e) => e.key === 'Enter' && handlePreviewGh()}
                    placeholder="e.g. torvalds"
                    className="font-mono bg-background" 
                  />
                  <Button variant="outline" onClick={handlePreviewGh} disabled={!ghUser || ghLoading} className="font-mono shrink-0">
                    TEST
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-secondary/50 border-t border-border pt-6">
              <Button onClick={handleSave} disabled={updateProfile.isPending} className="neon-button w-full font-mono font-bold">
                <Save className="w-4 h-4 mr-2" />
                WRITE CONFIGURATION
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Previews */}
        <div className="space-y-6">
          <h3 className="font-mono text-sm uppercase tracking-widest text-muted-foreground pb-2 border-b border-border">Connection Status</h3>
          
          {/* LeetCode Status */}
          <Card className={`border ${lcData?.ok ? 'border-chart-1/50 bg-chart-1/5' : lcData?.ok === false ? 'border-chart-3/50 bg-chart-3/5' : 'border-border bg-card'} shadow-none`}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Code className="w-5 h-5 text-primary" />
                  <CardTitle className="font-mono text-base">LeetCode Connection</CardTitle>
                </div>
                {lcLoading ? <Globe className="w-4 h-4 animate-spin text-muted-foreground" /> : 
                 lcData?.ok ? <CheckCircle2 className="w-5 h-5 text-chart-1" /> : 
                 lcData?.ok === false ? <XCircle className="w-5 h-5 text-chart-3" /> : null}
              </div>
            </CardHeader>
            <CardContent>
              {lcLoading ? (
                <div className="space-y-2 py-2">
                  <Skeleton className="h-4 w-3/4 bg-primary/20" />
                  <Skeleton className="h-4 w-1/2 bg-primary/20" />
                </div>
              ) : lcData?.ok ? (
                <div className="space-y-3 font-mono text-sm">
                  <div className="text-chart-1 text-xs uppercase tracking-wider mb-2">Link Established</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-xs text-muted-foreground">Total Solved</div>
                      <div className="text-xl font-bold">{lcData.totalSolved}</div>
                    </div>
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-xs text-muted-foreground">Ranking</div>
                      <div className="text-xl font-bold">{lcData.ranking ? `#${lcData.ranking.toLocaleString()}` : 'Unranked'}</div>
                    </div>
                  </div>
                  <div className="flex justify-between text-xs mt-2 px-1">
                    <span className="text-chart-1">E: {lcData.easySolved}</span>
                    <span className="text-chart-2">M: {lcData.mediumSolved}</span>
                    <span className="text-chart-3">H: {lcData.hardSolved}</span>
                  </div>
                </div>
              ) : lcData?.ok === false ? (
                <div className="font-mono text-sm text-chart-3 flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{lcData.message || 'Connection failed. Verify username.'}</span>
                </div>
              ) : (
                <div className="text-sm font-mono text-muted-foreground italic">Awaiting input...</div>
              )}
            </CardContent>
          </Card>

          {/* GitHub Status */}
          <Card className={`border ${ghData?.ok ? 'border-chart-1/50 bg-chart-1/5' : ghData?.ok === false ? 'border-chart-3/50 bg-chart-3/5' : 'border-border bg-card'} shadow-none`}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Github className="w-5 h-5 text-primary" />
                  <CardTitle className="font-mono text-base">GitHub Connection</CardTitle>
                </div>
                {ghLoading ? <Globe className="w-4 h-4 animate-spin text-muted-foreground" /> : 
                 ghData?.ok ? <CheckCircle2 className="w-5 h-5 text-chart-1" /> : 
                 ghData?.ok === false ? <XCircle className="w-5 h-5 text-chart-3" /> : null}
              </div>
            </CardHeader>
            <CardContent>
              {ghLoading ? (
                <div className="space-y-2 py-2">
                  <Skeleton className="h-4 w-3/4 bg-primary/20" />
                  <Skeleton className="h-4 w-1/2 bg-primary/20" />
                </div>
              ) : ghData?.ok ? (
                <div className="space-y-3 font-mono text-sm">
                  <div className="text-chart-1 text-xs uppercase tracking-wider mb-2">Link Established</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-xs text-muted-foreground">Commits Today</div>
                      <div className="text-xl font-bold">{ghData.commitsToday}</div>
                    </div>
                    <div className="bg-background border border-border p-2 rounded">
                      <div className="text-xs text-muted-foreground">Repos Touched</div>
                      <div className="text-xl font-bold">{ghData.reposTouchedToday}</div>
                    </div>
                  </div>
                </div>
              ) : ghData?.ok === false ? (
                <div className="font-mono text-sm text-chart-3 flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{ghData.message || 'Connection failed. Verify username.'}</span>
                </div>
              ) : (
                <div className="text-sm font-mono text-muted-foreground italic">Awaiting input...</div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
