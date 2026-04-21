'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Bell,
  BellOff,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { CATEGORY_MAP } from '@/lib/constants';
import { EmptyState } from '@/components/common/empty-state';
import type { Scheme, Application } from '@/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DeadlineEntry {
  scheme: Scheme;
  deadlineDate: Date;
  daysRemaining: number;
  application?: Application;
}

type FilterType = 'all' | 'this_week' | 'this_month' | 'overdue';

// ---------------------------------------------------------------------------
// Demo deadline dates (since seed data doesn't have specific deadlines)
// ---------------------------------------------------------------------------

function generateDemoDeadlines(schemes: Scheme[]): DeadlineEntry[] {
  const now = new Date();
  return schemes
    .filter((s) => !s.isOngoing || s.deadline)
    .map((s, idx) => {
      // Generate deadline dates spread across next 60 days
      // Some in the past for "overdue" demo
      const offsets = [3, 5, 8, 12, 18, 25, 35, 45, -2, -5, 7, 14, 21, 28, 42, 55];
      const offset = offsets[idx % offsets.length];
      const deadlineDate = new Date(now);
      deadlineDate.setDate(deadlineDate.getDate() + offset);

      const daysRemaining = Math.ceil(
        (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      return { scheme: s, deadlineDate, daysRemaining };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining);
}

// Also add deadlines for schemes that have a `deadline` field
function buildDeadlineEntries(
  schemes: Scheme[],
  applications: Application[]
): DeadlineEntry[] {
  const now = new Date();
  const entries: DeadlineEntry[] = [];

  // For schemes with actual deadline dates
  for (const scheme of schemes) {
    if (scheme.deadline) {
      const deadlineDate = new Date(scheme.deadline);
      const daysRemaining = Math.ceil(
        (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      const app = applications.find((a) => a.schemeId === scheme.id);
      entries.push({ scheme, deadlineDate, daysRemaining, application: app });
    }
  }

  // If no schemes have deadlines, generate demo ones
  if (entries.length === 0 && schemes.length > 0) {
    const demoEntries = generateDemoDeadlines(schemes.slice(0, 10));
    for (const entry of demoEntries) {
      const app = applications.find((a) => a.schemeId === entry.scheme.id);
      entries.push({ ...entry, application: app });
    }
  }

  return entries.sort((a, b) => a.daysRemaining - b.daysRemaining);
}

// ---------------------------------------------------------------------------
// Color coding helpers
// ---------------------------------------------------------------------------

function getDeadlineColor(days: number) {
  if (days < 0) return { bg: 'bg-red-50 dark:bg-red-950/20', border: 'border-red-200 dark:border-red-800', badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' };
  if (days <= 7) return { bg: 'bg-red-50 dark:bg-red-950/20', border: 'border-red-200 dark:border-red-800', badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' };
  if (days <= 30) return { bg: 'bg-amber-50 dark:bg-amber-950/20', border: 'border-amber-200 dark:border-amber-800', badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' };
  return { bg: 'bg-emerald-50 dark:bg-emerald-950/20', border: 'border-emerald-200 dark:border-emerald-800', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' };
}

function getDeadlineLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} overdue`;
  if (days === 0) return 'Due today';
  if (days === 1) return '1 day remaining';
  return `${days} days remaining`;
}

// ---------------------------------------------------------------------------
// Calendar helper
// ---------------------------------------------------------------------------

function getCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: (number | null)[] = [];

  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  return days;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function DeadlinesView() {
  const { schemes, applications, setCurrentView, selectScheme } = useAppStore();

  const [filter, setFilter] = useState<FilterType>('all');
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Calendar state
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [selectedCalDay, setSelectedCalDay] = useState<number | null>(null);

  // Load schemes if empty
  useEffect(() => {
    if (schemes.length === 0) {
      fetch('/api/schemes?limit=20')
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.data?.schemes) {
            useAppStore.getState().setSchemes(data.data.schemes);
          }
        })
        .catch(() => {});
    }
  }, [schemes.length]);

  // Build deadlines
  const deadlines = useMemo(
    () => buildDeadlineEntries(schemes, applications),
    [schemes, applications]
  );

  // Filter
  const filteredDeadlines = useMemo(() => {
    const now = new Date();
    switch (filter) {
      case 'this_week':
        return deadlines.filter((d) => d.daysRemaining >= 0 && d.daysRemaining <= 7);
      case 'this_month':
        return deadlines.filter((d) => d.daysRemaining >= 0 && d.daysRemaining <= 30);
      case 'overdue':
        return deadlines.filter((d) => d.daysRemaining < 0);
      default:
        return deadlines;
    }
  }, [deadlines, filter]);

  // Calendar deadline map
  const calendarDeadlines = useMemo(() => {
    const map = new Map<number, DeadlineEntry[]>();
    for (const d of deadlines) {
      if (
        d.deadlineDate.getMonth() === calendarMonth &&
        d.deadlineDate.getFullYear() === calendarYear
      ) {
        const day = d.deadlineDate.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day)!.push(d);
      }
    }
    return map;
  }, [deadlines, calendarMonth, calendarYear]);

  // Selected day deadlines
  const selectedDayDeadlines = useMemo(() => {
    if (selectedCalDay === null) return [];
    return calendarDeadlines.get(selectedCalDay) ?? [];
  }, [selectedCalDay, calendarDeadlines]);

  // Navigate to scheme
  function handleSchemeClick(scheme: Scheme) {
    selectScheme(scheme);
    setCurrentView('scheme-detail');
  }

  // Apply or continue
  function handleApply(scheme: Scheme, application?: Application) {
    selectScheme(scheme);
    if (application) {
      setCurrentView('form-filling');
    } else {
      setCurrentView('scheme-detail');
    }
  }

  const calendarDays = useMemo(
    () => getCalendarDays(calendarYear, calendarMonth),
    [calendarYear, calendarMonth]
  );

  const today = new Date();

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-5xl mx-auto">
      {/* ---- Header ---- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Deadline Tracker{' '}
            <span className="text-base font-normal text-muted-foreground">
              / समय सीमा ट्रैकर
            </span>
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {deadlines.length} scheme{deadlines.length !== 1 ? 's' : ''} with deadlines
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={viewMode === 'list' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}
          >
            <List className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'calendar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('calendar')}
            className={viewMode === 'calendar' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : ''}
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* ---- Filters ---- */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'this_week', 'this_month', 'overdue'] as FilterType[]).map((f) => {
          const labels: Record<FilterType, string> = {
            all: 'All',
            this_week: 'This Week',
            this_month: 'This Month',
            overdue: 'Overdue',
          };
          const isActive = filter === f;
          return (
            <Button
              key={f}
              variant={isActive ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className={
                isActive
                  ? f === 'overdue'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : ''
              }
            >
              {labels[f]}
            </Button>
          );
        })}
      </div>

      {/* ---- Notification Toggle ---- */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {notificationsEnabled ? (
              <Bell className="w-5 h-5 text-emerald-500" />
            ) : (
              <BellOff className="w-5 h-5 text-muted-foreground" />
            )}
            <div>
              <Label className="text-sm font-medium cursor-pointer">
                Enable deadline reminders
              </Label>
              <p className="text-xs text-muted-foreground">
                Notifications are simulated in this demo
              </p>
            </div>
          </div>
          <Switch
            checked={notificationsEnabled}
            onCheckedChange={setNotificationsEnabled}
          />
        </CardContent>
      </Card>

      {/* ---- Empty State ---- */}
      {filteredDeadlines.length === 0 && viewMode === 'list' && (
        <EmptyState
          icon={Calendar}
          title="No upcoming deadlines"
          description="Browse schemes to find ones with deadlines"
          actionLabel="Browse Schemes"
          onAction={() => setCurrentView('schemes')}
        />
      )}

      {/* ---- List View ---- */}
      {viewMode === 'list' && filteredDeadlines.length > 0 && (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredDeadlines.map((entry, idx) => {
              const { scheme, deadlineDate, daysRemaining, application } = entry;
              const colors = getDeadlineColor(daysRemaining);
              const catInfo = CATEGORY_MAP[scheme.category];

              return (
                <motion.div
                  key={scheme.id}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ delay: idx * 0.05, duration: 0.3 }}
                >
                  <Card className={`${colors.border} ${colors.bg} hover:shadow-md transition-shadow`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${colors.dot}`}>
                            <Clock className="w-5 h-5 text-white" />
                          </div>
                          <div className="min-w-0">
                            <button
                              onClick={() => handleSchemeClick(scheme)}
                              className="font-semibold text-foreground hover:text-emerald-600 transition-colors text-left truncate block"
                            >
                              {scheme.shortName || scheme.name}
                            </button>
                            {scheme.nameHindi && (
                              <p className="text-xs text-muted-foreground">{scheme.nameHindi}</p>
                            )}
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                {catInfo?.name ?? scheme.category}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                Due: {deadlineDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <Badge className={`${colors.badge} font-semibold`}>
                              {getDeadlineLabel(daysRemaining)}
                            </Badge>
                            {application && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {application.status === 'submitted'
                                  ? '✓ Applied'
                                  : application.status === 'in_progress'
                                  ? '⏳ In Progress'
                                  : application.status === 'approved'
                                  ? '🎉 Approved'
                                  : ''}
                              </p>
                            )}
                          </div>

                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                            onClick={() => handleApply(scheme, application)}
                          >
                            {application
                              ? application.status === 'in_progress'
                                ? 'Continue'
                                : 'View'
                              : 'Apply Now'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* ---- Calendar View ---- */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (calendarMonth === 0) {
                      setCalendarMonth(11);
                      setCalendarYear(calendarYear - 1);
                    } else {
                      setCalendarMonth(calendarMonth - 1);
                    }
                    setSelectedCalDay(null);
                  }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <CardTitle className="text-base">
                  {MONTH_NAMES[calendarMonth]} {calendarYear}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (calendarMonth === 11) {
                      setCalendarMonth(0);
                      setCalendarYear(calendarYear + 1);
                    } else {
                      setCalendarMonth(calendarMonth + 1);
                    }
                    setSelectedCalDay(null);
                  }}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {DAY_NAMES.map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
                    {d}
                  </div>
                ))}
              </div>
              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day, i) => {
                  if (day === null) {
                    return <div key={`empty-${i}`} className="h-10" />;
                  }
                  const hasDeadline = calendarDeadlines.has(day);
                  const isToday =
                    day === today.getDate() &&
                    calendarMonth === today.getMonth() &&
                    calendarYear === today.getFullYear();
                  const isSelected = selectedCalDay === day;

                  // Get the earliest deadline for this day to determine color
                  let dotColor = '';
                  if (hasDeadline) {
                    const entries = calendarDeadlines.get(day)!;
                    const minDays = Math.min(...entries.map((e) => e.daysRemaining));
                    if (minDays < 0 || minDays <= 7) dotColor = 'bg-red-500';
                    else if (minDays <= 30) dotColor = 'bg-amber-500';
                    else dotColor = 'bg-emerald-500';
                  }

                  return (
                    <button
                      key={`day-${day}`}
                      onClick={() => setSelectedCalDay(day)}
                      className={`h-10 rounded-md text-sm flex flex-col items-center justify-center gap-0.5 transition-colors relative
                        ${isSelected ? 'bg-emerald-100 dark:bg-emerald-900/30 ring-2 ring-emerald-500' : 'hover:bg-muted'}
                        ${isToday ? 'font-bold' : ''}
                      `}
                    >
                      <span className={isToday ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}>
                        {day}
                      </span>
                      {hasDeadline && (
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selected day details */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {selectedCalDay
                  ? `${MONTH_NAMES[calendarMonth]} ${selectedCalDay}`
                  : 'Select a date'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedCalDay === null ? (
                <p className="text-sm text-muted-foreground">
                  Click on a date to see schemes due that day.
                </p>
              ) : selectedDayDeadlines.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No deadlines on this date.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedDayDeadlines.map((entry) => {
                    const colors = getDeadlineColor(entry.daysRemaining);
                    return (
                      <div
                        key={entry.scheme.id}
                        className={`rounded-lg p-3 ${colors.bg} ${colors.border} border`}
                      >
                        <p className="font-medium text-sm text-foreground">
                          {entry.scheme.shortName || entry.scheme.name}
                        </p>
                        <p className={`text-xs mt-0.5 ${colors.text}`}>
                          {getDeadlineLabel(entry.daysRemaining)}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2 h-7 text-xs gap-1"
                          onClick={() => handleSchemeClick(entry.scheme)}
                        >
                          View Scheme
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
