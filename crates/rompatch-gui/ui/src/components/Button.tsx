import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
  full?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-accent text-accent-ink shadow-primary hover:brightness-105 active:brightness-95 disabled:brightness-100',
  secondary:
    'bg-panel-hi text-text border border-line hover:bg-panel',
  ghost:
    'bg-transparent text-text-dim hover:bg-panel-hi hover:text-text',
  danger:
    'bg-transparent text-danger border border-line hover:bg-danger/10',
};

// Heights / paddings / type-scale from the design's Button atom.
const SIZES: Record<Size, string> = {
  sm: 'h-[30px] px-3 text-[12.5px] gap-1.5',
  md: 'h-[38px] px-4 text-[13.5px] gap-2',
  lg: 'h-[48px] px-[22px] text-[15px] gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    leftIcon,
    rightIcon,
    loading,
    disabled,
    full,
    className,
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center font-ui font-medium select-none whitespace-nowrap',
        'rounded-full tracking-[-0.1px]',
        'transition-[transform,background-color,color,opacity,filter] duration-150',
        'active:translate-y-[0.5px] outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-bg',
        'disabled:cursor-not-allowed disabled:opacity-40',
        full ? 'justify-center w-full' : 'justify-start',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      <span className={cn(loading && 'opacity-60')}>{children}</span>
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
});
