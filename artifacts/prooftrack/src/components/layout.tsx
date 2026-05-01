import { Link, useLocation } from "wouter";
import { Activity, Calendar, FileText, Home, LogIn, Settings, Target, User } from "lucide-react";
import { useGetProfile, useGetActiveChallenge } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { isLoading: authLoading, isAuthenticated, login, logout } = useAuth();
  const { data: profile, isLoading: profileLoading } = useGetProfile();
  const { data: activeChallengeRes, isLoading: challengeLoading } = useGetActiveChallenge();
  
  const hasChallenge = activeChallengeRes?.challenge != null;
  const needsProfileSetup = profile && (!profile.leetcodeUsername || !profile.githubUsername);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Activity className="h-8 w-8 text-primary animate-pulse" />
          <span className="text-muted-foreground font-mono text-sm">Authenticating...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-6 text-center max-w-sm px-6">
          <div className="flex items-center gap-3 text-primary">
            <Activity className="h-10 w-10" />
            <h1 className="text-3xl font-bold font-mono tracking-tight">ProofTrack</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Accountability OS for developers. Track your grind, enforce your targets, protect your streak.
          </p>
          <Button onClick={login} size="lg" className="w-full font-mono gap-2">
            <LogIn className="h-4 w-4" />
            Sign in to begin
          </Button>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: "/", label: "Dashboard", icon: Home, show: true },
    { href: "/today", label: "Today's Verification", icon: Target, show: hasChallenge },
    { href: "/calendar", label: "Streak Calendar", icon: Calendar, show: hasChallenge },
    { href: "/feed", label: "Proof Feed", icon: FileText, show: hasChallenge },
    { href: "/challenge/new", label: "New Challenge", icon: Activity, show: !hasChallenge },
  ];

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col z-10 hidden md:flex">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2 text-primary">
            <Activity className="h-6 w-6" />
            <h1 className="text-xl font-bold tracking-tight font-mono">ProofTrack</h1>
          </div>
        </div>

        <nav className="flex-1 py-6 px-4 space-y-1">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4 px-2">
            Operations
          </div>
          
          {challengeLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            navItems.filter(i => i.show).map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}>
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })
          )}
        </nav>

        <div className="p-4 border-t border-border">
          {profileLoading ? (
            <div className="flex items-center gap-3 px-3 py-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-2 w-16" />
              </div>
            </div>
          ) : profile ? (
            <div className="space-y-1">
              <Link href="/profile" className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md transition-colors",
                location === "/profile" ? "bg-primary/10 text-primary" : "hover:bg-secondary"
              )}>
                <div className="bg-muted h-8 w-8 rounded flex items-center justify-center border border-border">
                  <User className="h-4 w-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium leading-none">{profile.displayName || "Operator"}</span>
                  <span className="text-xs text-muted-foreground font-mono mt-1">Profile & Settings</span>
                </div>
              </Link>
              <button
                onClick={logout}
                className="w-full text-left flex items-center gap-3 px-3 py-1.5 rounded-md text-xs text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors font-mono"
              >
                <LogIn className="h-3 w-3 rotate-180" />
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Banner for missing profile */}
        {needsProfileSetup && location !== "/profile" && (
          <div className="bg-destructive/10 border-b border-destructive/20 p-3 text-sm flex items-center justify-center text-destructive-foreground px-4 text-center">
            <span>Critical config missing: LeetCode and GitHub tracking are offline.</span>
            <Button variant="link" className="text-destructive font-bold h-auto p-0 ml-2" onClick={() => setLocation("/profile")}>
              Configure integrations
            </Button>
          </div>
        )}

        {/* Mobile Header */}
        <header className="md:hidden border-b border-border bg-card p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2 text-primary">
            <Activity className="h-5 w-5" />
            <span className="font-bold font-mono tracking-tight">ProofTrack</span>
          </div>
          <Link href="/profile">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
        </header>

        {/* Mobile Nav Bottom Bar - minimal */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card z-50 px-2 py-2 flex justify-around">
          {navItems.filter(i => i.show).slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={cn(
                "p-2 rounded-md flex flex-col items-center gap-1",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-mono">{item.label.split(' ')[0]}</span>
              </Link>
            )
          })}
        </div>

        <div className="flex-1 overflow-auto bg-background p-4 md:p-8 pb-20 md:pb-8">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
