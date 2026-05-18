import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Toggle the dark palette via `data-theme="dark"` on <html>, set by
  // `useTheme()` in `src/lib/theme.ts`.
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Surfaces — raw L C H in CSS vars, composed here with <alpha-value>
        // so utilities like `bg-panel/60` work.
        bg: 'oklch(var(--bg) / <alpha-value>)',
        'page-bg': 'oklch(var(--page-bg) / <alpha-value>)',
        panel: {
          DEFAULT: 'oklch(var(--panel) / <alpha-value>)',
          hi: 'oklch(var(--panel-hi) / <alpha-value>)',
        },
        sidebar: 'oklch(var(--sidebar) / <alpha-value>)',
        text: {
          DEFAULT: 'oklch(var(--text) / <alpha-value>)',
          dim: 'oklch(var(--text-dim) / <alpha-value>)',
          faint: 'oklch(var(--text-faint) / <alpha-value>)',
        },
        // Borders — alpha is baked into the CSS var, so no <alpha-value>.
        line: 'var(--line)',
        accent: {
          DEFAULT: 'oklch(var(--accent) / <alpha-value>)',
          ink: 'oklch(var(--accent-ink) / <alpha-value>)',
        },
        good: 'oklch(var(--good) / <alpha-value>)',

        // ── Aliases kept so components not touched in this pass keep
        // rendering. New code should reach for the design names above
        // (panel, panel-hi, text-dim, line, accent, good). ──
        fg: {
          DEFAULT: 'oklch(var(--text) / <alpha-value>)',
          muted: 'oklch(var(--text-dim) / <alpha-value>)',
          subtle: 'oklch(var(--text-faint) / <alpha-value>)',
        },
        'bg-raised': 'oklch(var(--panel) / <alpha-value>)',
        'bg-input': 'oklch(var(--panel-hi) / <alpha-value>)',
        'bg-border': 'var(--line)',
        // The design uses a single accent (with brightness/shadow for state);
        // fold the old hover/active/subtle shades onto it.
        'accent-hover': 'oklch(var(--accent) / <alpha-value>)',
        'accent-active': 'oklch(var(--accent) / <alpha-value>)',
        'accent-subtle': 'oklch(var(--accent) / <alpha-value>)',
        success: 'oklch(var(--good) / <alpha-value>)',
        warning: '#fbbf24',
        danger: '#f87171',
      },
      fontFamily: {
        sans: ['var(--font-ui)'],
        ui: ['var(--font-ui)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.25)',
        primary:
          'inset 0 1px 0 rgba(255,255,255,0.18), 0 4px 14px -2px var(--accent-glow)',
        cover:
          'inset 0 0 0 1px rgba(255,255,255,0.06), 0 6px 18px -8px rgba(0,0,0,0.5)',
        window: 'var(--window-shadow)',
        glow: '0 0 0 1px var(--accent-glow), 0 8px 24px var(--accent-glow)',
      },
      animation: {
        'fade-in': 'fadeIn 120ms ease-out',
        'slide-up': 'slideUp 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-right': 'slideInRight 250ms cubic-bezier(0.22, 1, 0.36, 1)',
        'pulse-glow': 'pulseGlow 1400ms ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(40px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        pulseGlow: {
          '0%, 100%': {
            boxShadow:
              '0 0 0 0 var(--accent-glow), 0 0 24px var(--accent-glow)',
          },
          '50%': {
            boxShadow:
              '0 0 0 6px transparent, 0 0 36px var(--accent-glow)',
          },
        },
      },
    },
  },
  plugins: [],
};

export default config;
