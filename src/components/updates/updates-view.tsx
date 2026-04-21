'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Newspaper,
  Megaphone,
  Clock,
  Filter,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SchemeUpdate {
  id: string;
  title: string;
  titleHindi: string;
  description: string;
  category: string;
  date: string;
  source: string;
  isUrgent: boolean;
  emoji: string;
}

// ---------------------------------------------------------------------------
// Animation variants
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
// Category color mapping
// ---------------------------------------------------------------------------

const CATEGORY_COLORS: Record<string, string> = {
  agriculture: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  healthcare: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
  housing: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  pension: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  education: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  financial_inclusion: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  employment: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  women_empowerment: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
  scholarship: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  business: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  general: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
};

// ---------------------------------------------------------------------------
// Date formatter
// ---------------------------------------------------------------------------

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getTimeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

// ---------------------------------------------------------------------------
// Updates View
// ---------------------------------------------------------------------------

export function UpdatesView() {
  const [updates, setUpdates] = useState<SchemeUpdate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('all');

  // Fetch updates
  useEffect(() => {
    const fetchUpdates = async () => {
      try {
        const res = await fetch('/api/updates');
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setUpdates(json.data);
          }
        }
      } catch {
        // Silently fail
      } finally {
        setIsLoading(false);
      }
    };
    fetchUpdates();
  }, []);

  // Unique categories from updates
  const categories = useMemo(() => {
    const cats = new Set(updates.map((u) => u.category));
    return ['all', ...Array.from(cats)];
  }, [updates]);

  // Filter updates
  const filteredUpdates = useMemo(() => {
    if (activeFilter === 'all') return updates;
    return updates.filter((u) => u.category === activeFilter);
  }, [updates, activeFilter]);

  // Urgent count
  const urgentCount = useMemo(
    () => filteredUpdates.filter((u) => u.isUrgent).length,
    [filteredUpdates]
  );

  return (
    <div className="space-y-6 p-4 md:p-6 lg:p-8">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl flex items-center gap-2">
          <Newspaper className="h-7 w-7 text-emerald-600" />
          Sarkari Yojana Updates
        </h1>
        <p className="mt-1 text-lg text-muted-foreground">
          सरकारी योजना अपडेट 📰
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Stay informed about the latest government scheme announcements and changes
        </p>
      </div>

      {/* ── Urgent Banner ──────────────────────────────────────── */}
      {urgentCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              {urgentCount} urgent update{urgentCount !== 1 ? 's' : ''} — Action may be required!
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Category Filter ────────────────────────────────────── */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={activeFilter === cat ? 'default' : 'outline'}
              size="sm"
              className={
                activeFilter === cat
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white min-h-9'
                  : 'min-h-9 capitalize dark:border-gray-700 dark:text-gray-300'
              }
              onClick={() => setActiveFilter(cat)}
            >
              {cat === 'all' && <Filter className="mr-1.5 h-3.5 w-3.5" />}
              {cat === 'all' ? 'All Updates' : cat.replace(/_/g, ' ')}
              <Badge variant="secondary" className="ml-1.5 text-[10px]">
                {cat === 'all'
                  ? updates.length
                  : updates.filter((u) => u.category === cat).length}
              </Badge>
            </Button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* ── Loading State ──────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="h-48 animate-pulse">
              <CardContent className="p-5 space-y-3">
                <div className="h-5 w-24 rounded bg-muted" />
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-3 w-full rounded bg-muted" />
                <div className="h-3 w-2/3 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredUpdates.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4 py-16 text-center"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40">
            <Newspaper className="h-8 w-8 text-emerald-500" />
          </div>
          <div>
            <p className="text-lg font-medium">No updates found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeFilter !== 'all'
                ? 'Try a different category filter.'
                : 'Check back later for the latest scheme updates.'}
            </p>
          </div>
          {activeFilter !== 'all' && (
            <Button variant="outline" onClick={() => setActiveFilter('all')}>
              Show All Updates
            </Button>
          )}
        </motion.div>
      ) : (
        <motion.div
          className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {filteredUpdates.map((update) => {
            const catColor = CATEGORY_COLORS[update.category] || CATEGORY_COLORS.general;
            const IconComponent = update.isUrgent ? Megaphone : Newspaper;

            return (
              <motion.div key={update.id} variants={itemVariants} layout>
                <Card
                  className={`group flex h-full flex-col overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 dark:bg-gray-900 dark:border-gray-700 ${
                    update.isUrgent
                      ? 'border-amber-200 dark:border-amber-800'
                      : ''
                  }`}
                >
                  <CardContent className="flex flex-1 flex-col gap-3 p-4 md:p-5">
                    {/* Top row: emoji + category + urgent badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{update.emoji}</span>
                        <Badge
                          variant="secondary"
                          className={`${catColor} text-[10px] capitalize`}
                        >
                          {update.category.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      {update.isUrgent && (
                        <Badge
                          variant="outline"
                          className="text-amber-600 border-amber-300 bg-amber-50 text-[10px] dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                        >
                          <Megaphone className="mr-1 h-3 w-3" />
                          Urgent
                        </Badge>
                      )}
                    </div>

                    {/* Title */}
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug dark:text-gray-100">
                        {update.title}
                      </h3>
                      {update.titleHindi && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                          {update.titleHindi}
                        </p>
                      )}
                    </div>

                    {/* Description */}
                    <p className="line-clamp-3 text-xs text-muted-foreground leading-relaxed">
                      {update.description}
                    </p>

                    {/* Date + Source */}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-[11px] text-muted-foreground">
                          {getTimeAgo(update.date)}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {update.source}
                      </span>
                    </div>

                    {/* Read More */}
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5 border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                    >
                      <IconComponent className="h-3.5 w-3.5" />
                      Read More
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
