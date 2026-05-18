import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex items-end gap-6 px-11 pt-9 pb-6',
        className,
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="font-mono text-[10.5px] uppercase tracking-[2px] text-text-faint mb-2">
          {eyebrow}
        </div>
        <h1 className="m-0 font-display italic text-[44px] font-normal text-text leading-none tracking-[-1.5px]">
          {title}
        </h1>
        {meta && (
          <div className="mt-2 font-mono text-[11.5px] text-text-faint tracking-[0.3px]">
            {meta}
          </div>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}
