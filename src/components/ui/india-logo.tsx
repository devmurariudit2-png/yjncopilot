'use client';

import { motion } from 'framer-motion';

// =============================================================================
// Yojana Copilot - India-Themed Logo Component
// Features: Stylized India map silhouette with Ashoka Chakra wheel motif
// =============================================================================

// Round to 4 decimal places to prevent hydration mismatch
// (server and client can produce different floating-point precision)
const r = (n: number) => Math.round(n * 10000) / 10000;

interface IndiaLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

export function IndiaLogo({ size = 40, className = '', animated = false }: IndiaLogoProps) {
  const LogoContent = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="flagGradient" x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="30%" stopColor="#FF9933" />
          <stop offset="35%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#138808" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <linearGradient id="saffronGlow" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <linearGradient id="wheelGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#000080" />
          <stop offset="100%" stopColor="#0000AA" />
        </linearGradient>
        <filter id="logoGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="chakraShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="0.5" stdDeviation="0.8" floodColor="#000080" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Rounded square background with stronger tricolor */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        ry="10"
        fill="url(#flagGradient)"
        opacity="0.25"
      />
      {/* Border glow */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        ry="10"
        stroke="url(#saffronGlow)"
        strokeWidth="2"
        opacity="0.8"
      />

      {/* Stylized India map silhouette - more recognizable */}
      <path
        d="M20 4 L22 5.5 L23.5 5 L25 6 L26.5 5.5 L27.5 7 L28.5 8.5 L29.5 8 L30 9.5 L30.5 11.5 L30 13 L30.5 15 L29.5 16 L30 17.5 L29.5 19 L28.5 20.5 L29 22 L28.5 23.5 L27.5 24.5 L26.5 26.5 L25 28 L23.5 29.5 L22 30.5 L20 32 L18 30.5 L16.5 29.5 L15 28 L13.5 26.5 L12.5 24.5 L11.5 23.5 L11 22 L11.5 20.5 L10.5 19 L10 17.5 L10.5 16 L9.5 15 L10 13 L9.5 11.5 L10 9.5 L10.5 8 L11.5 8.5 L12.5 7 L13.5 5.5 L15 6 L16.5 5 L18 5.5 L20 4Z"
        fill="url(#saffronGlow)"
        opacity="0.18"
        stroke="url(#saffronGlow)"
        strokeWidth="0.7"
        strokeOpacity="0.35"
      />

      {/* Sri Lanka-like island dot */}
      <circle cx="24.5" cy="31.5" r="1" fill="url(#saffronGlow)" opacity="0.12" />

      {/* Ashoka Chakra - bolder and more visible */}
      <g transform="translate(20, 17.5)" filter="url(#chakraShadow)">
        {/* Outer ring - thicker for visibility */}
        <circle cx="0" cy="0" r="11" fill="none" stroke="#000080" strokeWidth="2" opacity="0.95" />

        {/* Inner decorative ring */}
        <circle cx="0" cy="0" r="9.5" fill="none" stroke="#000080" strokeWidth="0.5" opacity="0.4" />

        {/* 24 spokes of the Ashoka Chakra - thicker for small-size visibility */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = r(Math.cos(angle) * 3);
          const y1 = r(Math.sin(angle) * 3);
          const x2 = r(Math.cos(angle) * 9.5);
          const y2 = r(Math.sin(angle) * 9.5);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#000080"
              strokeWidth="1.3"
              opacity="0.9"
            />
          );
        })}

        {/* Center hub - larger */}
        <circle cx="0" cy="0" r="3.2" fill="#000080" opacity="0.95" />

        {/* Decorative dots between spokes on rim */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = ((i * 15 + 7.5) * Math.PI) / 180;
          const x = r(Math.cos(angle) * 10);
          const y = r(Math.sin(angle) * 10);
          return <circle key={`dot-${i}`} cx={x} cy={y} r="0.7" fill="#000080" opacity="0.45" />;
        })}
      </g>

      {/* Hindi "य" character - larger and more visible */}
      <text
        x="20"
        y="34.5"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="5.5"
        fontWeight="900"
        fill="#000080"
        opacity="0.85"
      >
        य
      </text>
    </svg>
  );

  if (animated) {
    return (
      <motion.div
        initial={{ rotate: 0 }}
        animate={{ rotate: 360 }}
        transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
        className="inline-flex"
      >
        {LogoContent}
      </motion.div>
    );
  }

  return LogoContent;
}

// =============================================================================
// Compact logo for sidebar header - redesigned for more visual impact
// =============================================================================

