'use client';

import {
  LayoutDashboard,
  Search,
  FileText,
  MessageSquare,
  FolderOpen,
  Clock,
  User,
  Sparkles,
  GitCompare,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { APP_NAME, APP_NAME_HINDI } from '@/lib/constants';
import type { AppView } from '@/types';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

// Navigation items configuration
const NAV_ITEMS: {
  label: string;
  view: AppView;
  icon: React.ElementType;
}[] = [
  { label: 'Dashboard', view: 'dashboard', icon: LayoutDashboard },
  { label: 'Schemes', view: 'schemes', icon: Search },
  { label: 'Compare Schemes', view: 'scheme-compare', icon: GitCompare },
  { label: 'My Applications', view: 'applications', icon: FileText },
  { label: 'AI Copilot', view: 'chat', icon: MessageSquare },
  { label: 'Documents', view: 'documents', icon: FolderOpen },
  { label: 'Deadlines', view: 'deadlines', icon: Clock },
  { label: 'Profile', view: 'profile', icon: User },
];

export function AppSidebar() {
  const { currentView, setCurrentView, notifications, toggleSidebar } = useAppStore();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleNavClick = (view: AppView) => {
    setCurrentView(view);
    // Close mobile sidebar after navigation
    toggleSidebar();
  };

  return (
    <Sidebar
      className="border-r border-emerald-100 dark:border-emerald-900/30"
      style={{ '--sidebar-width': '280px' } as React.CSSProperties}
    >
      {/* Logo / Brand */}
      <SidebarHeader className="p-4 pb-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-200 dark:shadow-emerald-900/30">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
              {APP_NAME}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {APP_NAME_HINDI}
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      {/* Navigation */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-emerald-600/70 dark:text-emerald-400/70">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = currentView === item.view;
                const Icon = item.icon;

                return (
                  <SidebarMenuItem key={item.view}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => handleNavClick(item.view)}
                      className={`group relative min-h-11 transition-all duration-200 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 dark:hover:bg-emerald-950/70'
                          : 'hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20'
                      }`}
                      tooltip={item.label}
                    >
                      <Icon
                        className={`h-5 w-5 transition-colors ${
                          isActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                        }`}
                      />
                      <span className="font-medium text-sm">{item.label}</span>
                      {item.view === 'chat' && (
                        <Badge className="ml-auto h-5 bg-emerald-500 px-1.5 text-[10px] text-white">
                          AI
                        </Badge>
                      )}
                    </SidebarMenuButton>
                    {/* Notification badge for specific items */}
                    {item.view === 'deadlines' && unreadCount > 0 && (
                      <SidebarMenuBadge className="bg-red-500 text-white">
                        {unreadCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      {/* Footer with CTA */}
      <SidebarFooter className="p-4">
        <Button
          onClick={() => handleNavClick('chat')}
          className="w-full min-h-11 bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-200 hover:from-emerald-600 hover:to-teal-700 dark:shadow-emerald-900/30 dark:hover:from-emerald-600 dark:hover:to-teal-700"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          Quick Scheme Match
        </Button>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          AI-powered scheme matching
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
