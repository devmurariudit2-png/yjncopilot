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
  Flame,
  Wheat,
  Landmark,
  HeartPulse,
  GraduationCap,
  Home,
  Briefcase,
  Building2,
  Banknote,
  Sparkle,
  Newspaper,
} from 'lucide-react';
import { useAppStore } from '@/store/app-store';
import { APP_NAME, APP_NAME_HINDI } from '@/lib/constants';
import { IndiaLogoCompact } from '@/components/ui/india-logo';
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

// Navigation items with Indian-themed emoji icons
const NAV_ITEMS: {
  label: string;
  labelHindi?: string;
  view: AppView;
  icon: React.ElementType;
  emoji: string;
}[] = [
  { label: 'Dashboard', labelHindi: 'डैशबोर्ड', view: 'dashboard', icon: LayoutDashboard, emoji: '🏛️' },
  { label: 'Schemes', labelHindi: 'योजनाएँ', view: 'schemes', icon: Search, emoji: '🔍' },
  { label: 'Compare Schemes', labelHindi: 'तुलना करें', view: 'scheme-compare', icon: GitCompare, emoji: '⚖️' },
  { label: 'My Applications', labelHindi: 'आवेदन', view: 'applications', icon: FileText, emoji: '📋' },
  { label: 'AI Copilot', labelHindi: 'AI सहायक', view: 'chat', icon: MessageSquare, emoji: '🤖' },
  { label: 'Documents', labelHindi: 'दस्तावेज़', view: 'documents', icon: FolderOpen, emoji: '📂' },
  { label: 'Deadlines', labelHindi: 'समय सीमा', view: 'deadlines', icon: Clock, emoji: '⏰' },
  { label: 'Updates', labelHindi: 'अपडेट', view: 'updates', icon: Newspaper, emoji: '📰' },
  { label: 'Profile', labelHindi: 'प्रोफ़ाइल', view: 'profile', icon: User, emoji: '👤' },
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
      {/* Logo / Brand - India themed */}
      <SidebarHeader className="p-4 pb-2">
        <div className="flex items-center gap-3">
          <IndiaLogoCompact size={42} />
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight bg-gradient-to-r from-[#FF9933] via-[#000080] to-[#138808] bg-clip-text text-transparent">
              {APP_NAME}
            </span>
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              {APP_NAME_HINDI}
              <span className="text-[9px]">🇮🇳</span>
            </span>
          </div>
        </div>
        {/* Saffron-White-Green accent bar */}
        <div className="mt-2 flex h-1 w-full overflow-hidden rounded-full">
          <div className="h-full flex-1 bg-[#FF9933]" />
          <div className="h-full flex-1 bg-white dark:bg-gray-200" />
          <div className="h-full flex-1 bg-[#138808]" />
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
                          ? 'bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 hover:from-emerald-100 hover:to-teal-100 dark:from-emerald-950/50 dark:to-teal-950/30 dark:text-emerald-400 dark:hover:from-emerald-950/70'
                          : 'hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20'
                      }`}
                      tooltip={item.label}
                    >
                      <span className="text-base leading-none">{item.emoji}</span>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm leading-tight">{item.label}</span>
                        <span className={`text-[9px] text-muted-foreground leading-tight ${isActive ? 'block' : 'hidden group-hover:block'}`}>{item.labelHindi}</span>
                      </div>
                      {item.view === 'chat' && (
                        <Badge className="ml-auto h-5 bg-gradient-to-r from-[#FF9933] to-[#138808] px-1.5 text-[10px] text-white">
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
          className="w-full min-h-11 bg-gradient-to-r from-[#FF9933] via-emerald-600 to-[#138808] text-white shadow-lg shadow-emerald-200 hover:from-[#e68a2e] hover:via-emerald-700 hover:to-[#0f7a06] dark:shadow-emerald-900/30"
        >
          <Sparkles className="mr-2 h-4 w-4" />
          🇮🇳 Quick Scheme Match
        </Button>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          AI-powered scheme matching ✨
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
