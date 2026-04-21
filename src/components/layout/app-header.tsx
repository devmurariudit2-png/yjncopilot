'use client';

import { useState, useSyncExternalStore } from 'react';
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
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAppStore } from '@/store/app-store';
import { APP_NAME } from '@/lib/constants';
import type { AppView } from '@/types';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
  applications: 'My Applications',
  chat: 'AI Copilot',
  documents: 'Documents',
  deadlines: 'Deadlines',
  profile: 'Profile',
  'form-filling': 'Form Assistant',
};

const VIEW_PARENTS: Partial<Record<AppView, { label: string; view: AppView }>> = {
  'scheme-detail': { label: 'Schemes', view: 'schemes' },
  'form-filling': { label: 'Applications', view: 'applications' },
};

export function AppHeader() {
  const { currentView, setCurrentView, notifications, searchSchemes, profile, toggleSidebar } =
    useAppStore();
  const { theme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const hydrated = useHydrated();

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const title = VIEW_TITLES[currentView] || 'Dashboard';
  const parent = VIEW_PARENTS[currentView];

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
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/40 bg-background/80 px-4 backdrop-blur-lg sm:px-6">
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
                className="cursor-pointer text-muted-foreground hover:text-emerald-600"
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

      {/* Search bar - expandable */}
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

        {/* Notification bell */}
        <Button
          variant="ghost"
          size="icon"
          className="relative h-8 w-8"
          onClick={() => setCurrentView('deadlines')}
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
    </header>
  );
}
