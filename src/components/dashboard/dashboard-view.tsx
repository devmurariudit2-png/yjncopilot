'use client';

import { useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  FileText,
  Clock,
  FolderOpen,
  Search,
  MessageSquare,
  Upload,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAppStore } from '@/store/app-store';
import { CATEGORY_MAP } from '@/lib/constants';
import type { Scheme, Application } from '@/types';

// ---------------------------------------------------------------------------
// Animation helpers
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

// ---------------------------------------------------------------------------
// Deadline helpers
// ---------------------------------------------------------------------------

function getDaysRemaining(deadline?: string): number | null {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (isNaN(d.getTime())) return null;
  const diff = d.getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function getDeadlineSchemes(schemes: Scheme[]): Scheme[] {
  return schemes
    .filter((s) => {
      const days = getDaysRemaining(s.deadline);
      return days !== null && days >= 0 && days <= 30;
    })
    .sort((a, b) => (getDaysRemaining(a.deadline) ?? 0) - (getDaysRemaining(b.deadline) ?? 0));
}

// ---------------------------------------------------------------------------
// Eligibility helper (inlined to avoid store method dependency issues)
// ---------------------------------------------------------------------------

function computeEligibleSchemes(schemes: Scheme[], profile: { age: number; gender: string; category: string; income?: number; state: string; educationLevel?: string } | null): Scheme[] {
  if (!profile) return [];
  return schemes
    .map((s) => {
      let score = 0;
      let maxScore = 0;

      if (s.eligibilityAge) {
        maxScore += 20;
        const ageRange = s.eligibilityAge.toLowerCase();
        const rangeMatch = ageRange.match(/(\d+)\s*[-–]\s*(\d+)/);
        const aboveMatch = ageRange.match(/above\s*(\d+)/);
        const belowMatch = ageRange.match(/below\s*(\d+)/);
        const plusMatch = ageRange.match(/(\d+)\s*\+/);
        let eligible = false;
        if (rangeMatch) eligible = profile.age >= Number(rangeMatch[1]) && profile.age <= Number(rangeMatch[2]);
        else if (aboveMatch) eligible = profile.age > Number(aboveMatch[1]);
        else if (belowMatch) eligible = profile.age < Number(belowMatch[1]);
        else if (plusMatch) eligible = profile.age >= Number(plusMatch[1]);
        if (eligible) score += 20;
      }

      if (s.eligibilityGender) {
        maxScore += 15;
        const g = s.eligibilityGender.toLowerCase();
        if (g === 'any' || g === 'all' || g.includes(profile.gender.toLowerCase())) score += 15;
      }

      if (s.eligibilityCategory) {
        maxScore += 15;
        const c = s.eligibilityCategory.toLowerCase();
        if (c === 'any' || c === 'all' || c.includes(profile.category.toLowerCase())) score += 15;
      }

      if (s.eligibilityIncome && profile.income) {
        maxScore += 20;
        const inc = s.eligibilityIncome.toLowerCase();
        const lakhMatch = inc.match(/([\d.]+)\s*lakh/);
        const numberMatch = inc.match(/below\s*([\d,]+)/);
        let limit = Infinity;
        if (lakhMatch) limit = Number(lakhMatch[1]) * 100000;
        else if (numberMatch) limit = Number(numberMatch[1].replace(/,/g, ''));
        if (profile.income <= limit) score += 20;
      }

      if (!s.stateSpecific) {
        maxScore += 15;
        score += 15;
      } else if (s.states) {
        maxScore += 15;
        const stateList = s.states.toLowerCase().split(',').map((st) => st.trim());
        if (stateList.includes(profile.state.toLowerCase())) score += 15;
      }

      if (s.eligibilityEducation && profile.educationLevel) {
        maxScore += 15;
        const e = s.eligibilityEducation.toLowerCase();
        if (e === 'any' || e === 'all' || e.includes(profile.educationLevel.toLowerCase())) score += 15;
      }

      if (maxScore === 0) return { ...s, matchScore: 50 };
      return { ...s, matchScore: Math.round((score / maxScore) * 100) };
    })
    .filter((s) => (s.matchScore ?? 0) >= 50)
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
}

// ---------------------------------------------------------------------------
// Status colour / label helpers
// ---------------------------------------------------------------------------

function statusColor(status: Application['status']): string {
  switch (status) {
    case 'approved':
      return 'text-emerald-600';
    case 'submitted':
      return 'text-blue-600';
    case 'in_progress':
      return 'text-amber-600';
    case 'rejected':
      return 'text-red-600';
    default:
      return 'text-muted-foreground';
  }
}

function statusLabel(status: Application['status']): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Dashboard View
// ---------------------------------------------------------------------------

export default function DashboardView() {
  const profile = useAppStore((s) => s.profile);
  const schemes = useAppStore((s) => s.schemes);
  const applications = useAppStore((s) => s.applications);
  const documentsCount = useAppStore((s) => s.documents.length);
  const setCurrentView = useAppStore((s) => s.setCurrentView);
  const selectScheme = useAppStore((s) => s.selectScheme);

  const hasLoaded = useRef(false);

  // Fetch schemes + applications on mount if empty
  useEffect(() => {
    if (hasLoaded.current) return;
    hasLoaded.current = true;

    const load = async () => {
      const { schemes: currentSchemes, applications: currentApps, documents: currentDocs, setSchemes, setApplications, setDocuments } = useAppStore.getState();
      if (currentSchemes.length === 0) {
        try {
          const res = await fetch('/api/schemes?limit=100');
          if (res.ok) {
            const json = await res.json();
            if (json.success) setSchemes(json.data.schemes);
          }
        } catch { /* ignore */ }
      }
      if (currentApps.length === 0) {
        try {
          const res = await fetch('/api/applications?userId=demo-user-001');
          if (res.ok) {
            const json = await res.json();
            if (json.success) setApplications(json.data);
          }
        } catch { /* ignore */ }
      }
      if (currentDocs.length === 0) {
        try {
          const res = await fetch('/api/documents?userId=demo-user-001');
          if (res.ok) {
            const json = await res.json();
            if (json.success) setDocuments(json.data);
          }
        } catch { /* ignore */ }
      }
    };
    load();
  }, []);

  // Derived data
  const eligibleSchemes = useMemo(() => computeEligibleSchemes(schemes, profile), [schemes, profile]);
  const topEligible = eligibleSchemes.slice(0, 5);
  const activeApplications = useMemo(() => applications.filter((a) => a.status === 'in_progress'), [applications]);
  const deadlineSchemes = useMemo(() => getDeadlineSchemes(schemes), [schemes]);

  const stats = useMemo(
    () => [
      {
        label: 'Eligible Schemes',
        value: eligibleSchemes.length,
        icon: GraduationCap,
        color: 'text-emerald-600',
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
      },
      {
        label: 'Applications In Progress',
        value: activeApplications.length,
        icon: FileText,
        color: 'text-orange-600',
        bg: 'bg-orange-50 dark:bg-orange-950/40',
      },
      {
        label: 'Upcoming Deadlines',
        value: deadlineSchemes.length,
        icon: Clock,
        color: 'text-red-600',
        bg: 'bg-red-50 dark:bg-red-950/40',
      },
      {
        label: 'Documents Uploaded',
        value: documentsCount,
        icon: FolderOpen,
        color: 'text-blue-600',
        bg: 'bg-blue-50 dark:bg-blue-950/40',
      },
    ],
    [eligibleSchemes.length, activeApplications.length, deadlineSchemes.length, documentsCount]
  );

  const name = profile?.name || 'User';

  return (
    <motion.div
      className="space-y-8 p-4 md:p-6 lg:p-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Welcome Section ──────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Namaste, {name}! 🙏
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here are your personalized scheme recommendations
        </p>
      </motion.div>

      {/* ── Stats Row ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <motion.div key={stat.label} variants={itemVariants}>
            <Card className="relative overflow-hidden">
              <CardContent className="flex items-center gap-4 p-4 md:p-6">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.bg}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold md:text-3xl">{stat.value}</p>
                  <p className="truncate text-xs text-muted-foreground md:text-sm">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ── Two-column grid for larger sections ──────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Top Eligible Schemes ────────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold md:text-lg">
                Top Eligible Schemes
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-emerald-600"
                onClick={() => setCurrentView('schemes')}
              >
                View All <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 pb-4">
              {topEligible.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
                    <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Complete your profile to see personalized recommendations
                  </p>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setCurrentView('profile')}
                  >
                    Complete Profile
                  </Button>
                </div>
              ) : (
                topEligible.map((scheme) => {
                  const cat = CATEGORY_MAP[scheme.category];
                  return (
                    <button
                      key={scheme.id}
                      className="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
                      onClick={() => {
                        selectScheme(scheme);
                        setCurrentView('scheme-detail');
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium">{scheme.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {scheme.ministry}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {cat && (
                          <Badge
                            variant="secondary"
                            className={`${cat.color} text-white text-[10px]`}
                          >
                            {cat.name}
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className="text-emerald-600 border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 text-[10px]"
                        >
                          {scheme.matchScore}% match
                        </Badge>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Active Applications ────────────────────────────────── */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold md:text-lg">
                Active Applications
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-emerald-600"
                onClick={() => setCurrentView('applications')}
              >
                View All <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 pb-4">
              {activeApplications.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/40">
                    <FileText className="h-7 w-7 text-amber-500" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    No active applications yet. Explore schemes to get started!
                  </p>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setCurrentView('schemes')}
                  >
                    Find Schemes
                  </Button>
                </div>
              ) : (
                activeApplications.map((app) => {
                  const schemeName =
                    app.scheme?.name || schemes.find((s) => s.id === app.schemeId)?.name || 'Unknown Scheme';
                  return (
                    <div
                      key={app.id}
                      className="rounded-lg border p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{schemeName}</p>
                        <Badge
                          variant="outline"
                          className={statusColor(app.status)}
                        >
                          {statusLabel(app.status)}
                        </Badge>
                      </div>
                      <Progress value={app.progress} className="h-2" />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {app.progress}% complete
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs text-emerald-600"
                          onClick={() => setCurrentView('form-filling')}
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ── Upcoming Deadlines ───────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold md:text-lg">
              Upcoming Deadlines
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-600"
              onClick={() => setCurrentView('deadlines')}
            >
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {deadlineSchemes.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
                  <Clock className="h-7 w-7 text-emerald-500" />
                </div>
                <p className="text-sm text-muted-foreground">
                  No upcoming deadlines in the next 30 days. You&#39;re all set!
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {deadlineSchemes.map((scheme) => {
                  const days = getDaysRemaining(scheme.deadline) ?? 0;
                  const cat = CATEGORY_MAP[scheme.category];
                  const urgency =
                    days <= 3
                      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900'
                      : days <= 7
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900';
                  return (
                    <button
                      key={scheme.id}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 ${urgency}`}
                      onClick={() => {
                        selectScheme(scheme);
                        setCurrentView('scheme-detail');
                      }}
                    >
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{scheme.name}</p>
                        <div className="mt-1 flex items-center gap-2">
                          {cat && (
                            <Badge variant="secondary" className={`${cat.color} text-white text-[10px]`}>
                              {cat.name}
                            </Badge>
                          )}
                          <span className="text-xs font-semibold">
                            {days === 0 ? 'Last day!' : `${days} day${days !== 1 ? 's' : ''} left`}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Quick Actions ────────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold md:text-lg">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Button
                variant="outline"
                className="h-auto flex-col gap-2 py-4"
                onClick={() => setCurrentView('schemes')}
              >
                <Search className="h-5 w-5 text-emerald-600" />
                <span className="text-xs">Find Schemes</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto flex-col gap-2 py-4"
                onClick={() => setCurrentView('chat')}
              >
                <MessageSquare className="h-5 w-5 text-emerald-600" />
                <span className="text-xs">Ask AI Copilot</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto flex-col gap-2 py-4"
                onClick={() => setCurrentView('documents')}
              >
                <Upload className="h-5 w-5 text-emerald-600" />
                <span className="text-xs">Upload Documents</span>
              </Button>
              <Button
                variant="outline"
                className="h-auto flex-col gap-2 py-4"
                onClick={() => setCurrentView('schemes')}
              >
                <Sparkles className="h-5 w-5 text-emerald-600" />
                <span className="text-xs">Check Eligibility</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
