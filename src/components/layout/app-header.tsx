'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  Search,
  Bell,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  X,
  Clock,
  CheckCircle,
  Info,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAppStore } from '@/store/app-store';
import { APP_NAME } from '@/lib/constants';
import type { AppView, Notification, NotificationType } from '@/types';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

// Hydration-safe client detection
const emptySubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

// View title mapping
const VIEW_TITLES: Record<AppView, string> = {
  onboarding: 'Welcome',
  dashboard: 'Dashboard',
  schemes: 'Schemes',
  'scheme-detail': 'Scheme Details',
  'scheme-compare': 'Compare Schemes',
  applications: 'My Applications',
  chat: 'AI Copilot',
  documents: 'Documents',
  deadlines: 'Deadlines',
  profile: 'Profile',
  'form-filling': 'Form Assistant',
  updates: 'Updates',
};

const VIEW_PARENTS: Partial<Record<AppView, { label: string; view: AppView }>> = {
  'scheme-detail': { label: 'Schemes', view: 'schemes' },
  'form-filling': { label: 'Applications', view: 'applications' },
};

// Notification icon mapping
function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case 'deadline':
      return <Clock className="h-4 w-4 text-orange-500" />;
    case 'status_update':
      return <CheckCircle className="h-4 w-4 text-emerald-500" />;
    case 'reminder':
      return <Bell className="h-4 w-4 text-blue-500" />;
    case 'info':
      return <Info className="h-4 w-4 text-purple-500" />;
    default:
      return <Bell className="h-4 w-4 text-muted-foreground" />;
  }
}

// Time ago helper
function timeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// =============================================================================
// Notifications Panel Component
// =============================================================================