export function IndiaLogoCompact({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id="compactFlagGrad" x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="30%" stopColor="#FF9933" />
          <stop offset="35%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#138808" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <linearGradient id="compactSaffronGlow" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <filter id="compactChakraGlow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="0.5" stdDeviation="1" floodColor="#000080" floodOpacity="0.3" />
        </filter>
      </defs>

      {/* Rounded square background with stronger Indian flag gradient */}
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="11"
        ry="11"
        fill="url(#compactFlagGrad)"
        opacity="0.3"
      />
      {/* Prominent tricolor border */}
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="11"
        ry="11"
        stroke="url(#compactSaffronGlow)"
        strokeWidth="2.5"
        opacity="0.9"
      />

      {/* Subtle inner glow ring for depth */}
      <rect
        x="2.5"
        y="2.5"
        width="35"
        height="35"
        rx="8"
        ry="8"
        fill="none"
        stroke="url(#compactSaffronGlow)"
        strokeWidth="0.5"
        opacity="0.2"
      />

      {/* Ashoka Chakra wheel centered - bolder design */}
      <g transform="translate(20, 17)" filter="url(#compactChakraGlow)">
        {/* Outer ring - thicker for visibility at small sizes */}
        <circle cx="0" cy="0" r="12.5" fill="none" stroke="#000080" strokeWidth="2.2" opacity="0.95" />

        {/* Inner decorative ring */}
        <circle cx="0" cy="0" r="11" fill="none" stroke="#000080" strokeWidth="0.6" opacity="0.4" />

        {/* 24 spokes - thicker for small size visibility */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = r(Math.cos(angle) * 3);
          const y1 = r(Math.sin(angle) * 3);
          const x2 = r(Math.cos(angle) * 11);
          const y2 = r(Math.sin(angle) * 11);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#000080"
              strokeWidth="1.2"
              opacity="0.85"
            />
          );
        })}

        {/* Center hub - larger, bolder */}
        <circle cx="0" cy="0" r="3" fill="#000080" opacity="0.95" />

        {/* Rim dots between spokes */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = ((i * 15 + 7.5) * Math.PI) / 180;
          const x = r(Math.cos(angle) * 11.5);
          const y = r(Math.sin(angle) * 11.5);
          return <circle key={`cdot-${i}`} cx={x} cy={y} r="0.6" fill="#000080" opacity="0.4" />;
        })}
      </g>

      {/* Hindi "य" for Yojana - larger and more visible */}
      <text
        x="20"
        y="35"
        textAnchor="middle"
        fontFamily="system-ui, sans-serif"
        fontSize="5"
        fontWeight="900"
        fill="#000080"
        opacity="0.85"
      >
        य
      </text>
    </svg>
  );
}

// =============================================================================
// India Map Watermark Background Component
// =============================================================================

export function IndiaMapWatermark({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -right-10 -top-10 h-72 w-72 opacity-[0.03] dark:opacity-[0.02]"
      >
        {/* Simplified India map outline */}
        <path
          d="M100 10 L112 14 L120 12 L128 16 L136 12 L140 20 L148 24 L150 32 L146 40 L150 50 L148 58 L150 68 L146 76 L148 84 L144 92 L148 100 L144 108 L148 116 L144 124 L140 130 L136 136 L128 142 L120 148 L114 154 L108 158 L100 166 L92 158 L86 154 L80 148 L72 142 L64 136 L60 130 L56 124 L52 116 L56 108 L52 100 L56 92 L52 84 L56 76 L52 68 L56 58 L54 50 L58 40 L54 32 L56 24 L64 20 L68 12 L76 16 L84 12 L92 14 L100 10Z"
          fill="currentColor"
          className="text-emerald-600 dark:text-emerald-400"
        />
      </svg>
      <svg
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute -bottom-10 -left-10 h-64 w-64 rotate-180 opacity-[0.02] dark:opacity-[0.015]"
      >
        <path
          d="M100 10 L112 14 L120 12 L128 16 L136 12 L140 20 L148 24 L150 32 L146 40 L150 50 L148 58 L150 68 L146 76 L148 84 L144 92 L148 100 L144 108 L148 116 L144 124 L140 130 L136 136 L128 142 L120 148 L114 154 L108 158 L100 166 L92 158 L86 154 L80 148 L72 142 L64 136 L60 130 L56 124 L52 116 L56 108 L52 100 L56 92 L52 84 L56 76 L52 68 L56 58 L54 50 L58 40 L54 32 L56 24 L64 20 L68 12 L76 16 L84 12 L92 14 L100 10Z"
          fill="currentColor"
          className="text-teal-500 dark:text-teal-400"
        />
      </svg>
    </div>
  );
}

// =============================================================================
// Decorative Ashoka Chakra Spinner (for loading states)
// =============================================================================

export function AshokaChakraSpinner({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
    >
      {/* Simplified Ashoka Chakra for spinner */}
      <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.3" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = r(20 + Math.cos(angle) * 5);
        const y1 = r(20 + Math.sin(angle) * 5);
        const x2 = r(20 + Math.cos(angle) * 14);
        const y2 = r(20 + Math.sin(angle) * 14);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="1.5"
            opacity={i % 2 === 0 ? 0.8 : 0.4}
          />
        );
      })}
      <circle cx="20" cy="20" r="3" fill="currentColor" opacity="0.6" />
    </motion.svg>
  );
}

export default IndiaLogo;
