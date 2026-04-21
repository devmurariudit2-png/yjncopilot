'use client';

import { useEffect, useState, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Search,
  FileText,
  MessageSquare,
  FolderOpen,
  Clock,
  User,
  FileEdit,
  Sparkles,
  Loader2,
  GitCompare,
  Newspaper,
} from 'lucide-react';
import { IndiaLogo, AshokaChakraSpinner } from '@/components/ui/india-logo';

import { useAppStore } from '@/store/app-store';
import type { AppView } from '@/types';

import { OnboardingFlow } from '@/components/onboarding/onboarding-flow';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { AppHeader } from '@/components/layout/app-header';
import { AppFooter } from '@/components/layout/app-footer';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Card, CardContent } from '@/components/ui/card';

// =============================================================================
// Lazy-loaded view components
// =============================================================================

// Default exports - import directly
const DashboardView = lazy(() => import('@/components/dashboard/dashboard-view'));
const SchemeBrowser = lazy(() => import('@/components/schemes/scheme-browser'));
const SchemeDetail = lazy(() => import('@/components/schemes/scheme-detail'));
const SchemeCompare = lazy(() => import('@/components/schemes/scheme-compare'));

// Named exports - extract from module
const ApplicationsView = lazy(() =>
  import('@/components/applications/applications-view').then((m) => ({ default: m.ApplicationsView }))
);
const AIChat = lazy(() =>
  import('@/components/chat/ai-chat').then((m) => ({ default: m.AIChat }))
);
const DocumentsView = lazy(() =>
  import('@/components/documents/documents-view').then((m) => ({ default: m.DocumentsView }))
);
const DeadlinesView = lazy(() =>
  import('@/components/deadlines/deadlines-view').then((m) => ({ default: m.DeadlinesView }))
);
const ProfileView = lazy(() =>
  import('@/components/profile/profile-view').then((m) => ({ default: m.ProfileView }))
);
const FormCopilot = lazy(() =>
  import('@/components/form-filling/form-copilot').then((m) => ({ default: m.FormCopilot }))
);
const UpdatesView = lazy(() =>
  import('@/components/updates/updates-view').then((m) => ({ default: m.UpdatesView }))
);

// =============================================================================
// Placeholder component for views not yet built
// =============================================================================

