'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronRight,
  Search,
  FolderOpen,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import type { Application, ApplicationStatus } from '@/types';

const DEMO_USER_ID = 'demo-user-001';

const STATUS_CONFIG: Record<
  ApplicationStatus,
  { label: string; color: string; bgColor: string; icon: React.ReactNode }
> = {
  not_started: {
    label: 'Not Started',
    color: 'text-gray-600 dark:text-gray-400',
    bgColor:
      'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    icon: <Clock className="size-3.5" />,
  },
  in_progress: {
    label: 'In Progress',
    color: 'text-orange-600 dark:text-orange-400',
    bgColor:
      'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    icon: <Clock className="size-3.5" />,
  },
  submitted: {
    label: 'Submitted',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor:
      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    icon: <AlertCircle className="size-3.5" />,
  },
  approved: {
    label: 'Approved',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgColor:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    icon: <CheckCircle2 className="size-3.5" />,
  },
  rejected: {
    label: 'Rejected',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    icon: <XCircle className="size-3.5" />,
  },
};

type FilterTab = 'all' | 'in_progress' | 'submitted' | 'approved' | 'rejected';

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ApplicationsView() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const {
    applications,
    setApplications,
    setCurrentView,
    selectScheme,
    addApplication,
  } = useAppStore();

  // Fetch applications
  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/applications?userId=${DEMO_USER_ID}`
      );
      const data = await res.json();
      if (data.success) {
        setApplications(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    } finally {
      setLoading(false);
    }
  }, [setApplications]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Filter applications based on tab and search
  const filteredApplications = applications.filter((app) => {
    const matchesTab =
      activeTab === 'all' || app.status === activeTab;
    const matchesSearch =
      !searchQuery.trim() ||
      app.scheme?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.scheme?.shortName
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const tabCounts = {
    all: applications.length,
    in_progress: applications.filter((a) => a.status === 'in_progress').length,
    submitted: applications.filter((a) => a.status === 'submitted').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
  };

  const handleContinue = (app: Application) => {
    // Navigate to form filling view
    setCurrentView('form-filling');
  };

  const handleViewScheme = (app: Application) => {
    if (app.scheme) {
      selectScheme(app.scheme);
      setCurrentView('scheme-detail');
    }
  };

  const handleNewApplication = () => {
    setCurrentView('schemes');
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
                <FileText className="size-6 text-emerald-600 dark:text-emerald-400" />
                My Applications
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {applications.length} application
                {applications.length !== 1 ? 's' : ''} total
              </p>
            </div>
            <Button
              onClick={handleNewApplication}
              className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Plus className="mr-1.5 size-4" />
              New Application
            </Button>
          </div>

          {/* Search */}
          {applications.length > 0 && (
            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search applications..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="mx-auto max-w-4xl p-4 sm:p-6">
            {applications.length === 0 ? (
              /* Empty State */
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center py-16 text-center"
              >
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/30">
                  <FolderOpen className="size-8 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">
                  No applications yet
                </h3>
                <p className="mb-6 max-w-sm text-muted-foreground">
                  Browse government schemes and start applying. Your
                  applications will appear here.
                </p>
                <Button
                  onClick={handleNewApplication}
                  className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  <Search className="mr-1.5 size-4" />
                  Browse Schemes
                </Button>
              </motion.div>
            ) : (
              /* Tabs and Application List */
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as FilterTab)}
              >
                <TabsList className="mb-4 flex w-full flex-wrap justify-start gap-1 bg-transparent p-0">
                  <TabsTrigger
                    value="all"
                    className="data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-900/30 dark:data-[state=active]:text-emerald-400"
                  >
                    All ({tabCounts.all})
                  </TabsTrigger>
                  <TabsTrigger
                    value="in_progress"
                    className="data-[state=active]:bg-orange-100 data-[state=active]:text-orange-700 dark:data-[state=active]:bg-orange-900/30 dark:data-[state=active]:text-orange-400"
                  >
                    In Progress ({tabCounts.in_progress})
                  </TabsTrigger>
                  <TabsTrigger
                    value="submitted"
                    className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700 dark:data-[state=active]:bg-blue-900/30 dark:data-[state=active]:text-blue-400"
                  >
                    Submitted ({tabCounts.submitted})
                  </TabsTrigger>
                  <TabsTrigger
                    value="approved"
                    className="data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-900/30 dark:data-[state=active]:text-emerald-400"
                  >
                    Approved ({tabCounts.approved})
                  </TabsTrigger>
                  <TabsTrigger
                    value="rejected"
                    className="data-[state=active]:bg-red-100 data-[state=active]:text-red-700 dark:data-[state=active]:bg-red-900/30 dark:data-[state=active]:text-red-400"
                  >
                    Rejected ({tabCounts.rejected})
                  </TabsTrigger>
                </TabsList>

                {/* All tab contents share the same filtered list rendering */}
                {(
                  ['all', 'in_progress', 'submitted', 'approved', 'rejected'] as FilterTab[]
                ).map((tab) => (
                  <TabsContent key={tab} value={tab}>
                    {filteredApplications.length === 0 ? (
                      <div className="py-12 text-center text-muted-foreground">
                        <p>No applications found</p>
                        {searchQuery && (
                          <p className="mt-1 text-sm">
                            Try adjusting your search query
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <AnimatePresence mode="popLayout">
                          {filteredApplications.map((app, idx) => (
                            <ApplicationCard
                              key={app.id}
                              application={app}
                              onContinue={handleContinue}
                              onViewScheme={handleViewScheme}
                              index={idx}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

// =============================================================================
// Application Card Component
// =============================================================================

function ApplicationCard({
  application,
  onContinue,
  onViewScheme,
  index,
}: {
  application: Application;
  onContinue: (app: Application) => void;
  onViewScheme: (app: Application) => void;
  index: number;
}) {
  const statusConfig = STATUS_CONFIG[application.status as ApplicationStatus] ?? STATUS_CONFIG.not_started;
  const schemeName = application.scheme?.name || 'Unknown Scheme';
  const schemeShortName = application.scheme?.shortName;
  const progressColor =
    application.status === 'approved'
      ? 'bg-emerald-500'
      : application.status === 'rejected'
        ? 'bg-red-500'
        : application.status === 'submitted'
          ? 'bg-blue-500'
          : 'bg-orange-500';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05, duration: 0.2 }}
    >
      <Card className="group overflow-hidden transition-shadow hover:shadow-md">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            {/* Left: Scheme info */}
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{schemeName}</h3>
                {schemeShortName && (
                  <span className="text-xs text-muted-foreground">
                    ({schemeShortName})
                  </span>
                )}
                <Badge
                  variant="secondary"
                  className={`gap-1 ${statusConfig.bgColor}`}
                >
                  {statusConfig.icon}
                  {statusConfig.label}
                </Badge>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Progress</span>
                  <span>{application.progress}%</span>
                </div>
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className={`h-full rounded-full ${progressColor}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${application.progress}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
              </div>

              {/* Last updated */}
              <p className="text-xs text-muted-foreground">
                Last updated:{' '}
                {formatDate(application.updatedAt || application.createdAt)}
                {application.submittedAt && (
                  <span>
                    {' '}
                    · Submitted: {formatDate(application.submittedAt)}
                  </span>
                )}
              </p>
            </div>

            {/* Right: Actions */}
            <div className="flex shrink-0 gap-2">
              {application.status !== 'approved' &&
                application.status !== 'rejected' && (
                  <Button
                    size="sm"
                    onClick={() => onContinue(application)}
                    className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                  >
                    Continue
                    <ChevronRight className="ml-1 size-3.5" />
                  </Button>
                )}
              {application.scheme && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewScheme(application)}
                >
                  <ExternalLink className="mr-1 size-3.5" />
                  View Scheme
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
