import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getVersion } from '@tauri-apps/api/app';
import { Switch } from './Switch';
import { useToast } from './Toast';
import { cn } from '../lib/cn';
import { formatIpcError } from '../lib/errors';
import {
  CartridgeIcon,
  FolderIcon,
  InfoIcon,
  PackageIcon,
  SparkleIcon,
  XIcon,
} from '../lib/icons';
import { useLibrary } from '../lib/library';
import { usePatchingPrefs } from '../lib/prefs';
import { ACCENT_HEX } from '../lib/theme';
import type { Accent, Theme } from '../lib/theme';
import {
  librarySetRoot,
  pickDirectory,
} from '../lib/tauri';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
}

type Section = 'appearance' | 'patching' | 'storage' | 'about';

interface SectionDef {
  id: Section;
  label: string;
  icon: ReactNode;
}

const SECTIONS: SectionDef[] = [
  { id: 'appearance', label: 'Appearance', icon: <SparkleIcon size={15} /> },
  { id: 'patching', label: 'Patching', icon: <PackageIcon size={15} /> },
  { id: 'storage', label: 'Storage', icon: <FolderIcon size={15} /> },
  { id: 'about', label: 'About', icon: <InfoIcon size={15} /> },
];

export function PreferencesModal({
  open,
  onClose,
  theme,
  setTheme,
  accent,
  setAccent,
}: PreferencesModalProps) {
  const [section, setSection] = useState<Section>('appearance');

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const sectionDef = SECTIONS.find((s) => s.id === section)!;

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center',
        'bg-black/70 backdrop-blur-[4px] animate-fade-in',
      )}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Preferences"
    >
      <div
        className={cn(
          'flex w-[720px] h-[520px] rounded-[18px] border border-line bg-bg overflow-hidden',
          'shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)]',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left pane: section nav */}
        <aside className="w-[200px] shrink-0 bg-sidebar border-r border-line p-5 flex flex-col">
          <div className="font-display italic text-[24px] leading-none tracking-[-0.4px] text-text mb-5">
            Preferences
          </div>
          <nav className="flex flex-col gap-1 -mx-2">
            {SECTIONS.map((s) => (
              <SectionNavItem
                key={s.id}
                label={s.label}
                icon={s.icon}
                active={section === s.id}
                onClick={() => setSection(s.id)}
              />
            ))}
          </nav>
        </aside>

        {/* Right pane: content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="flex items-center justify-between gap-3 px-7 pt-6 pb-4 border-b border-line">
            <h2 className="font-display italic text-[22px] leading-none tracking-[-0.4px] text-text">
              {sectionDef.label}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preferences"
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center',
                'text-text-faint hover:text-text hover:bg-text/[0.06]',
                'transition-colors duration-150',
              )}
            >
              <XIcon size={16} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-7 py-5">
            {section === 'appearance' && (
              <AppearanceSection
                theme={theme}
                setTheme={setTheme}
                accent={accent}
                setAccent={setAccent}
              />
            )}
            {section === 'patching' && <PatchingSection />}
            {section === 'storage' && <StorageSection />}
            {section === 'about' && <AboutSection />}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sections ────────────────────────────────────────────────

function AppearanceSection({
  theme,
  setTheme,
  accent,
  setAccent,
}: {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
}) {
  return (
    <>
      <SettingRow title="Theme" hint="Auto follows your system appearance.">
        <div className="flex gap-2.5">
          <ThemeCard
            label="Light"
            tone="light"
            active={theme === 'light'}
            onClick={() => setTheme('light')}
          />
          <ThemeCard
            label="Dark"
            tone="dark"
            active={theme === 'dark'}
            onClick={() => setTheme('dark')}
          />
          <ThemeCard
            label="Auto"
            tone="auto"
            active={theme === 'auto'}
            onClick={() => setTheme('auto')}
          />
        </div>
      </SettingRow>

      <SettingRow
        title="Accent"
        hint="Color used for buttons, focus rings, and the brand mark."
      >
        <div className="flex gap-2">
          {(['amber', 'sage', 'coral', 'indigo'] as const).map((id) => (
            <AccentSwatch
              key={id}
              name={id}
              active={accent === id}
              onClick={() => setAccent(id)}
            />
          ))}
        </div>
      </SettingRow>
    </>
  );
}

function PatchingSection() {
  const { prefs, update } = usePatchingPrefs();
  return (
    <>
      <SettingRow
        title="Strip ROM header before patching"
        hint="Detect and remove SMC/iNES/FDS/LYNX headers automatically. Use this when a patch targets the headerless image."
      >
        <Switch
          checked={prefs.stripHeader}
          onCheckedChange={(v) => update({ stripHeader: v })}
        />
      </SettingRow>
      <SettingRow
        title="Fix internal checksum after patching"
        hint="Recompute and write the Game Boy / Mega Drive checksum into the patched output so it boots cleanly on hardware and accurate emulators."
      >
        <Switch
          checked={prefs.fixChecksum}
          onCheckedChange={(v) => update({ fixChecksum: v })}
        />
      </SettingRow>
    </>
  );
}

function StorageSection() {
  const { state, refresh } = useLibrary();
  const { toast } = useToast();
  const [changing, setChanging] = useState(false);

  const root = state.status === 'ready' ? state.root : 'Loading…';

  async function handleChange() {
    setChanging(true);
    try {
      const picked = await pickDirectory(
        state.status === 'ready' ? state.root : undefined,
        'Choose ROM library folder',
      );
      if (!picked) return;
      await librarySetRoot(picked);
      await refresh();
      toast({
        title: 'Library folder updated',
        description: picked,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Could not change folder',
        description: formatIpcError(err),
        variant: 'error',
      });
    } finally {
      setChanging(false);
    }
  }

  return (
    <>
      <SettingRow
        title="ROM library folder"
        hint="Where Rom stores imported ROMs and patched outputs."
        stacked
      >
        <div
          className={cn(
            'flex items-stretch rounded-[10px] border border-line bg-panel overflow-hidden',
          )}
        >
          <div
            className={cn(
              'flex items-center gap-2.5 px-3.5 py-2.5 flex-1 min-w-0',
              'font-mono text-[11.5px] text-text-dim tracking-[0.2px]',
              'overflow-hidden whitespace-nowrap',
            )}
          >
            <FolderIcon size={14} className="text-text-faint shrink-0" />
            <span className="overflow-hidden text-ellipsis whitespace-nowrap">
              {root}
            </span>
          </div>
          <button
            type="button"
            onClick={handleChange}
            disabled={changing}
            className={cn(
              'px-4 text-text-dim border-l border-line',
              'font-ui text-[12.5px] hover:bg-panel-hi disabled:opacity-50',
              'transition-colors duration-150',
            )}
          >
            {changing ? 'Choosing…' : 'Choose…'}
          </button>
        </div>
      </SettingRow>
    </>
  );
}

function AboutSection() {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getVersion()
      .then((v) => {
        if (!cancelled) setVersion(v);
      })
      .catch(() => {
        /* non-Tauri context — stay silent */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-2 pt-6 text-center">
      <div
        className={cn(
          'w-16 h-16 rounded-2xl flex items-center justify-center text-white',
          'shadow-[0_8px_24px_-8px_var(--accent-glow),inset_0_1px_0_rgba(255,255,255,0.2)]',
        )}
        style={{
          background:
            'linear-gradient(135deg, oklch(var(--accent)) 0%, color-mix(in oklab, oklch(var(--accent)) 60%, #000 40%) 100%)',
        }}
      >
        <CartridgeIcon size={32} />
      </div>
      <div className="mt-3.5 font-display italic text-[28px] tracking-[-0.5px] text-text">
        Rom
      </div>
      {version && (
        <div className="font-mono text-[11px] text-text-faint tracking-[0.5px]">
          v{version}
        </div>
      )}
      <p className="mt-4 font-ui text-[13px] text-text-dim leading-[1.55] max-w-[380px]">
        A library and patcher for legally obtained ROMs and community hacks.
        Built with love for the preservation community.
      </p>
    </div>
  );
}

