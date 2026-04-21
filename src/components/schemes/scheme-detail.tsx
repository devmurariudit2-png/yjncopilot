'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  FileText,
  Sparkles,
  Loader2,
  Globe,
  Users,
  IndianRupee,
  AlertCircle,
  MessageSquare,
  Heart,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useAppStore } from '@/store/app-store';
import { CATEGORY_MAP } from '@/lib/constants';
import type { Scheme } from '@/types';

// ---------------------------------------------------------------------------
// Deadline helpers
// ---------------------------------------------------------------------------

function getDaysRemaining(deadline?: string): number | null {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

// ---------------------------------------------------------------------------
// Match Score Ring
// ---------------------------------------------------------------------------

function MatchRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
  const textColor =
    score >= 80
      ? 'text-emerald-600'
      : score >= 60
        ? 'text-amber-600'
        : 'text-red-600';

  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted/20"
        />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-3xl font-bold ${textColor}`}>{score}%</span>
        <span className="text-[10px] text-muted-foreground">Match</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eligibility criterion row
// ---------------------------------------------------------------------------

function CriterionRow({ label, meets }: { label: string; meets: boolean | null }) {
  return (
    <div className="flex items-start gap-2 py-2">
      {meets === true ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
      ) : meets === false ? (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
      )}
      <span className="text-sm">{label}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Parse helpers for eligibility checking
// ---------------------------------------------------------------------------

function checkAge(profileAge: number, eligibilityAge?: string): boolean | null {
  if (!eligibilityAge) return null;
  const str = eligibilityAge.toLowerCase();
  const rangeMatch = str.match(/(\d+)\s*[-–]\s*(\d+)/);
  const aboveMatch = str.match(/above\s*(\d+)/);
  const belowMatch = str.match(/below\s*(\d+)/);
  const plusMatch = str.match(/(\d+)\s*\+/);

  if (rangeMatch) return profileAge >= Number(rangeMatch[1]) && profileAge <= Number(rangeMatch[2]);
  if (aboveMatch) return profileAge > Number(aboveMatch[1]);
  if (belowMatch) return profileAge < Number(belowMatch[1]);
  if (plusMatch) return profileAge >= Number(plusMatch[1]);
  return null;
}

function checkGender(profileGender: string, eligibilityGender?: string): boolean | null {
  if (!eligibilityGender) return null;
  const req = eligibilityGender.toLowerCase();
  if (req === 'any' || req === 'all') return true;
  return req.includes(profileGender.toLowerCase());
}

function checkCategory(profileCategory: string, eligibilityCategory?: string): boolean | null {
  if (!eligibilityCategory) return null;
  const req = eligibilityCategory.toLowerCase();
  if (req === 'any' || req === 'all') return true;
  return req.includes(profileCategory.toLowerCase());
}

function checkIncome(profileIncome: number | undefined, eligibilityIncome?: string): boolean | null {
  if (!eligibilityIncome || !profileIncome) return null;
  const str = eligibilityIncome.toLowerCase();
  const lakhMatch = str.match(/([\d.]+)\s*lakh/);
  const numberMatch = str.match(/below\s*([\d,]+)/);
  let limit = Infinity;
  if (lakhMatch) limit = Number(lakhMatch[1]) * 100000;
  else if (numberMatch) limit = Number(numberMatch[1].replace(/,/g, ''));
  if (limit === Infinity) return null;
  return profileIncome <= limit;
}

// ---------------------------------------------------------------------------
// Scheme Detail View
// ---------------------------------------------------------------------------

export default function SchemeDetail() {
  const selectedScheme = useAppStore((s) => s.selectedScheme);
  const profile = useAppStore((s) => s.profile);
  const schemes = useAppStore((s) => s.schemes);
  const setCurrentView = useAppStore((s) => s.setCurrentView);
  const selectScheme = useAppStore((s) => s.selectScheme);
  const addChatMessage = useAppStore((s) => s.addChatMessage);
  const addApplication = useAppStore((s) => s.addApplication);
  const favoriteSchemeIds = useAppStore((s) => s.favoriteSchemeIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hindiMode, setHindiMode] = useState(false);
  const [applying, setApplying] = useState(false);

  // All hooks MUST be called before any conditional return
  // Use selectedScheme safely - if null, we'll show a fallback below
  const scheme = selectedScheme;

  const criteria = useMemo(() => {
    if (!profile || !scheme) return [];
    const items: { label: string; meets: boolean | null }[] = [];

    if (scheme.eligibilityAge) {
      items.push({
        label: `Age: ${scheme.eligibilityAge} — Your age: ${profile.age}`,
        meets: checkAge(profile.age, scheme.eligibilityAge),
      });
    }
    if (scheme.eligibilityGender) {
      items.push({
        label: `Gender: ${scheme.eligibilityGender} — Your gender: ${profile.gender}`,
        meets: checkGender(profile.gender, scheme.eligibilityGender),
      });
    }
    if (scheme.eligibilityCategory) {
      items.push({
        label: `Category: ${scheme.eligibilityCategory} — Your category: ${profile.category}`,
        meets: checkCategory(profile.category, scheme.eligibilityCategory),
      });
    }
    if (scheme.eligibilityIncome) {
      items.push({
        label: `Income: ${scheme.eligibilityIncome} — Your income: ₹${(profile.income ?? 0).toLocaleString()}`,
        meets: checkIncome(profile.income, scheme.eligibilityIncome),
      });
    }
    if (scheme.eligibilityEducation) {
      const eduReq = scheme.eligibilityEducation.toLowerCase();
      const meets =
        eduReq === 'any' ||
        eduReq === 'all' ||
        (profile.educationLevel?.toLowerCase().includes(eduReq) ?? false);
      items.push({
        label: `Education: ${scheme.eligibilityEducation} — Your education: ${profile.educationLevel || 'Not specified'}`,
        meets: profile.educationLevel ? meets : null,
      });
    }
    if (scheme.eligibilityOther) {
      items.push({
        label: `Other: ${scheme.eligibilityOther}`,
        meets: null, // can't auto-determine
      });
    }

    return items;
  }, [profile, scheme]);

  const requiredDocs = useMemo(() => {
    if (!scheme?.documentsRequired) return [];
    return scheme.documentsRequired.split(',').map((d) => d.trim()).filter(Boolean);
  }, [scheme]);

  const appSteps = useMemo(() => {
    if (!scheme?.applicationProcess) return [];
    return scheme.applicationProcess.split(/[.;]\s*/).filter((s) => s.trim().length > 0);
  }, [scheme]);

  // Redirect if no scheme selected - AFTER all hooks
  if (!scheme) {
    return (
      <div className="flex flex-col items-center gap-4 py-20">
        <p className="text-muted-foreground">No scheme selected.</p>
        <Button onClick={() => setCurrentView('schemes')} className="bg-emerald-600 hover:bg-emerald-700">
          Browse Schemes
        </Button>
      </div>
    );
  }

  const cat = CATEGORY_MAP[scheme.category];
  const daysRemaining = getDaysRemaining(scheme.deadline);
  const hasProfile = !!profile;
  const isFavorite = favoriteSchemeIds.includes(scheme.id);

  // AI Explanation
  const fetchAIExplanation = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const prompt = hindiMode
        ? `निम्नलिखित भारत सरकारी योजना को बहुत ही सरल हिंदी में समझाएं ताकि एक सामान्य व्यक्ति भी समझ सके। योजना का नाम: ${scheme.name}. ${scheme.nameHindi ? `हिंदी नाम: ${scheme.nameHindi}.` : ''} विवरण: ${scheme.description}. लाभ: ${scheme.benefits}. पात्रता: आयु ${scheme.eligibilityAge || 'N/A'}, लिंग ${scheme.eligibilityGender || 'N/A'}, श्रेणी ${scheme.eligibilityCategory || 'N/A'}, आय ${scheme.eligibilityIncome || 'N/A'}. आवेदन प्रक्रिया: ${scheme.applicationProcess}.`
        : `Explain the following Indian government scheme in very simple language so a common person can understand it. Scheme name: ${scheme.name}. ${scheme.nameHindi ? `Hindi name: ${scheme.nameHindi}.` : ''} Description: ${scheme.description}. Benefits: ${scheme.benefits}. Eligibility: Age ${scheme.eligibilityAge || 'N/A'}, Gender ${scheme.eligibilityGender || 'N/A'}, Category ${scheme.eligibilityCategory || 'N/A'}, Income ${scheme.eligibilityIncome || 'N/A'}. Application process: ${scheme.applicationProcess}.`;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          userId: 'demo-user-001',
          schemeId: scheme.id,
        }),
      });

      if (!res.ok) throw new Error('Failed to get AI explanation');
      const json = await res.json();
      if (json.success && json.data?.response) {
        setAiExplanation(json.data.response);
      } else {
        throw new Error(json.error || 'Invalid response');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setAiLoading(false);
    }
  };

  // Apply Now
  const handleApply = async () => {
    setApplying(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user-001',
          schemeId: scheme.id,
        }),
      });
      const json = await res.json();
      if (json.success) {
        addApplication(json.data);
        setCurrentView('form-filling');
      } else {
        console.warn('Application creation:', json.error);
      }
    } catch {
      // ignore
    } finally {
      setApplying(false);
    }
  };

  // Ask AI about this scheme
  const handleAskAI = () => {
    addChatMessage({
      id: crypto.randomUUID(),
      role: 'user',
      content: `Tell me about the ${scheme.name} scheme and whether I'm eligible`,
      timestamp: new Date(),
      context: { schemeId: scheme.id, schemeName: scheme.name },
    });
    setCurrentView('chat');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 p-4 md:p-6 lg:p-8"
    >
      {/* ── Back Button ─────────────────────────────────────────── */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          selectScheme(null);
          setCurrentView('schemes');
        }}
        className="text-muted-foreground min-h-11 min-w-11"
      >
        <ArrowLeft className="h-4 w-4 md:mr-1" />
        <span className="hidden md:inline">Back to Schemes</span>
        <span className="md:hidden">Back</span>
      </Button>

      {/* ── Header Section ──────────────────────────────────────── */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        {/* Main content area */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {cat && (
              <Badge variant="secondary" className={`${cat.color} text-white gap-1`}>
                <span>{cat.emoji}</span>
                {cat.name}
              </Badge>
            )}
            {scheme.isOngoing && (
              <Badge variant="outline" className="text-emerald-600 border-emerald-200">
                Ongoing
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {scheme.name}
          </h1>
          {scheme.nameHindi && (
            <p className="text-lg text-muted-foreground">{scheme.nameHindi}</p>
          )}
          {scheme.shortName && (
            <p className="text-sm text-muted-foreground">
              Short Name: <span className="font-medium">{scheme.shortName}</span>
            </p>
          )}
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Globe className="h-4 w-4" />
            {scheme.ministry}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white min-h-11"
              onClick={handleApply}
              disabled={applying}
            >
              {applying ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Applying...
                </>
              ) : (
                'Apply Now'
              )}
            </Button>
            <Button variant="outline" onClick={handleAskAI} className="min-h-11">
              <MessageSquare className="mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Ask AI About This</span>
              <span className="sm:hidden">Ask AI</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => toggleFavorite(scheme.id)}
              className={`min-h-11 ${
                isFavorite
                  ? 'border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30'
                  : 'hover:text-red-500'
              }`}
            >
              <Heart className={`mr-2 h-4 w-4 ${isFavorite ? 'fill-red-500' : ''}`} />
              {isFavorite ? '♥ Saved' : '♡ Save'}
            </Button>
          </div>
        </div>

        {/* Match score + sidebar info (shown as a card on the right on desktop) */}
        <div className="flex flex-col gap-4 lg:w-80">
          {hasProfile && scheme.matchScore !== undefined && (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 p-6">
                <MatchRing score={scheme.matchScore} />
                <p className="text-sm font-medium">Eligibility Match</p>
                <p className="text-xs text-muted-foreground text-center">
                  Based on your profile, you have a {scheme.matchScore}% match with this scheme
                </p>
              </CardContent>
            </Card>
          )}

          {/* Key Benefits Card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Key Benefits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {scheme.benefitAmount && (
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {scheme.benefitAmount}
                  </span>
                </div>
              )}
              {daysRemaining !== null && daysRemaining >= 0 && (
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span
                    className={`text-sm font-medium ${
                      daysRemaining <= 3
                        ? 'text-red-600'
                        : daysRemaining <= 7
                          ? 'text-amber-600'
                          : ''
                    }`}
                  >
                    {daysRemaining === 0
                      ? 'Last day!'
                      : `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} remaining`}
                  </span>
                </div>
              )}
              <Separator />
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">
                  Required Documents
                </p>
                <ul className="space-y-1">
                  {requiredDocs.map((doc, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs">
                      <FileText className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white min-h-11"
                size="sm"
                onClick={handleApply}
                disabled={applying}
              >
                Start Application
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────────────────── */}
      <Tabs defaultValue="overview" className="space-y-4">
        <ScrollArea className="w-full whitespace-nowrap">
          <TabsList className="w-max">
            <TabsTrigger value="overview" className="min-h-9">Overview</TabsTrigger>
            <TabsTrigger value="eligibility" className="min-h-9">Eligibility</TabsTrigger>
            <TabsTrigger value="how-to-apply" className="min-h-9">How to Apply</TabsTrigger>
            <TabsTrigger value="ai-explanation" className="min-h-9">
              <Sparkles className="mr-1 h-3.5 w-3.5" />
              AI Explain
            </TabsTrigger>
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        {/* ── Overview Tab ──────────────────────────────────────── */}
        <TabsContent value="overview">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{scheme.description}</p>
                  {scheme.descriptionHindi && (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {scheme.descriptionHindi}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Benefits</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{scheme.benefits}</p>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Target Audience</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 text-emerald-500" />
                    <p className="text-sm">{scheme.targetAudience}</p>
                  </div>
                </CardContent>
              </Card>

              {scheme.applicationUrl && (
                <Card>
                  <CardContent className="p-4">
                    <a
                      href={scheme.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-emerald-600 hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Official Website
                    </a>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ── Eligibility Tab ───────────────────────────────────── */}
        <TabsContent value="eligibility">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Eligibility Criteria</CardTitle>
                </CardHeader>
                <CardContent>
                  {hasProfile ? (
                    <div className="space-y-1">
                      {criteria.map((c, i) => (
                        <CriterionRow key={i} label={c.label} meets={c.meets} />
                      ))}
                      {criteria.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                          No specific eligibility criteria defined.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {scheme.eligibilityAge && (
                        <div className="text-sm">
                          <span className="font-medium">Age:</span> {scheme.eligibilityAge}
                        </div>
                      )}
                      {scheme.eligibilityGender && (
                        <div className="text-sm">
                          <span className="font-medium">Gender:</span> {scheme.eligibilityGender}
                        </div>
                      )}
                      {scheme.eligibilityCategory && (
                        <div className="text-sm">
                          <span className="font-medium">Category:</span> {scheme.eligibilityCategory}
                        </div>
                      )}
                      {scheme.eligibilityIncome && (
                        <div className="text-sm">
                          <span className="font-medium">Income:</span> {scheme.eligibilityIncome}
                        </div>
                      )}
                      {scheme.eligibilityEducation && (
                        <div className="text-sm">
                          <span className="font-medium">Education:</span> {scheme.eligibilityEducation}
                        </div>
                      )}
                      {scheme.eligibilityOther && (
                        <div className="text-sm">
                          <span className="font-medium">Other:</span> {scheme.eligibilityOther}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground pt-2">
                        Complete your profile to see personalized eligibility checks.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-emerald-200 text-emerald-600"
                        onClick={() => setCurrentView('profile')}
                      >
                        Complete Profile
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {hasProfile && (
              <div>
                <Card>
                  <CardContent className="flex flex-col items-center gap-3 p-6">
                    <MatchRing score={scheme.matchScore ?? 0} />
                    <div className="text-center">
                      <p className="text-sm font-medium">Eligibility Summary</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {criteria.filter((c) => c.meets === true).length} of {criteria.filter((c) => c.meets !== null).length} criteria met
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── How to Apply Tab ──────────────────────────────────── */}
        <TabsContent value="how-to-apply">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Application Process</CardTitle>
                </CardHeader>
                <CardContent>
                  {appSteps.length > 0 ? (
                    <ol className="space-y-3">
                      {appSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            {i + 1}
                          </span>
                          <p className="text-sm leading-relaxed">{step}</p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {scheme.applicationProcess || 'No application process details available.'}
                    </p>
                  )}
                </CardContent>
              </Card>

              {scheme.applicationUrl && (
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <ExternalLink className="h-5 w-5 text-emerald-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">Apply Online</p>
                      <a
                        href={scheme.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-emerald-600 hover:underline break-all"
                      >
                        {scheme.applicationUrl}
                      </a>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Required Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {requiredDocs.map((doc, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        {doc}
                      </li>
                    ))}
                  </ul>
                  {requiredDocs.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No documents specified.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ── AI Explanation Tab ────────────────────────────────── */}
        <TabsContent value="ai-explanation">
          <div className="max-w-3xl space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-emerald-500" />
                  AI-Powered Explanation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    onClick={fetchAIExplanation}
                    disabled={aiLoading}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      hindiMode
                        ? 'सरल भाषा में समझाएं'
                        : 'Explain in Simple Language'
                    )}
                  </Button>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">हिंदी</span>
                    <button
                      onClick={() => setHindiMode(!hindiMode)}
                      className={`relative h-5 w-9 rounded-full transition-colors ${
                        hindiMode ? 'bg-emerald-500' : 'bg-muted'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                          hindiMode ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {aiLoading && (
                  <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
                    <p className="text-sm text-muted-foreground">
                      AI is analyzing this scheme for you...
                    </p>
                  </div>
                )}

                {aiError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                    <p className="text-sm text-red-600 dark:text-red-400">{aiError}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      onClick={fetchAIExplanation}
                    >
                      Try Again
                    </Button>
                  </div>
                )}

                {aiExplanation && !aiLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900 dark:bg-emerald-950/20"
                  >
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      {aiExplanation.split('\n').map((paragraph, i) => (
                        <p key={i} className="text-sm leading-relaxed">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  </motion.div>
                )}

                {!aiExplanation && !aiLoading && !aiError && (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
                      <Sparkles className="h-7 w-7 text-emerald-500" />
                    </div>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Click the button above to get a simple, easy-to-understand explanation of this scheme
                      {hindiMode ? ' in Hindi' : ''}.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
