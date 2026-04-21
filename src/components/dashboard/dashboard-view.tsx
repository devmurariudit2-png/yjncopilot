'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  TrendingUp,
  IndianRupee,
  Bot,
  FileCheck,
  Inbox,
  CalendarCheck,
  Quote,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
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
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

// ---------------------------------------------------------------------------
// Time-of-day greeting
// ---------------------------------------------------------------------------

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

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
      return 'text-teal-600';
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
// Success Stories mock data
// ---------------------------------------------------------------------------

const successStories = [
  {
    name: 'Sunita Devi',
    state: 'Rajasthan',
    scheme: 'PM Awas Yojana',
    benefit: '₹1.3 Lakh',
    quote: 'अब हमारे पास अपना घर है! योजना ने जीवन बदल दिया।',
    emoji: '🏠',
  },
  {
    name: 'Rajesh Kumar',
    state: 'Bihar',
    scheme: 'PM Kisan Yojana',
    benefit: '₹6,000/year',
    quote: 'किसानों के लिए यह योजना वरदान है। बैंक खाते में सीधे पैसे आते हैं।',
    emoji: '🌾',
  },
  {
    name: 'Priya Sharma',
    state: 'Madhya Pradesh',
    scheme: 'Sukanya Samriddhi Yojana',
    benefit: '₹9.2% Interest',
    quote: 'बेटी की पढ़ाई के लिए बेहतरीन बचत योजना। भविष्य सुरक्षित है।',
    emoji: '👧',
  },
];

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
  const [isInitialLoading, setIsInitialLoading] = useState(true);

  // Fetch schemes + applications on mount if empty
  useEffect(() => {
    if (hasLoaded.current) return;
    hasLoaded.current = true;

    const load = async () => {
      const { schemes: currentSchemes, applications: currentApps, documents: currentDocs, setSchemes, setApplications, setDocuments } = useAppStore.getState();
      const promises: Promise<void>[] = [];

      if (currentSchemes.length === 0) {
        promises.push(
          fetch('/api/schemes?limit=100')
            .then(async (res) => {
              if (res.ok) {
                const json = await res.json();
                if (json.success) setSchemes(json.data.schemes);
              }
            })
            .catch(() => {})
        );
      }
      if (currentApps.length === 0) {
        promises.push(
          fetch('/api/applications?userId=demo-user-001')
            .then(async (res) => {
              if (res.ok) {
                const json = await res.json();
                if (json.success) setApplications(json.data);
              }
            })
            .catch(() => {})
        );
      }
      if (currentDocs.length === 0) {
        promises.push(
          fetch('/api/documents?userId=demo-user-001')
            .then(async (res) => {
              if (res.ok) {
                const json = await res.json();
                if (json.success) setDocuments(json.data);
              }
            })
            .catch(() => {})
        );
      }

      await Promise.all(promises);
      setIsInitialLoading(false);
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
        emoji: '🏛️',
        value: eligibleSchemes.length,
        icon: GraduationCap,
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-900/30',
        gradient: 'from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/10',
        trend: eligibleSchemes.length > 0 ? '+2 this week' : undefined,
        trendColor: 'text-emerald-600 dark:text-emerald-400',
      },
      {
        label: 'In Progress',
        emoji: '📝',
        value: activeApplications.length,
        icon: FileText,
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-900/30',
        gradient: 'from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/10',
        trend: activeApplications.length > 0 ? '1 updated' : undefined,
        trendColor: 'text-amber-600 dark:text-amber-400',
      },
      {
        label: 'Upcoming Deadlines',
        emoji: '⏰',
        value: deadlineSchemes.length,
        icon: Clock,
        color: 'text-red-600 dark:text-red-400',
        bg: 'bg-red-50 dark:bg-red-900/30',
        gradient: 'from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/10',
        trend: deadlineSchemes.length > 0 ? 'Act soon' : undefined,
        trendColor: 'text-red-600 dark:text-red-400',
      },
      {
        label: 'Documents',
        emoji: '📂',
        value: documentsCount,
        icon: FolderOpen,
        color: 'text-teal-600 dark:text-teal-400',
        bg: 'bg-teal-50 dark:bg-teal-900/30',
        gradient: 'from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/10',
        trend: documentsCount > 0 ? `${documentsCount} ready` : undefined,
        trendColor: 'text-teal-600 dark:text-teal-400',
      },
    ],
    [eligibleSchemes.length, activeApplications.length, deadlineSchemes.length, documentsCount]
  );

  // Quick actions
  const quickActions = useMemo(
    () => [
      { label: 'Find Schemes', emoji: '🔍', icon: Search, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/30', view: 'schemes' as const },
      { label: 'Ask AI Copilot', emoji: '🤖', icon: Bot, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-900/30', view: 'chat' as const },
      { label: 'Upload Documents', emoji: '📄', icon: Upload, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/30', view: 'documents' as const },
      { label: 'Check Eligibility', emoji: '✅', icon: Sparkles, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/30', view: 'schemes' as const },
    ],
    []
  );

  // Recent activity (derived from applications)
  const recentActivity = useMemo(() => {
    const items: { id: string; text: string; time: string; icon: React.ElementType; color: string }[] = [];

    // Latest applications
    const sorted = [...applications].sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    });

    for (const app of sorted.slice(0, 3)) {
      const schemeName = app.scheme?.name || schemes.find((s) => s.id === app.schemeId)?.name || 'A scheme';
      const statusText = app.status === 'in_progress' ? 'Application in progress' : app.status === 'submitted' ? 'Application submitted' : app.status === 'approved' ? 'Application approved' : 'Application updated';
      const icon = app.status === 'approved' ? CheckCircle2 : app.status === 'submitted' ? FileCheck : FileText;
      const color = app.status === 'approved' ? 'text-emerald-500' : app.status === 'submitted' ? 'text-teal-500' : 'text-amber-500';

      const timeAgo = app.updatedAt ? getTimeAgo(new Date(app.updatedAt)) : 'Recently';

      items.push({
        id: app.id,
        text: `${statusText} — ${schemeName}`,
        time: timeAgo,
        icon,
        color,
      });
    }

    // If no activity, show a placeholder
    if (items.length === 0) {
      items.push({
        id: 'welcome',
        text: 'Welcome! Start by exploring government schemes',
        time: 'Now',
        icon: Sparkles,
        color: 'text-emerald-500',
      });
    }

    return items;
  }, [applications, schemes]);

  const name = profile?.name || 'User';

  // ─── Skeleton loading state ────────────────────────────────────────
  if (isInitialLoading) {
    return (
      <div className="space-y-8 p-4 md:p-6 lg:p-8">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="flex items-center gap-4 p-4 md:p-6">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-8 w-12" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-5 w-40" />
              </CardHeader>
              <CardContent className="space-y-3">
                {Array.from({ length: 3 }).map((_, j) => (
                  <Skeleton key={j} className="h-14 w-full rounded-lg" />
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-8 p-4 md:p-6 lg:p-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Decorative India Banner ──────────────────────────────── */}
      <motion.div variants={itemVariants} className="relative">
        <Card className="overflow-hidden border-emerald-200/60 dark:border-emerald-800/30">
          <div className="absolute inset-0 bg-gradient-to-r from-[#FF9933]/5 via-white/10 to-[#138808]/5" />
          <CardContent className="relative flex items-center gap-4 p-5">
            <span className="text-4xl">🪷</span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                {getGreeting()}, {name}! 🙏
              </h1>
              <p className="mt-1 text-muted-foreground">
                {eligibleSchemes.length > 0
                  ? `You have ${eligibleSchemes.length} eligible scheme${eligibleSchemes.length !== 1 ? 's' : ''} based on your profile 🎯`
                  : 'Complete your profile to see personalized scheme recommendations 🪷'}
              </p>
              <p className="mt-1 text-xs text-emerald-600/70 dark:text-emerald-400/70 italic">
                "सबका साथ, सबका विकास" — Together, we grow 🇮🇳
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Stats Row ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <motion.div key={stat.label} variants={itemVariants}>
            <Card className="relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-60`} />
              {/* Tricolor left border accent */}
              <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl" style={{background: 'linear-gradient(to bottom, #FF9933, #FFFFFF, #138808)'}} />
              <CardContent className="relative flex items-center gap-4 p-5">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.bg}`}>
                  <span className="text-xl">{stat.emoji}</span>
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold md:text-3xl dark:text-gray-100">{stat.value}</p>
                  <p className="truncate text-xs text-muted-foreground md:text-sm">{stat.label}</p>
                  {stat.trend && (
                    <div className="mt-0.5 flex items-center gap-1">
                      <TrendingUp className={`h-3 w-3 ${stat.trendColor}`} />
                      <span className={`text-[10px] font-medium ${stat.trendColor}`}>{stat.trend}</span>
                    </div>
                  )}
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
          <Card className="h-full dark:bg-gray-900">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100">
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
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/30">
                    <GraduationCap className="h-7 w-7 text-emerald-500 dark:text-emerald-400" />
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
                      className="flex w-full items-start gap-3 rounded-lg border dark:border-gray-700 p-3 text-left transition-colors hover:bg-muted/50 hover:shadow-md hover:-translate-y-0.5 transition-all"
                      onClick={() => {
                        selectScheme(scheme);
                        setCurrentView('scheme-detail');
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="line-clamp-2 text-sm font-medium" title={scheme.name}>{scheme.name}</p>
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
          <Card className="h-full dark:bg-gray-900">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100">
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
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/30">
                    <Inbox className="h-7 w-7 text-amber-500 dark:text-amber-400" />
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
                      className="rounded-lg border border-border dark:border-gray-700 bg-card dark:bg-gray-800/50 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="line-clamp-2 text-sm font-medium" title={schemeName}>{schemeName}</p>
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
                          className="h-7 text-xs text-emerald-600 dark:text-emerald-400"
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
        <Card className="dark:bg-gray-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100">
              Upcoming Deadlines
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-600 dark:text-emerald-400"
              onClick={() => setCurrentView('deadlines')}
            >
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {deadlineSchemes.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/30">
                  <CalendarCheck className="h-7 w-7 text-emerald-500 dark:text-emerald-400" />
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
                      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800'
                      : days <= 7
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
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
                        <p className="line-clamp-2 text-sm font-medium" title={scheme.name}>{scheme.name}</p>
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
        <Card className="dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {quickActions.map((action) => (
                <Button
                  key={action.label}
                  variant="outline"
                  className="group h-auto flex-col gap-2 py-5 transition-all hover:shadow-md hover:border-emerald-200 dark:hover:border-emerald-800 hover:scale-[1.02] active:scale-[0.98]"
                  onClick={() => setCurrentView(action.view)}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.bg} transition-transform group-hover:scale-110`}>
                    <span className="text-lg">{action.emoji}</span>
                  </div>
                  <span className="text-xs font-medium">{action.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Recent Activity ──────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100">
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.map((item) => {
                const ItemIcon = item.icon;
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border dark:border-gray-700 p-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted dark:bg-gray-800">
                      <ItemIcon className={`h-4 w-4 ${item.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm">{item.text}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{item.time}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Success Stories ──────────────────────────────────────── */}
      <motion.div variants={itemVariants}>
        <Card className="dark:bg-gray-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold md:text-lg dark:text-gray-100 flex items-center gap-2">
              Success Stories / सफलता की कहानियाँ 🌟
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {successStories.map((story) => (
                <div
                  key={story.name}
                  className="relative flex flex-col gap-3 rounded-lg border-2 p-4 transition-all hover:shadow-md hover:-translate-y-0.5"
                  style={{
                    borderImage: 'linear-gradient(to right, #FF9933, white, #138808) 1',
                    borderWidth: '2px',
                    borderStyle: 'solid',
                  }}
                >
                  {/* Emoji + Name + State */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xl dark:bg-emerald-900/30">
                      {story.emoji}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold dark:text-gray-100">{story.name}</p>
                      <p className="text-xs text-muted-foreground">{story.state}</p>
                    </div>
                  </div>

                  {/* Scheme + Benefit */}
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="secondary"
                      className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    >
                      {story.scheme}
                    </Badge>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {story.benefit}
                    </span>
                  </div>

                  {/* Quote */}
                  <div className="flex items-start gap-2 rounded-md bg-muted/50 p-2.5 dark:bg-gray-800/50">
                    <Quote className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500/60" />
                    <p className="text-xs leading-relaxed text-muted-foreground italic">
                      {story.quote}
                    </p>
                  </div>

                  {/* Trophy badge */}
                  <div className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-sm dark:bg-amber-900/40">
                    🏆
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Time ago helper
// ---------------------------------------------------------------------------

function getTimeAgo(date: Date): string {
  const now = Date.now();
  const then = date.getTime();
  const diffMs = now - then;

  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}
