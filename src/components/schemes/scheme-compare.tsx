'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitCompare,
  Info,
  X,
  Check,
  Minus,
  Clock,
  ArrowRight,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { CATEGORY_MAP } from '@/lib/constants';
import type { Scheme, UserProfile } from '@/types';

// =============================================================================
// Eligibility check helper (local copy to avoid store dependency issues)
// =============================================================================

function checkEligibilityCriterion(
  criterion: string | undefined,
  profileValue: string | number | undefined,
  type: 'age' | 'gender' | 'category' | 'income' | 'state' | 'education'
): 'match' | 'partial' | 'fail' | 'neutral' {
  if (!criterion) return 'neutral';
  const req = criterion.toLowerCase();

  switch (type) {
    case 'age': {
      if (!profileValue) return 'neutral';
      const age = Number(profileValue);
      const rangeMatch = req.match(/(\d+)\s*[-–]\s*(\d+)/);
      const aboveMatch = req.match(/above\s*(\d+)/);
      const belowMatch = req.match(/below\s*(\d+)/);
      const plusMatch = req.match(/(\d+)\s*\+/);
      if (rangeMatch) {
        const [, min, max] = rangeMatch.map(Number);
        return age >= min && age <= max ? 'match' : 'fail';
      } else if (aboveMatch) {
        return age > Number(aboveMatch[1]) ? 'match' : 'fail';
      } else if (belowMatch) {
        return age < Number(belowMatch[1]) ? 'match' : 'fail';
      } else if (plusMatch) {
        return age >= Number(plusMatch[1]) ? 'match' : 'fail';
      }
      return 'neutral';
    }
    case 'gender': {
      if (!profileValue) return 'neutral';
      if (req === 'any' || req === 'all') return 'match';
      return req.includes(String(profileValue).toLowerCase()) ? 'match' : 'fail';
    }
    case 'category': {
      if (!profileValue) return 'neutral';
      if (req === 'any' || req === 'all') return 'match';
      return req.includes(String(profileValue).toLowerCase()) ? 'match' : 'fail';
    }
    case 'income': {
      if (!profileValue) return 'neutral';
      const income = Number(profileValue);
      const lakhMatch = req.match(/([\d.]+)\s*lakh/);
      const numberMatch = req.match(/below\s*([\d,]+)/);
      if (lakhMatch) {
        return income <= Number(lakhMatch[1]) * 100000 ? 'match' : 'fail';
      } else if (numberMatch) {
        return income <= Number(numberMatch[1].replace(/,/g, '')) ? 'match' : 'fail';
      }
      if (req.includes('bpl')) {
        return income <= 100000 ? 'match' : 'fail';
      }
      return 'neutral';
    }
    case 'state': {
      if (!profileValue) return 'neutral';
      if (req === 'any' || req === 'all' || req === 'pan india') return 'match';
      return req.includes(String(profileValue).toLowerCase()) ? 'match' : 'fail';
    }
    case 'education': {
      if (!profileValue) return 'neutral';
      if (req === 'any' || req === 'all') return 'match';
      return req.includes(String(profileValue).toLowerCase()) ? 'match' : 'partial';
    }
    default:
      return 'neutral';
  }
}

// =============================================================================
// Status icon for eligibility
// =============================================================================

function EligibilityIcon({ status }: { status: 'match' | 'partial' | 'fail' | 'neutral' }) {
  switch (status) {
    case 'match':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
        </span>
      );
    case 'fail':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40">
          <X className="h-3 w-3 text-red-600 dark:text-red-400" />
        </span>
      );
    case 'partial':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40">
          <Minus className="h-3 w-3 text-amber-600 dark:text-amber-400" />
        </span>
      );
    case 'neutral':
      return (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted">
          <Minus className="h-3 w-3 text-muted-foreground" />
        </span>
      );
  }
}

// =============================================================================
// Match Score Badge
// =============================================================================