function NotificationsPanel({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  onClose,
}: {
  notifications: Notification[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (view: AppView) => void;
  onClose: () => void;
}) {
  const handleNotificationClick = useCallback(
    (notification: Notification) => {
      if (!notification.isRead) {
        onMarkRead(notification.id);
      }
      // Navigate based on notification type
      if (notification.type === 'deadline') {
        onNavigate('deadlines');
      } else if (notification.type === 'status_update') {
        onNavigate('applications');
      } else if (notification.type === 'info') {
        onNavigate('schemes');
      } else if (notification.type === 'reminder') {
        onNavigate('documents');
      }
      onClose();
    },
    [onMarkRead, onNavigate, onClose]
  );

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Bell className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">No notifications</p>
        <p className="text-xs text-muted-foreground/70">
          You&apos;re all caught up!
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-1 pb-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-foreground">Notifications</h4>
          {unreadCount > 0 && (
            <Badge
              variant="secondary"
              className="h-5 bg-emerald-100 px-1.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400"
            >
              {unreadCount} new
            </Badge>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
            onClick={onMarkAllRead}
          >
            Mark all as read
          </Button>
        )}
      </div>
      <Separator className="mb-1" />

      {/* Notification List */}
      <ScrollArea className="max-h-96">
        <div className="flex flex-col gap-0.5">
          {notifications.map((notification) => (
            <button
              key={notification.id}
              onClick={() => handleNotificationClick(notification)}
              className={`flex items-start gap-3 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-accent/50 ${
                !notification.isRead ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
              }`}
            >
              {/* Icon */}
              <div className="mt-0.5 flex-shrink-0">
                <NotificationIcon type={notification.type} />
              </div>

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`text-sm leading-tight ${
                      !notification.isRead ? 'font-semibold text-foreground' : 'font-medium text-foreground/80'
                    }`}
                  >
                    {notification.title}
                  </p>
                  {!notification.isRead && (
                    <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {notification.message}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground/70">
                  {timeAgo(notification.createdAt)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

// =============================================================================
// App Header Component
// =============================================================================

export function AppHeader() {
  const {
    currentView,
    setCurrentView,
    notifications,
    searchSchemes,
    profile,
    toggleSidebar,
    setNotifications,
    markNotificationRead,
    userId,
  } = useAppStore();
  const { theme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const hydrated = useHydrated();

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const title = VIEW_TITLES[currentView] || 'Dashboard';
  const parent = VIEW_PARENTS[currentView];

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    try {
      const res = await fetch(`/api/notifications?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data?.notifications) {
          setNotifications(
            data.data.notifications.map((n: Record<string, unknown>) => ({
              id: n.id as string,
              userId: n.userId as string,
              title: n.title as string,
              message: n.message as string,
              type: n.type as NotificationType,
              isRead: n.isRead as boolean,
              relatedId: (n.relatedId as string) || undefined,
              createdAt: n.createdAt as string,
            }))
          );
        }
      }
    } catch {
      // Failed to fetch notifications, continue with store data
    } finally {
      setLoadingNotifications(false);
    }
  }, [userId, setNotifications]);

  // Fetch notifications on mount
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Fetch notifications when popover opens
  const handleNotificationsOpenChange = useCallback(
    (open: boolean) => {
      setNotificationsOpen(open);
      if (open) {
        fetchNotifications();
      }
    },
    [fetchNotifications]
  );

  // Mark a single notification as read
  const handleMarkRead = useCallback(
    async (id: string) => {
      markNotificationRead(id);
      try {
        await fetch('/api/notifications', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notificationId: id }),
        });
      } catch {
        // Silent fail for mark-as-read
      }
    },
    [markNotificationRead]
  );

  // Mark all notifications as read
  const handleMarkAllRead = useCallback(async () => {
    // Optimistically update store
    const updatedNotifications = notifications.map((n) => ({ ...n, isRead: true }));
    setNotifications(updatedNotifications);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, markAll: true }),
      });
    } catch {
      // Silent fail for mark-all-read
    }
  }, [notifications, setNotifications, userId]);

  const handleSearch = (value: string) => {
    setSearchValue(value);
    searchSchemes(value);
  };

  const handleSearchSubmit = () => {
    if (searchValue.trim()) {
      setCurrentView('schemes');
    }
  };

  const userInitials = profile?.name
    ? profile.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'DU';

  return (
    <header className="sticky top-0 z-30 flex flex-col">
      <div className="flex h-14 items-center gap-2 border-b border-border/40 bg-background/80 px-4 backdrop-blur-lg sm:px-6">
      {/* Mobile hamburger + sidebar trigger */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <SidebarTrigger className="hidden md:flex" />
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <Breadcrumb className="hidden sm:flex">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink
                onClick={() => setCurrentView('dashboard')}
                className="cursor-pointer bg-gradient-to-r from-[#FF9933] via-[#000080] to-[#138808] bg-clip-text text-transparent hover:from-[#e68a2e] hover:via-[#0000a0] hover:to-[#0f7a06]"
              >
                {APP_NAME}
              </BreadcrumbLink>
            </BreadcrumbItem>
            {parent && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink
                    onClick={() => setCurrentView(parent.view)}
                    className="cursor-pointer text-muted-foreground hover:text-emerald-600"
                  >
                    {parent.label}
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-foreground">
                {title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {/* Mobile: just show the title */}
        <h1 className="text-sm font-semibold text-foreground sm:hidden">{title}</h1>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Right side actions */}
      <div className="flex items-center gap-2">
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 200, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSearchSubmit();
                }}
              >
                <Input
                  placeholder="Search schemes..."
                  value={searchValue}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="h-8 w-full text-sm"
                  autoFocus
                />
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => {
            setSearchOpen(!searchOpen);
            if (searchOpen) {
              setSearchValue('');
              searchSchemes('');
            }
          }}
          aria-label={searchOpen ? 'Close search' : 'Open search'}
        >
          {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </Button>

        {/* Notification bell with popover */}
        <Popover open={notificationsOpen} onOpenChange={handleNotificationsOpenChange}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-8 w-8"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </motion.span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80 rounded-lg p-3"
            sideOffset={8}
          >
            {loadingNotifications && notifications.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              </div>
            ) : (
              <NotificationsPanel
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                onNavigate={setCurrentView}
                onClose={() => setNotificationsOpen(false)}
              />
            )}
          </PopoverContent>
        </Popover>

        {/* Dark mode toggle */}
        {hydrated && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle theme"
          >
            <motion.div
              initial={false}
              animate={{ rotate: theme === 'dark' ? 180 : 0 }}
              transition={{ duration: 0.3 }}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </motion.div>
          </Button>
        )}

        {/* User avatar dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-8 w-8 border border-emerald-200 dark:border-emerald-800">
                <AvatarFallback className="bg-emerald-50 text-emerald-700 text-xs font-semibold dark:bg-emerald-950 dark:text-emerald-400">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{profile?.name || 'Demo User'}</p>
                <p className="text-xs text-muted-foreground">
                  {profile?.email || 'demo@yojana.gov.in'}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setCurrentView('profile')}>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setCurrentView('profile')}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600 dark:text-red-400">
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      </div>
      {/* Saffron-White-Green tricolor accent bar */}
      <div className="flex h-[3px] w-full shrink-0">
        <div className="h-full flex-1 bg-[#FF9933]" />
        <div className="h-full flex-1 bg-white dark:bg-gray-300" />
        <div className="h-full flex-1 bg-[#138808]" />
      </div>
    </header>
  );
}
