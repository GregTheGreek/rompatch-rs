import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

// `good` is the design's positive/success tone (sage). `success` is kept as
// an alias so Toast's existing `variant: 'success'` keeps rendering.
type BadgeTone =
  | 'neutral'
  | 'accent'
  | 'good'
  | 'outline'
  | 'success'
  | 'warning';

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  className?: string;
}

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-text/[0.06] text-text-dim border-transparent',
  accent: 'bg-accent/[0.18] text-accent border-accent/30',
  good: 'bg-good/[0.14] text-good border-good/30',
  outline: 'bg-transparent text-text-dim border-line',
  success: 'bg-good/[0.14] text-good border-good/30',
  warning: 'bg-warning/10 text-warning border-warning/30',
};

const SIZES: Record<NonNullable<BadgeProps['size']>, string> = {
  sm: 'h-5 px-2 text-[10.5px]',
  md: 'h-6 px-2.5 text-[11.5px]',
};

export function Badge({
  children,
  tone = 'neutral',
  size = 'sm',
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border font-mono font-medium uppercase tracking-wide',
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
