'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-emerald-200/60 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-emerald-50/50 dark:border-emerald-800/30 dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-emerald-950/20">
      {/* Saffron-White-Green accent bar */}
      <div className="flex h-0.5 w-full">
        <div className="h-full flex-1 bg-[#FF9933]" />
        <div className="h-full flex-1 bg-white dark:bg-gray-300" />
        <div className="h-full flex-1 bg-[#138808]" />
      </div>
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-4">
        {/* Desktop layout */}
        <div className="hidden sm:flex sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <span>&copy; 2026 Yojana Copilot</span>
            <span className="text-emerald-300 dark:text-emerald-700">|</span>
            <span className="inline-flex items-center gap-1">
              🪷 Made with <Heart className="h-3 w-3 fill-red-500 text-red-500" /> for Bharat 🇮🇳
            </span>
            <span className="text-emerald-300 dark:text-emerald-700">|</span>
            <span className="text-xs text-emerald-600/70 dark:text-emerald-400/70">Jai Hind 🇮🇳</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-[#FF9933] dark:hover:text-[#FF9933]"
            >
              About
            </Link>
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
            >
              Privacy
            </Link>
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-[#138808] dark:hover:text-[#138808]"
            >
              Help
            </Link>
            <span className="ml-2 rounded-full bg-gradient-to-r from-[#FF9933]/10 via-white/10 to-[#138808]/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:from-[#FF9933]/20 dark:via-gray-700/20 dark:to-[#138808]/20 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30">
              v1.0.0
            </span>
          </div>
        </div>

        {/* Mobile layout - stacked */}
        <div className="flex flex-col items-center gap-2 sm:hidden">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>&copy; 2026 Yojana Copilot</span>
            <span className="text-emerald-300 dark:text-emerald-700">|</span>
            <span className="inline-flex items-center gap-1">
              🪷 Made with <Heart className="h-2.5 w-2.5 fill-red-500 text-red-500" /> for Bharat 🇮🇳
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="text-emerald-600/70 dark:text-emerald-400/70">Jai Hind 🇮🇳</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-[#FF9933]"
            >
              About
            </Link>
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-emerald-600"
            >
              Privacy
            </Link>
            <Link
              href="#"
              className="text-xs text-muted-foreground transition-colors hover:text-[#138808]"
            >
              Help
            </Link>
            <span className="rounded-full bg-gradient-to-r from-[#FF9933]/10 via-white/10 to-[#138808]/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200/50">
              v1.0.0
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