function MatchScoreBadge({ score }: { score: number | undefined }) {
  if (score === undefined) return null;
  const color =
    score >= 80
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
      : score >= 60
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
        : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400';

  return (
    <Badge className={`${color} border-0 text-xs font-bold`}>
      {score}%
    </Badge>
  );
}

// =============================================================================
// Cell color coding helper
// =============================================================================

type CellColor = 'favorable' | 'restrictive' | 'neutral' | 'highlight';

function getCellColor(color: CellColor): string {
  switch (color) {
    case 'favorable':
      return 'bg-emerald-50/80 dark:bg-emerald-950/20';
    case 'restrictive':
      return 'bg-red-50/80 dark:bg-red-950/20';
    case 'neutral':
      return 'bg-background';
    case 'highlight':
      return 'bg-teal-50/80 dark:bg-teal-950/20';
  }
}

// =============================================================================
// Comparison Row
// =============================================================================

interface ComparisonRowProps {
  label: string;
  labelHindi?: string;
  values: (string | undefined)[];
  schemes: Scheme[];
  profile: UserProfile | null;
  type?: 'text' | 'eligibility';
  eligibilityField?: 'age' | 'gender' | 'category' | 'income' | 'state' | 'education';
  eligibilityAccessor?: (s: Scheme) => string | undefined;
  cellColors?: CellColor[];
}