// ── Atoms ───────────────────────────────────────────────────

function SectionNavItem({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative flex items-center gap-2.5 h-9 px-3 rounded-md text-left select-none',
        'text-[13.5px] font-ui tracking-[-0.1px]',
        'transition-colors duration-150',
        active
          ? 'bg-text/[0.07] text-text'
          : 'text-text-dim hover:bg-text/[0.04]',
      )}
    >
      {active && (
        <span
          aria-hidden
          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-accent"
        />
      )}
      <span className={cn('shrink-0', active ? 'text-accent' : 'text-text-faint')}>
        {icon}
      </span>
      {label}
    </button>
  );
}

function SettingRow({
  title,
  hint,
  children,
  stacked,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        'py-4 border-b border-line last:border-b-0',
        stacked ? 'flex flex-col gap-3' : 'flex items-start justify-between gap-6',
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="font-ui text-[13.5px] font-semibold text-text">
          {title}
        </div>
        {hint && (
          <div className="mt-0.5 font-ui text-[12px] text-text-dim leading-relaxed max-w-[360px]">
            {hint}
          </div>
        )}
      </div>
      <div className={cn(stacked ? 'w-full' : 'shrink-0')}>{children}</div>
    </div>
  );
}

// Inline thumbnail showing what the theme looks like — small ROM-card mock.
function ThemeCard({
  label,
  tone,
  active,
  onClick,
}: {
  label: string;
  tone: 'light' | 'dark' | 'auto';
  active: boolean;
  onClick: () => void;
}) {
  // Inline colors so the card doesn't shift with the user's currently-active
  // theme: each thumbnail always shows its own palette.
  const palette =
    tone === 'light'
      ? { bg: 'oklch(0.985 0.005 80)', text: 'oklch(0.30 0.008 60)', line: 'oklch(0.30 0.01 60 / 0.18)' }
      : tone === 'dark'
        ? { bg: 'oklch(0.16 0.008 60)', text: 'oklch(0.85 0.005 80)', line: 'oklch(0.30 0.01 60 / 0.55)' }
        : null; // auto handled below

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'w-[96px] rounded-[12px] p-2 flex flex-col items-center gap-1.5',
        'border transition-colors duration-150',
        active
          ? 'border-accent bg-accent/[0.08]'
          : 'border-line hover:bg-text/[0.04]',
      )}
    >
      <div
        className="w-[72px] h-[50px] rounded-[8px] relative overflow-hidden border border-line"
        style={palette ? { background: palette.bg } : undefined}
      >
        {palette ? (
          <>
            <div
              className="absolute top-[10px] left-[10px] h-[3px] w-[34px] rounded-full"
              style={{ background: palette.text, opacity: 0.45 }}
            />
            <div
              className="absolute top-[19px] left-[10px] h-[3px] w-[22px] rounded-full"
              style={{ background: palette.text, opacity: 0.25 }}
            />
            <div
              className="absolute bottom-[8px] left-[10px] w-[10px] h-[10px] rounded-[3px] bg-accent"
            />
          </>
        ) : (
          // Auto: split light/dark thumbnail.
          <>
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, oklch(0.985 0.005 80) 50%, oklch(0.16 0.008 60) 50%)',
              }}
            />
            <div
              className="absolute top-[10px] left-[8px] h-[3px] w-[18px] rounded-full"
              style={{ background: 'oklch(0.30 0.008 60)', opacity: 0.45 }}
            />
            <div
              className="absolute top-[10px] right-[8px] h-[3px] w-[18px] rounded-full"
              style={{ background: 'oklch(0.85 0.005 80)', opacity: 0.45 }}
            />
            <div
              className="absolute bottom-[8px] left-1/2 -translate-x-1/2 w-[10px] h-[10px] rounded-[3px] bg-accent"
            />
          </>
        )}
      </div>
      <span className="font-ui text-[12px] text-text">{label}</span>
    </button>
  );
}

function AccentSwatch({
  name,
  active,
  onClick,
}: {
  name: Accent;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      aria-pressed={active}
      className={cn(
        'w-9 h-9 rounded-full flex items-center justify-center',
        'transition-transform duration-150',
        'border-2',
        active ? 'border-text scale-110' : 'border-transparent hover:scale-105',
      )}
    >
      <span
        className="w-6 h-6 rounded-full"
        style={{ background: ACCENT_HEX[name] }}
      />
    </button>
  );
}
