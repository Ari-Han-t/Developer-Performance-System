import { Link, useLocation } from "wouter";
import { Activity, Calendar, FileText, Home, LogIn, Settings, Target, User } from "lucide-react";
import { motion } from "framer-motion";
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
      <div className="relative flex h-screen items-center justify-center overflow-hidden bg-background">
        <div className="cyber-grid absolute inset-0 opacity-60" />
        <div className="scanline absolute inset-x-0 top-0 h-28 opacity-70" />
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="future-card z-10 flex flex-col items-center gap-4 border p-8"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
            className="rounded-full border border-primary/30 p-4"
          >
            <Activity className="h-8 w-8 text-primary" />
          </motion.div>
          <span className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Authenticating...</span>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="relative flex h-screen items-center justify-center overflow-hidden bg-background px-6">
        <div className="cyber-grid absolute inset-0 opacity-70" />
        <div className="scanline absolute inset-x-0 top-0 h-28 opacity-70" />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="future-card relative z-10 flex max-w-md flex-col items-center gap-7 border p-8 text-center"
        >
          <div className="absolute left-4 top-4 h-3 w-3 border-l border-t border-primary/70" />
          <div className="absolute bottom-4 right-4 h-3 w-3 border-b border-r border-accent/70" />
          <div className="flex items-center gap-3 text-primary">
            <motion.div
              animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Activity className="h-10 w-10" />
            </motion.div>
            <h1 className="text-3xl font-bold font-mono tracking-tight text-holo">ProofTrack</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Accountability OS for developers. Track your grind, enforce your targets, protect your streak.
          </p>
          <Button onClick={login} size="lg" className="neon-button w-full font-mono gap-2">
            <LogIn className="h-4 w-4" />
            Sign in to begin
          </Button>
        </motion.div>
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
    <div className="relative flex h-screen overflow-hidden bg-background text-foreground selection:bg-primary/30">
      <div className="cyber-grid pointer-events-none absolute inset-0 opacity-45" />
      <div className="scanline pointer-events-none absolute inset-x-0 top-0 h-32 opacity-40" />
      {/* Sidebar */}
      <aside className="future-card z-10 hidden w-64 flex-col border-r border-primary/20 bg-card/75 md:flex">
        <div className="relative p-6 border-b border-primary/15">
          <div className="flex items-center gap-2 text-primary">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            >
              <Activity className="h-6 w-6" />
            </motion.div>
            <h1 className="text-xl font-bold tracking-tight font-mono text-holo">ProofTrack</h1>
          </div>
          <div className="mt-3 h-px bg-gradient-to-r from-primary/70 via-accent/60 to-transparent" />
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
                  "group relative flex items-center gap-3 overflow-hidden px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive 
                    ? "text-primary" 
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                )}>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 border border-primary/30 bg-primary/10 shadow-[0_0_22px_hsl(var(--primary)/0.18)]"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                  <Icon className="relative h-4 w-4 transition-transform group-hover:scale-110" />
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })
          )}
        </nav>

        <div className="p-4 border-t border-primary/15">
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
                "flex items-center gap-3 px-3 py-2 transition-colors",
                location === "/profile" ? "bg-primary/10 text-primary" : "hover:bg-secondary/70"
              )}>
                <div className="bg-muted h-8 w-8 flex items-center justify-center border border-primary/20 shadow-[0_0_16px_hsl(var(--primary)/0.1)]">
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
      <main className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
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
        <header className="future-card z-10 flex items-center justify-between border-b border-primary/20 bg-card/80 p-4 md:hidden">
          <div className="flex items-center gap-2 text-primary">
            <Activity className="h-5 w-5" />
            <span className="font-bold font-mono tracking-tight text-holo">ProofTrack</span>
          </div>
          <Link href="/profile">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
        </header>

        {/* Mobile Nav Bottom Bar - minimal */}
        <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-around border-t border-primary/20 bg-card/90 px-2 py-2 backdrop-blur-xl md:hidden">
          {navItems.filter(i => i.show).slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={cn(
                "relative flex flex-col items-center gap-1 p-2",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                {isActive && <span className="absolute inset-x-2 -top-2 h-px bg-primary shadow-[0_0_16px_hsl(var(--primary))]" />}
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-mono">{item.label.split(' ')[0]}</span>
              </Link>
            )
          })}
        </div>

        <div className="relative flex-1 overflow-auto p-4 pb-20 md:p-8 md:pb-8">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mx-auto w-full max-w-6xl"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
