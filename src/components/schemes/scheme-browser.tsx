'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  Clock,
  ArrowUpDown,
  ArrowLeftRight,
  Heart,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useAppStore } from '@/store/app-store';
import { CATEGORY_LIST, CATEGORY_MAP } from '@/lib/constants';
import type { CategoryType, Scheme } from '@/types';

// ---------------------------------------------------------------------------
// Sort types
// ---------------------------------------------------------------------------

type SortOption = 'match' | 'name' | 'deadline' | 'category';

// ---------------------------------------------------------------------------
// Deadline helper
// ---------------------------------------------------------------------------

function getDaysRemaining(deadline?: string): number | null {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

// ---------------------------------------------------------------------------
// Match Score Circle
// ---------------------------------------------------------------------------

function MatchCircle({ score }: { score: number }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80
      ? 'text-emerald-500 dark:text-emerald-400'
      : score >= 60
        ? 'text-amber-500 dark:text-amber-400'
        : 'text-red-500 dark:text-red-400';

  const strokeColor =
    score >= 80
      ? '#10b981'
      : score >= 60
        ? '#f59e0b'
        : '#ef4444';

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="text-muted/30"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <span className={`absolute text-[10px] font-bold ${color}`}>{score}%</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scheme Card
// ---------------------------------------------------------------------------

function SchemeCard({ scheme, hasProfile }: { scheme: Scheme; hasProfile: boolean }) {
  const selectScheme = useAppStore((s) => s.selectScheme);
  const setCurrentView = useAppStore((s) => s.setCurrentView);
  const favoriteSchemeIds = useAppStore((s) => s.favoriteSchemeIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const cat = CATEGORY_MAP[scheme.category];
  const daysRemaining = getDaysRemaining(scheme.deadline);
  const isFavorite = favoriteSchemeIds.includes(scheme.id);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="group relative flex h-full flex-col overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 dark:bg-gray-900 dark:border-gray-700">
        <CardContent className="flex flex-1 flex-col gap-3 p-4 md:p-5">
          {/* Favorite button - top right corner */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(scheme.id);
            }}
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm transition-all hover:bg-white hover:scale-110 dark:bg-gray-800/80 dark:hover:bg-gray-800"
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isFavorite
                  ? 'fill-red-500 text-red-500'
                  : 'text-muted-foreground hover:text-red-400'
              }`}
            />
          </button>

          {/* Top row: category + match */}
          <div className="flex items-center justify-between gap-2">
            {cat && (
              <Badge variant="secondary" className={`${cat.color} text-white text-[10px] gap-1`}>
                <span className="text-[11px]">{cat.emoji}</span>
                {cat.name}
              </Badge>
            )}
            {hasProfile && scheme.matchScore !== undefined && (
              <MatchCircle score={scheme.matchScore} />
            )}
          </div>

          {/* Name */}
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-semibold leading-snug dark:text-gray-100">
              {scheme.name}
            </h3>
            {scheme.nameHindi && (
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {scheme.nameHindi}
              </p>
            )}
          </div>

          {/* Ministry */}
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {scheme.ministry}
          </p>

          {/* Benefit Amount */}
          {scheme.benefitAmount && (
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {scheme.benefitAmount}
            </p>
          )}

          {/* Deadline */}
          {daysRemaining !== null && daysRemaining >= 0 && (
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span
                className={`text-xs font-medium ${
                  daysRemaining <= 3
                    ? 'text-red-600'
                    : daysRemaining <= 7
                      ? 'text-amber-600'
                      : 'text-muted-foreground'
                }`}
              >
                {daysRemaining === 0
                  ? 'Last day!'
                  : `${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left`}
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-auto flex gap-2 pt-2">
            <Button
              size="sm"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                selectScheme(scheme);
                setCurrentView('scheme-detail');
              }}
            >
              View Details
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 gap-1 border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
              onClick={() => {
                selectScheme(scheme);
                setCurrentView('scheme-compare');
              }}
              title="Compare this scheme"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Compare</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Scheme Browser
// ---------------------------------------------------------------------------

export default function SchemeBrowser() {
  const schemes = useAppStore((s) => s.schemes);
  const filteredSchemes = useAppStore((s) => s.filteredSchemes);
  const profile = useAppStore((s) => s.profile);
  const searchQuery = useAppStore((s) => s.searchQuery);
  const activeCategory = useAppStore((s) => s.activeCategory);
  const favoriteSchemeIds = useAppStore((s) => s.favoriteSchemeIds);
  const searchSchemes = useAppStore((s) => s.searchSchemes);
  const filterByCategory = useAppStore((s) => s.filterByCategory);
  const setSchemes = useAppStore((s) => s.setSchemes);

  const [sort, setSort] = useState<SortOption>(profile ? 'match' : 'name');
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load schemes on mount if empty
  useEffect(() => {
    if (schemes.length > 0) return;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/schemes?limit=100');
        if (res.ok) {
          const json = await res.json();
          if (json.success) setSchemes(json.data.schemes);
        }
      } catch { /* ignore */ }
      setIsLoading(false);
    };
    load();
  }, [schemes.length, setSchemes]);

  // Debounced search handler
  const handleSearchChange = (value: string) => {
    setLocalQuery(value);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => searchSchemes(value), 300);
  };

  // Sort filtered schemes (and apply favorites filter)
  const sortedSchemes = useMemo(() => {
    let list = showFavorites
      ? filteredSchemes.filter((s) => favoriteSchemeIds.includes(s.id))
      : [...filteredSchemes];
    switch (sort) {
      case 'match':
        list.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
        break;
      case 'name':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'deadline': {
        list.sort((a, b) => {
          const da = getDaysRemaining(a.deadline) ?? Infinity;
          const db = getDaysRemaining(b.deadline) ?? Infinity;
          return da - db;
        });
        break;
      }
      case 'category':
        list.sort((a, b) => a.category.localeCompare(b.category));
        break;
    }
    return list;
  }, [filteredSchemes, sort, showFavorites, favoriteSchemeIds]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<CategoryType, number>> = {};
    for (const s of schemes) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, [schemes]);

  const hasProfile = !!profile;

  return (
    <div className="space-y-6 p-4 md:p-6 lg:p-8">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Government Schemes
        </h1>
        <p className="mt-1 text-muted-foreground">
          Browse and discover schemes tailored for you
        </p>
      </div>

      {/* ── Search + Sort ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="h-11 pl-10 text-base dark:bg-gray-800 dark:border-gray-700"
            placeholder="Search schemes..."
            value={localQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
          <SelectTrigger className="h-11 w-full sm:w-44">
            <ArrowUpDown className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            {hasProfile && <SelectItem value="match">Match Score</SelectItem>}
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="deadline">Deadline</SelectItem>
            <SelectItem value="category">Category</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Category Filter ────────────────────────────────────── */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          <Button
            variant={activeCategory === null && !showFavorites ? 'default' : 'outline'}
            size="sm"
            className={
              activeCategory === null && !showFavorites
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white min-h-9'
                : 'min-h-9 dark:border-gray-700 dark:text-gray-300'
            }
            onClick={() => {
              filterByCategory(null);
              setShowFavorites(false);
            }}
          >
            <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
            All
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              {schemes.length}
            </Badge>
          </Button>
          <Button
            variant={showFavorites ? 'default' : 'outline'}
            size="sm"
            className={
              showFavorites
                ? 'bg-red-500 hover:bg-red-600 text-white min-h-9'
                : 'min-h-9 dark:border-gray-700 dark:text-gray-300'
            }
            onClick={() => {
              setShowFavorites(true);
              filterByCategory(null);
            }}
          >
            <Heart className={`mr-1.5 h-3.5 w-3.5 ${showFavorites ? 'fill-white' : ''}`} />
            Favorites
            <Badge variant="secondary" className="ml-1.5 text-[10px]">
              {favoriteSchemeIds.length}
            </Badge>
          </Button>
          {CATEGORY_LIST.map((cat) => (
            <Button
              key={cat.id}
              variant={activeCategory === cat.id && !showFavorites ? 'default' : 'outline'}
              size="sm"
              className={
                activeCategory === cat.id && !showFavorites
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white min-h-9'
                  : 'min-h-9 dark:border-gray-700 dark:text-gray-300'
              }
              onClick={() => {
                filterByCategory(cat.id);
                setShowFavorites(false);
              }}
            >
              <span className="mr-1">{cat.emoji}</span>
              {cat.name}
              <Badge variant="secondary" className="ml-1.5 text-[10px]">
                {categoryCounts[cat.id] || 0}
              </Badge>
            </Button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* ── Results count ──────────────────────────────────────── */}
      <p className="text-sm text-muted-foreground">
        Showing {sortedSchemes.length} scheme{sortedSchemes.length !== 1 ? 's' : ''}
        {showFavorites ? ' in Favorites' : activeCategory ? ` in ${CATEGORY_MAP[activeCategory]?.name || activeCategory}` : ''}
        {searchQuery ? ` matching "${searchQuery}"` : ''}
      </p>

      {/* ── Scheme Grid ────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="h-64 animate-pulse">
              <CardContent className="p-5 space-y-3">
                <div className="h-5 w-20 rounded bg-muted" />
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="h-4 w-1/3 rounded bg-muted" />
                <div className="mt-auto h-9 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : sortedSchemes.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4 py-16 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
            <Search className="h-8 w-8 text-emerald-500" />
          </div>
          <div>
            <p className="text-lg font-medium">No schemes found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your search or filters to find what you&#39;re looking for.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setLocalQuery('');
              searchSchemes('');
              filterByCategory(null);
              setShowFavorites(false);
            }}
          >
            Clear Filters
          </Button>
        </motion.div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {sortedSchemes.map((scheme) => (
              <SchemeCard
                key={scheme.id}
                scheme={scheme}
                hasProfile={hasProfile}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