function ComparisonRow({
  label,
  labelHindi,
  values,
  schemes,
  profile,
  type = 'text',
  eligibilityField,
  eligibilityAccessor,
  cellColors,
}: ComparisonRowProps) {
  // Determine if values differ
  const uniqueValues = values.filter((v) => v !== undefined);
  const hasDifference = uniqueValues.length > 1 && new Set(uniqueValues).size > 1;

  // Compute eligibility status for each cell
  const eligibilityStatuses = useMemo(() => {
    if (type !== 'eligibility' || !profile || !eligibilityField || !eligibilityAccessor) {
      return values.map(() => 'neutral' as const);
    }
    return schemes.map((s) => {
      const criterion = eligibilityAccessor(s);
      let profileVal: string | number | undefined;
      switch (eligibilityField) {
        case 'age':
          profileVal = profile.age;
          break;
        case 'gender':
          profileVal = profile.gender;
          break;
        case 'category':
          profileVal = profile.category;
          break;
        case 'income':
          profileVal = profile.income;
          break;
        case 'state':
          profileVal = profile.state;
          break;
        case 'education':
          profileVal = profile.educationLevel;
          break;
      }
      return checkEligibilityCriterion(criterion, profileVal, eligibilityField);
    });
  }, [type, profile, eligibilityField, eligibilityAccessor, schemes, values]);

  return (
    <div
      className={`grid gap-0 border-b border-border/50 ${
        hasDifference ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''
      }`}
      style={{
        gridTemplateColumns: `minmax(140px, 200px) repeat(${values.length}, minmax(0, 1fr))`,
      }}
    >
      {/* Label cell */}
      <div className="flex flex-col justify-center px-4 py-3 text-sm font-medium">
        <span>{label}</span>
        {labelHindi && (
          <span className="text-[11px] text-muted-foreground">{labelHindi}</span>
        )}
      </div>

      {/* Value cells */}
      {values.map((val, idx) => {
        const color = cellColors?.[idx] ?? 'neutral';
        const eligStatus = eligibilityStatuses[idx];

        return (
          <div
            key={idx}
            className={`px-4 py-3 text-sm ${
              type === 'eligibility' && profile
                ? getCellColor(
                    eligStatus === 'match'
                      ? 'favorable'
                      : eligStatus === 'fail'
                        ? 'restrictive'
                        : 'neutral'
                  )
                : getCellColor(color)
            }`}
          >
            {type === 'eligibility' && profile ? (
              <div className="flex items-center gap-2">
                <EligibilityIcon status={eligStatus} />
                <span className="text-xs">{val || 'Not specified'}</span>
              </div>
            ) : (
              <span className="whitespace-pre-wrap text-xs leading-relaxed">
                {val || '—'}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// =============================================================================
// Scheme Compare Component
// =============================================================================

export function SchemeCompare() {
  const schemes = useAppStore((s) => s.schemes);
  const profile = useAppStore((s) => s.profile);
  const setCurrentView = useAppStore((s) => s.setCurrentView);
  const setSchemes = useAppStore((s) => s.setSchemes);

  // Selected scheme IDs (2-3 slots)
  const [selectedIds, setSelectedIds] = useState<(string | null)[]>([null, null, null]);

  // Load schemes if empty
  useEffect(() => {
    if (schemes.length > 0) return;
    const load = async () => {
      try {
        const res = await fetch('/api/schemes?limit=100');
        if (res.ok) {
          const json = await res.json();
          if (json.success) setSchemes(json.data.schemes);
        }
      } catch {
        /* ignore */
      }
    };
    load();
  }, [schemes.length, setSchemes]);

  // Get selected scheme objects
  const selectedSchemes = useMemo(() => {
    return selectedIds
      .map((id) => (id ? schemes.find((s) => s.id === id) : undefined))
      .filter((s): s is Scheme => s !== undefined);
  }, [selectedIds, schemes]);

  // Available options for each slot (exclude already-selected in other slots)
  const getAvailableOptions = (slotIndex: number) => {
    const otherSelected = selectedIds.filter((_, i) => i !== slotIndex).filter(Boolean);
    return schemes.filter((s) => !otherSelected.includes(s.id));
  };

  // Handle select change
  const handleSelect = (slotIndex: number, value: string) => {
    setSelectedIds((prev) => {
      const next = [...prev];
      next[slotIndex] = value === '__none__' ? null : value;
      return next;
    });
  };

  // Pre-select a scheme (used when navigating from browser)
  useEffect(() => {
    // Check if there's a pre-selected scheme from navigation
    const selectedScheme = useAppStore.getState().selectedScheme;
    if (selectedScheme && selectedIds[0] === null) {
      setSelectedIds([selectedScheme.id, null, null]);
      // Clear the selected scheme so it doesn't re-trigger
      useAppStore.getState().selectScheme(null);
    }
  }, []);

  // Clear all
  const handleClearAll = () => {
    setSelectedIds([null, null, null]);
  };

  // Number of active slots (at least 2)
  const activeSlots = Math.max(
    2,
    selectedIds.filter((id) => id !== null).length + 1
  );
  const displaySlots = Math.min(activeSlots, 3);

  // Count comparisons
  const compareCount = selectedSchemes.length;

  // Determine if we have enough to compare
  const canCompare = compareCount >= 2;

  // Compute match scores locally if profile exists
  const schemesWithScores = useMemo(() => {
    if (!profile) return selectedSchemes;
    return selectedSchemes.map((s) => {
      if (s.matchScore !== undefined) return s;
      // Use store's computeEligibility logic (simplified inline)
      let score = 0;
      let maxScore = 0;

      if (s.eligibilityAge) {
        maxScore += 20;
        const ageRange = s.eligibilityAge.toLowerCase();
        const rangeMatch = ageRange.match(/(\d+)\s*[-–]\s*(\d+)/);
        const aboveMatch = ageRange.match(/above\s*(\d+)/);
        const plusMatch = ageRange.match(/(\d+)\s*\+/);
        let eligible = false;
        if (rangeMatch) {
          const [, min, max] = rangeMatch.map(Number);
          eligible = profile.age >= min && profile.age <= max;
        } else if (aboveMatch) {
          eligible = profile.age > Number(aboveMatch[1]);
        } else if (plusMatch) {
          eligible = profile.age >= Number(plusMatch[1]);
        }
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
        const incStr = s.eligibilityIncome.toLowerCase();
        const lakhMatch = incStr.match(/([\d.]+)\s*lakh/);
        if (lakhMatch && profile.income <= Number(lakhMatch[1]) * 100000) score += 20;
      }

      if (s.eligibilityState) {
        maxScore += 15;
        const st = s.eligibilityState.toLowerCase();
        if (st === 'any' || st === 'all' || st === 'pan india' || st.includes(profile.state.toLowerCase())) score += 15;
      } else if (!s.stateSpecific) {
        maxScore += 15;
        score += 15;
      }

      if (s.eligibilityEducation && profile.educationLevel) {
        maxScore += 15;
        const e = s.eligibilityEducation.toLowerCase();
        if (e === 'any' || e === 'all' || e.includes(profile.educationLevel.toLowerCase())) score += 15;
      }

      if (maxScore === 0) return { ...s, matchScore: 50 };
      return { ...s, matchScore: Math.round((score / maxScore) * 100) };
    });
  }, [selectedSchemes, profile]);

  return (
    <div className="space-y-6 p-4 md:p-6 lg:p-8">
      {/* ── Header ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Compare Schemes
          </h1>
          <p className="mt-1 text-muted-foreground">
            योजनाओं की तुलना करें — Select 2-3 schemes to compare side by side
          </p>
        </div>
        {compareCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearAll}
            className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </Button>
        )}
      </motion.div>

      {/* ── Info Banner ────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
      >
        <Card className="border-emerald-200/60 bg-emerald-50/50 dark:border-emerald-800/30 dark:bg-emerald-950/10">
          <CardContent className="flex items-start gap-3 p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-sm text-emerald-700 dark:text-emerald-300">
              <p>
                Select 2 or 3 schemes from the dropdowns below to compare their eligibility
                criteria, benefits, and requirements side by side.
                {profile
                  ? ' Your profile is used to highlight which eligibility criteria you meet (✓) or don\'t meet (✗).'
                  : ' Complete your profile to see personalized eligibility indicators.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Scheme Selectors ───────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <GitCompare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Select Schemes to Compare
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: displaySlots }).map((_, idx) => {
              const options = getAvailableOptions(idx);
              return (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                    {idx + 1}
                  </div>
                  <Select
                    value={selectedIds[idx] || '__none__'}
                    onValueChange={(v) => handleSelect(idx, v)}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Choose a scheme..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— Select a scheme —</SelectItem>
                      {options.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                          {s.shortName ? ` (${s.shortName})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedIds[idx] && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-red-500"
                      onClick={() => handleSelect(idx, '__none__')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                  {idx === 1 && selectedIds[0] && selectedIds[1] && !selectedIds[2] && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="shrink-0 gap-1 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                      onClick={() =>
                        setSelectedIds((prev) => {
                          const next = [...prev];
                          next[2] = null; // Open 3rd slot
                          return next;
                        })
                      }
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                      Add 3rd
                    </Button>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Comparison Table ───────────────────────────────────── */}
      {canCompare ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className="overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 pb-3 dark:from-emerald-950/20 dark:to-teal-950/20">
              <CardTitle className="flex items-center gap-2 text-base">
                <ArrowRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Comparison Results
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="w-full">
                <div className="min-w-[600px]">
                  {/* ── Header Row: Scheme Names ── */}
                  <div
                    className="grid gap-0 border-b-2 border-emerald-200 dark:border-emerald-800/50"
                    style={{
                      gridTemplateColumns: `minmax(140px, 200px) repeat(${schemesWithScores.length}, minmax(0, 1fr))`,
                    }}
                  >
                    <div className="px-4 py-3 text-sm font-semibold text-muted-foreground">
                      Field / क्षेत्र
                    </div>
                    {schemesWithScores.map((s) => {
                      const cat = CATEGORY_MAP[s.category];
                      return (
                        <div key={s.id} className="px-4 py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="line-clamp-2 text-sm font-bold">{s.name}</h4>
                              {s.nameHindi && (
                                <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                                  {s.nameHindi}
                                </p>
                              )}
                              {s.shortName && (
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  ({s.shortName})
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {cat && (
                              <Badge
                                variant="secondary"
                                className={`${cat.color} text-[10px] text-white`}
                              >
                                {cat.name}
                              </Badge>
                            )}
                            {profile && <MatchScoreBadge score={s.matchScore} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ── Basic Information ── */}
                  <div className="grid gap-0 border-b border-border/30 bg-muted/20">
                    <div
                      className="col-span-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
                      style={{
                        gridColumn: `span ${schemesWithScores.length + 1}`,
                      }}
                    >
                      Basic Information / मूल जानकारी
                    </div>
                  </div>

                  <ComparisonRow
                    label="Category"
                    labelHindi="श्रेणी"
                    values={schemesWithScores.map((s) => CATEGORY_MAP[s.category]?.name || s.category)}
                    schemes={schemesWithScores}
                    profile={profile}
                  />

                  <ComparisonRow
                    label="Ministry"
                    labelHindi="मंत्रालय"
                    values={schemesWithScores.map((s) => s.ministry)}
                    schemes={schemesWithScores}
                    profile={profile}
                  />

                  <ComparisonRow
                    label="Target Audience"
                    labelHindi="लाभार्थी"
                    values={schemesWithScores.map((s) => s.targetAudience)}
                    schemes={schemesWithScores}
                    profile={profile}
                  />

                  {/* ── Benefits ── */}
                  <div className="grid gap-0 border-b border-border/30 bg-muted/20">
                    <div
                      className="col-span-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
                      style={{
                        gridColumn: `span ${schemesWithScores.length + 1}`,
                      }}
                    >
                      Benefits / लाभ
                    </div>
                  </div>

                  <ComparisonRow
                    label="Benefits"
                    labelHindi="लाभ विवरण"
                    values={schemesWithScores.map((s) => s.benefits)}
                    schemes={schemesWithScores}
                    profile={profile}
                    cellColors={schemesWithScores.map((s) =>
                      s.benefitAmount ? 'favorable' : 'neutral'
                    )}
                  />

                  <ComparisonRow
                    label="Benefit Amount"
                    labelHindi="लाभ राशि"
                    values={schemesWithScores.map((s) => s.benefitAmount)}
                    schemes={schemesWithScores}
                    profile={profile}
                    cellColors={schemesWithScores.map((s) =>
                      s.benefitAmount ? 'highlight' : 'neutral'
                    )}
                  />

                  {/* ── Eligibility ── */}
                  <div className="grid gap-0 border-b border-border/30 bg-muted/20">
                    <div
                      className="col-span-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
                      style={{
                        gridColumn: `span ${schemesWithScores.length + 1}`,
                      }}
                    >
                      Eligibility Criteria / पात्रता मानदंड
                    </div>
                  </div>

                  <ComparisonRow
                    label="Age"
                    labelHindi="आयु"
                    values={schemesWithScores.map((s) => s.eligibilityAge)}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="age"
                    eligibilityAccessor={(s) => s.eligibilityAge}
                  />

                  <ComparisonRow
                    label="Gender"
                    labelHindi="लिंग"
                    values={schemesWithScores.map((s) => s.eligibilityGender)}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="gender"
                    eligibilityAccessor={(s) => s.eligibilityGender}
                  />

                  <ComparisonRow
                    label="Category"
                    labelHindi="वर्ग"
                    values={schemesWithScores.map((s) => s.eligibilityCategory)}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="category"
                    eligibilityAccessor={(s) => s.eligibilityCategory}
                  />

                  <ComparisonRow
                    label="Income"
                    labelHindi="आय"
                    values={schemesWithScores.map((s) => s.eligibilityIncome)}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="income"
                    eligibilityAccessor={(s) => s.eligibilityIncome}
                  />

                  <ComparisonRow
                    label="State"
                    labelHindi="राज्य"
                    values={schemesWithScores.map((s) =>
                      s.stateSpecific
                        ? s.states || s.eligibilityState || 'State-specific'
                        : s.eligibilityState || 'Pan India'
                    )}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="state"
                    eligibilityAccessor={(s) =>
                      s.stateSpecific
                        ? s.states || s.eligibilityState || ''
                        : s.eligibilityState || 'Any'
                    }
                  />

                  <ComparisonRow
                    label="Education"
                    labelHindi="शिक्षा"
                    values={schemesWithScores.map((s) => s.eligibilityEducation)}
                    schemes={schemesWithScores}
                    profile={profile}
                    type="eligibility"
                    eligibilityField="education"
                    eligibilityAccessor={(s) => s.eligibilityEducation}
                  />

                  {/* ── Other Info ── */}
                  <div className="grid gap-0 border-b border-border/30 bg-muted/20">
                    <div
                      className="col-span-full px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
                      style={{
                        gridColumn: `span ${schemesWithScores.length + 1}`,
                      }}
                    >
                      Application Details / आवेदन विवरण
                    </div>
                  </div>

                  <ComparisonRow
                    label="Documents Required"
                    labelHindi="आवश्यक दस्तावेज़"
                    values={schemesWithScores.map((s) => s.documentsRequired)}
                    schemes={schemesWithScores}
                    profile={profile}
                  />

                  <ComparisonRow
                    label="Application Process"
                    labelHindi="आवेदन प्रक्रिया"
                    values={schemesWithScores.map((s) => s.applicationProcess)}
                    schemes={schemesWithScores}
                    profile={profile}
                  />

                  <ComparisonRow
                    label="Deadline"
                    labelHindi="अंतिम तिथि"
                    values={schemesWithScores.map((s) =>
                      s.isOngoing
                        ? 'Ongoing / चल रही'
                        : s.deadline || 'Not specified'
                    )}
                    schemes={schemesWithScores}
                    profile={profile}
                    cellColors={schemesWithScores.map((s) => {
                      if (s.isOngoing) return 'favorable';
                      if (s.deadline) {
                        const d = new Date(s.deadline);
                        if (!isNaN(d.getTime())) {
                          const days = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                          if (days < 0) return 'restrictive';
                          if (days <= 7) return 'restrictive';
                          if (days <= 30) return 'neutral';
                          return 'favorable';
                        }
                      }
                      return 'neutral';
                    })}
                  />

                  <ComparisonRow
                    label="Match Score"
                    labelHindi="मिलान स्कोर"
                    values={schemesWithScores.map((s) =>
                      s.matchScore !== undefined ? `${s.matchScore}%` : undefined
                    )}
                    schemes={schemesWithScores}
                    profile={profile}
                    cellColors={schemesWithScores.map((s) => {
                      if (s.matchScore === undefined) return 'neutral';
                      if (s.matchScore >= 80) return 'favorable';
                      if (s.matchScore >= 60) return 'neutral';
                      return 'restrictive';
                    })}
                  />

                  {/* ── Action Row ── */}
                  <div
                    className="grid gap-0 border-t-2 border-emerald-200 dark:border-emerald-800/50"
                    style={{
                      gridTemplateColumns: `minmax(140px, 200px) repeat(${schemesWithScores.length}, minmax(0, 1fr))`,
                    }}
                  >
                    <div className="px-4 py-3 text-sm font-medium text-muted-foreground">
                      Actions
                    </div>
                    {schemesWithScores.map((s) => (
                      <div key={s.id} className="flex items-center gap-2 px-4 py-3">
                        <Button
                          size="sm"
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                          onClick={() => {
                            useAppStore.getState().selectScheme(s);
                            setCurrentView('scheme-detail');
                          }}
                        >
                          View Details
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        /* ── Empty / Prompt State ── */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
        >
          <Card className="border-dashed border-emerald-200 bg-emerald-50/30 dark:border-emerald-800/30 dark:bg-emerald-950/10">
            <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/50">
                <GitCompare className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">
                  Select at least 2 schemes to compare
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Choose schemes from the dropdowns above to see a detailed side-by-side comparison
                  of eligibility, benefits, and requirements.
                </p>
              </div>
              <Button
                variant="outline"
                className="gap-1.5 border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                onClick={() => setCurrentView('schemes')}
              >
                <Clock className="h-3.5 w-3.5" />
                Browse Schemes
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

export default SchemeCompare;
