import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getVersion } from '@tauri-apps/api/app';
import { cn } from '../lib/cn';
import {
  CartridgeIcon,
  PackageIcon,
  SettingsIcon,
  ShelfIcon,
  SparkleIcon,
} from '../lib/icons';
import { useLibrary } from '../lib/library';

export type Page = 'library' | 'patcher' | 'browse';

function useAppVersion(): string | null {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getVersion()
      .then((v) => {
        if (!cancelled) setVersion(v);
      })
      .catch(() => {
        // Tauri API can fail in non-Tauri contexts (e.g. browser dev); stay
        // silent and just don't render the footer.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return version;
}

interface SidebarProps {
  open: boolean;
  currentPage: Page;
  onPageChange: (page: Page) => void;
  onOpenPreferences: () => void;
}

export function Sidebar({
  open,
  currentPage,
  onPageChange,
  onOpenPreferences,
}: SidebarProps) {
  const version = useAppVersion();
  const { state } = useLibrary();
  const libraryCount = state.status === 'ready' ? state.roms.length : undefined;

  return (
    <aside
      data-tauri-drag-region
      aria-label="Primary navigation"
      className={cn(
        'shrink-0 h-full bg-sidebar border-r border-line',
        'flex flex-col overflow-hidden',
        'transition-[width,transform] duration-200 ease-out',
        open ? 'w-[232px] translate-x-0' : 'w-0 -translate-x-full',
      )}
    >
      {/* Brand block */}
      <div
        data-tauri-drag-region
        className="pt-12 pb-5 px-5 select-none shrink-0 flex items-center gap-3"
      >
        <div
          aria-hidden
          className="w-[34px] h-[34px] flex items-center justify-center text-white shrink-0"
          style={{
            borderRadius: 9,
            background:
              'linear-gradient(135deg, oklch(var(--accent)) 0%, color-mix(in oklab, oklch(var(--accent)) 60%, #000 40%) 100%)',
          }}
        >
          <CartridgeIcon size={20} />
        </div>
        <div className="min-w-0">
          <div
            data-tauri-drag-region
            className="font-display italic text-[22px] leading-none text-text"
          >
            Rom
          </div>
          <div
            data-tauri-drag-region
            className="mt-1 font-mono text-[9.5px] uppercase tracking-[2px] text-text-faint"
          >
            Library &amp; Patcher
          </div>
        </div>
      </div>

      {/* Workspace nav */}
      <nav className="flex flex-col gap-1 px-3 mt-2">
        <NavItem
          icon={<ShelfIcon size={17} />}
          label="Library"
          count={libraryCount}
          active={currentPage === 'library'}
          onClick={() => onPageChange('library')}
        />
        <NavItem
          icon={<PackageIcon size={17} />}
          label="Patcher"
          active={currentPage === 'patcher'}
          onClick={() => onPageChange('patcher')}
        />
        <NavItem
          icon={<SparkleIcon size={17} />}
          label="Discover hacks"
          active={currentPage === 'browse'}
          onClick={() => onPageChange('browse')}
        />
      </nav>

      {/* Footer: preferences row + version. */}
      <div className="mt-auto flex flex-col gap-1 p-3" data-tauri-drag-region>
        <button
          type="button"
          onClick={onOpenPreferences}
          aria-label="Open preferences"
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-md',
            'text-[13px] font-ui tracking-[-0.1px] text-text-dim',
            'hover:bg-text/[0.04] hover:text-text',
            'transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
          )}
        >
          <SettingsIcon size={15} className="text-text-faint" />
          <span>Preferences</span>
          {version && (
            <span className="ml-auto font-mono text-[10px] text-text-faint">
              v{version}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}

interface NavItemProps {
  icon: ReactNode;
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, label, count, active, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex items-center gap-2.5 h-9 px-3 rounded-md text-left select-none',
        'text-[13.5px] font-ui tracking-[-0.1px]',
        'transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
        active
          ? 'bg-text/[0.07] text-text'
          : 'text-text-dim hover:bg-text/[0.04] hover:text-text',
      )}
    >
      {active && (
        <span
          aria-hidden
          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-accent"
        />
      )}
      <span className={cn('shrink-0', active ? 'text-text' : 'text-text-faint')}>
        {icon}
      </span>
      <span className="truncate flex-1">{label}</span>
      {count !== undefined && (
        <span
          className={cn(
            'inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 rounded-full',
            'font-mono text-[10px] tracking-[0.3px]',
            'bg-text/[0.06] text-text-faint',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