function ComingSoonPlaceholder({
  title,
  icon: Icon,
}: {
  title: string;
  icon: React.ElementType;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <Card className="border-dashed border-emerald-200 bg-emerald-50/30 dark:border-emerald-800/30 dark:bg-emerald-950/10">
          <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/50 dark:to-teal-900/50">
              <Icon className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                This section is coming soon. We&apos;re working hard to bring you the best
                experience.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Under development</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// =============================================================================
// View loading fallback
// =============================================================================

function ViewLoadingFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}

// =============================================================================
// View renderer with error boundary fallback
// =============================================================================

function ViewRenderer({ view }: { view: AppView }) {
  // Map of views that have real components vs. placeholders
  // As components are built, they'll be loaded lazily

  const viewMap: Partial<
    Record<AppView, { component: React.LazyExoticComponent<React.ComponentType>; title: string; icon: React.ElementType }>
  > = {
    dashboard: { component: DashboardView, title: 'Dashboard', icon: LayoutDashboard },
    schemes: { component: SchemeBrowser, title: 'Schemes', icon: Search },
    'scheme-detail': { component: SchemeDetail, title: 'Scheme Details', icon: Search },
    'scheme-compare': { component: SchemeCompare, title: 'Compare Schemes', icon: GitCompare },
    applications: { component: ApplicationsView, title: 'Applications', icon: FileText },
    chat: { component: AIChat, title: 'AI Copilot', icon: MessageSquare },
    documents: { component: DocumentsView, title: 'Documents', icon: FolderOpen },
    deadlines: { component: DeadlinesView, title: 'Deadlines', icon: Clock },
    profile: { component: ProfileView, title: 'Profile', icon: User },
    'form-filling': { component: FormCopilot, title: 'Form Assistant', icon: FileEdit },
    updates: { component: UpdatesView, title: 'Updates', icon: Newspaper },
  };

  const viewConfig = viewMap[view];

  if (viewConfig) {
    const Component = viewConfig.component;
    return (
      <Suspense fallback={<ViewLoadingFallback />}>
        <Component />
      </Suspense>
    );
  }

  // Fallback placeholder for unbuilt views
  return <ComingSoonPlaceholder title={view} icon={LayoutDashboard} />;
}

// =============================================================================
// Main Page Component
// =============================================================================

export default function Home() {
  const {
    isOnboarded,
    currentView,
    userId,
    setUserId,
    setProfile,
    setOnboarded,
    setSchemes,
    setCurrentView,
    setLoading,
  } = useAppStore();

  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    async function initialize() {
      try {
        setLoading(true);

        // 1. Seed the database
        try {
          await fetch('/api/seed', { method: 'POST' });
        } catch {
          // Seeding might fail if already seeded, that's ok
        }

        // 2. Load schemes
        try {
          const schemesRes = await fetch('/api/schemes?limit=100');
          if (schemesRes.ok) {
            const schemesData = await schemesRes.json();
            if (schemesData.success && schemesData.data?.schemes) {
              setSchemes(schemesData.data.schemes);
            }
          }
        } catch {
          // Schemes fetch failed, continue
        }

        // 3. Check if profile exists - try the current userId first
        try {
          const profileRes = await fetch(`/api/profile?userId=${userId}`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            if (profileData.success && profileData.data) {
              const p = profileData.data;
              setProfile({
                id: p.id,
                userId: p.userId,
                name: p.user?.name || 'Demo User',
                email: p.user?.email || 'demo@yojana.gov.in',
                phone: p.user?.phone,
                age: p.age,
                gender: p.gender,
                state: p.state,
                district: p.district,
                income: p.income,
                category: p.category,
                educationLevel: p.educationLevel,
                occupation: p.occupation,
                disability: p.disability ?? false,
                maritalStatus: p.maritalStatus,
                isStudent: p.isStudent ?? false,
                isFarmer: p.isFarmer ?? false,
                isEntrepreneur: p.isEntrepreneur ?? false,
              });
              setOnboarded(true);
              setCurrentView('dashboard');
            }
          }
        } catch {
          // Profile check failed, user needs to onboard
        }
      } finally {
        setLoading(false);
        setInitializing(false);
      }
    }

    initialize();
  }, [userId, setProfile, setOnboarded, setSchemes, setCurrentView, setLoading]);

  // Show loading while initializing
  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/30 relative overflow-hidden">
        {/* Saffron-White-Green top accent */}
        <div className="absolute top-0 flex h-1 w-full">
          <div className="h-full flex-1 bg-[#FF9933]" />
          <div className="h-full flex-1 bg-white dark:bg-gray-300" />
          <div className="h-full flex-1 bg-[#138808]" />
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <IndiaLogo size={56} animated />
          <div className="flex items-center gap-2">
            <AshokaChakraSpinner size={20} className="text-emerald-500" />
            <span className="text-sm font-medium text-muted-foreground">
              Loading Yojana Copilot... 🇮🇳
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  // Show onboarding if not onboarded
  if (!isOnboarded) {
    return <OnboardingFlow />;
  }

  // Main app layout
  return (
    <SidebarProvider
      defaultOpen={true}
      style={{ '--sidebar-width': '280px' } as React.CSSProperties}
    >
      <AppSidebar />
      <SidebarInset className="min-h-screen flex flex-col">
        <AppHeader />
        <main className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"
            >
              <ViewRenderer view={currentView} />
            </motion.div>
          </AnimatePresence>
        </main>
        <AppFooter />
      </SidebarInset>
    </SidebarProvider>
  );
}
