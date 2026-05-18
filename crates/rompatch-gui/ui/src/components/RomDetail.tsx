import { useEffect, useMemo, useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { CoverArt } from './CoverArt';
import { useToast } from './Toast';
import { cn } from '../lib/cn';
import { formatIpcError } from '../lib/errors';
import {
  ChevronRightIcon,
  DownloadIcon,
  EyeIcon,
  TrashIcon,
  XIcon,
} from '../lib/icons';
import type { Patch, Rom } from '../lib/library';
import {
  libraryDeleteEntry,
  libraryDeleteRom,
  libraryExport,
  libraryReveal,
  libraryRevealRom,
  libraryVerify,
  pickSavePath,
} from '../lib/tauri';

interface RomDetailProps {
  rom: Rom;
  patch: Patch | null;
  onClose: () => void;
  onNavigate: (romId: string, patchId: string | null) => void;
  onRefresh: () => Promise<void> | void;
}

export function RomDetail({
  rom,
  patch,
  onClose,
  onNavigate,
  onRefresh,
}: RomDetailProps) {
  const { toast } = useToast();
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const eyebrow = patch ? 'Patched ROM' : 'Base ROM';
  const heroTitle = patch ? patch.name : rom.title;
  const heroFilename = patch ? patch.outputName : rom.filename;

  async function handleRevealBase() {
    try {
      await libraryRevealRom(rom.hash);
    } catch (err) {
      toast({
        title: 'Reveal failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    }
  }

  async function handleRevealPatch(entryId: string) {
    try {
      await libraryReveal(entryId, 'output');
    } catch (err) {
      toast({
        title: 'Reveal failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    }
  }

  async function handleDownload() {
    if (!patch) return;
    setDownloading(true);
    try {
      const status = await libraryVerify(patch.id);
      if (status !== 'match') {
        toast({
          title: 'Download blocked',
          description:
            status === 'missing'
              ? 'The patched file is missing from the library on disk.'
              : 'The patched file no longer matches its recorded hash.',
          variant: 'error',
        });
        return;
      }
      const dest = await pickSavePath(patch.outputName, 'Save patched ROM');
      if (!dest) return;
      await libraryExport(patch.id, dest);
      toast({
        title: 'Exported',
        description: dest,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Download failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    } finally {
      setDownloading(false);
    }
  }

  function requestRemoveBase() {
    const count = rom.patches.length;
    const body =
      count > 0
        ? `Your ${count} patched version${count === 1 ? '' : 's'} will stay in the library — only this base ROM file will be deleted. This can't be undone.`
        : `The ROM file will be deleted from disk. This can't be undone.`;
    setConfirm({
      title: `Remove “${rom.title}”?`,
      body,
      confirmLabel: 'Delete',
      onConfirm: handleRemoveBase,
    });
  }

  function requestRemovePatch() {
    if (!patch) return;
    setConfirm({
      title: `Delete patched ROM “${patch.name}”?`,
      body: `The patched ROM file will be deleted from disk. The base ROM and other patched versions are unaffected. This can't be undone.`,
      confirmLabel: 'Delete',
      onConfirm: handleRemovePatch,
    });
  }

  async function handleRemoveBase() {
    setBusy(true);
    try {
      await libraryDeleteRom(rom.hash);
      toast({
        title: 'ROM removed',
        description: rom.title,
        variant: 'success',
      });
      await onRefresh();
      setConfirm(null);
      onClose();
    } catch (err) {
      toast({
        title: 'Remove failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemovePatch() {
    if (!patch) return;
    setBusy(true);
    try {
      await libraryDeleteEntry(patch.id);
      toast({
        title: 'Patch deleted',
        description: patch.name,
        variant: 'success',
      });
      await onRefresh();
      setConfirm(null);
      // Navigate back to the base view.
      onNavigate(rom.id, null);
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className={cn(
        'absolute inset-0 z-20 flex justify-end',
        'bg-black/40 backdrop-blur-[2px] animate-fade-in',
      )}
      role="dialog"
      aria-modal="true"
      aria-label={heroTitle}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-[520px] h-full bg-bg border-l border-line overflow-auto',
          'animate-slide-in-right',
          'shadow-[-20px_0_60px_-20px_rgba(0,0,0,0.5)]',
        )}
      >
        {/* Sticky header */}
        <div
          className={cn(
            'sticky top-0 z-[2] flex items-center gap-3',
            'px-[22px] py-5 border-b border-line',
            'bg-bg/85 backdrop-blur-[12px]',
          )}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={cn(
              'w-7 h-7 rounded-lg flex items-center justify-center',
              'text-text-dim bg-text/[0.04] hover:bg-text/[0.08]',
              'transition-colors duration-150',
            )}
          >
            <XIcon size={16} />
          </button>
          <div className="flex-1 font-mono text-[10.5px] uppercase tracking-[1.5px] text-text-faint font-semibold">
            {eyebrow}
          </div>
          <button
            type="button"
            onClick={
              patch ? () => handleRevealPatch(patch.id) : handleRevealBase
            }
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg',
              'font-ui text-[12px] text-text-dim hover:text-text hover:bg-text/[0.04]',
              'transition-colors duration-150',
            )}
          >
            <EyeIcon size={13} />
            Reveal in Finder
          </button>
        </div>

        {/* Hero */}
        <div className="px-[30px] pt-[28px] pb-[18px] flex gap-5 items-start">
          <div className="w-[140px] h-[140px] shrink-0">
            <CoverArt
              hue={rom.art.hue}
              accent={rom.art.accent}
              glyph={patch ? patch.name[0]?.toUpperCase() ?? rom.art.glyph : rom.art.glyph}
              radius={16}
            />
          </div>
          <div className="flex-1 min-w-0 pt-1">
            <h2
              className={cn(
                'font-display italic text-[28px] font-normal leading-[1.1]',
                'text-text tracking-[-0.7px] m-0 break-words',
              )}
            >
              {heroTitle}
            </h2>
            {patch && (
              <BasedOnPill rom={rom} onNavigate={() => onNavigate(rom.id, null)} />
            )}
            <div
              className={cn(
                'mt-2.5 font-mono text-[11px] text-text-faint',
                'break-all leading-[1.5]',
              )}
            >
              {heroFilename}
            </div>
          </div>
        </div>

        {/* Meta grid */}
        <div className="px-[30px] pb-[22px] grid grid-cols-3 gap-3.5">
          <MetaCell label="Size" value={patch ? patch.outputSize : rom.size} />
          <MetaCell
            label={patch ? 'Applied' : 'Added'}
            value={formatDate(patch ? patch.added : rom.added)}
          />
          {patch ? (
            <MetaCell label="Format" value={patch.formatLabel} />
          ) : (
            <MetaCell
              label="Patched versions"
              value={`${rom.patches.length}`}
            />
          )}
          <MetaCell
            label={patch ? 'Output SHA-256' : 'SHA-256'}
            value={`${(patch ? patch.outputHash : rom.hash).slice(0, 24)}…`}
            mono
            full
          />
        </div>

        {/* Actions */}
        <div className="px-[30px] pb-6 flex gap-2.5 flex-wrap items-center">
          {patch ? (
            <Button
              variant="primary"
              size="md"
              leftIcon={<DownloadIcon size={15} />}
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? 'Verifying…' : 'Download ROM'}
            </Button>
          ) : null}
          <div className="flex-1" />
          <Button
            variant="ghost"
            size="md"
            leftIcon={<TrashIcon size={14} />}
            onClick={patch ? requestRemovePatch : requestRemoveBase}
          >
            Remove
          </Button>
        </div>

        {/* Base-only: derived patched versions */}
        {!patch && (
          <DerivedSection
            rom={rom}
            onOpenPatch={(p) => onNavigate(rom.id, p.id)}
          />
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.title ?? ''}
        body={confirm?.body ?? ''}
        confirmLabel={confirm?.confirmLabel ?? 'Delete'}
        busy={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm?.onConfirm()}
      />
    </div>
  );
}

interface ConfirmState {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
}

function MetaCell({
  label,
  value,
  mono,
  full,
}: {
  label: string;
  value: string;
  mono?: boolean;
  full?: boolean;
}) {
  return (
    <div
      className={cn(
        'px-3.5 py-3 rounded-xl bg-panel border border-line',
        full && 'col-span-3',
      )}
    >
      <div className="font-mono text-[9.5px] uppercase tracking-[1.5px] text-text-faint font-semibold mb-1.5">
        {label}
      </div>
      <div
        className={cn(
          'text-text overflow-hidden text-ellipsis whitespace-nowrap',
          mono ? 'font-mono text-[11.5px] tracking-[0.3px]' : 'font-ui text-[13.5px] tracking-[-0.1px]',
        )}
      >
        {value}
      </div>
    </div>
  );
}

function BasedOnPill({
  rom,
  onNavigate,
}: {
  rom: Rom;
  onNavigate: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onNavigate}
      className={cn(
        'mt-2 inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full',
        'bg-text/[0.05] border border-line',
        'font-ui text-[11.5px] text-text-dim',
        'hover:bg-text/[0.08] transition-colors duration-150',
      )}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center w-[18px] h-[18px] rounded-[4px]',
          'font-display italic text-[11px] text-white/95',
        )}
        style={{ background: `oklch(0.34 0.07 ${rom.art.hue})` }}
      >
        {rom.art.glyph}
      </span>
      <span>
        based on{' '}
        <span className="text-text font-medium">{rom.title}</span>
      </span>
      <ChevronRightIcon size={12} />
    </button>
  );
}

function DerivedSection({
  rom,
  onOpenPatch,
}: {
  rom: Rom;
  onOpenPatch: (patch: Patch) => void;
}) {
  const patches = useMemo(
    () => [...rom.patches].sort((a, b) => b.added.localeCompare(a.added)),
    [rom.patches],
  );

  return (
    <div className="px-[30px] pb-10">
      <div className="pt-4 border-t border-line flex items-baseline gap-2.5 mb-3.5">
        <h3 className="font-display italic text-[19px] tracking-[-0.3px] text-text font-normal m-0">
          Patched versions
        </h3>
        <span className="font-mono text-[11px] text-text-faint">
          {patches.length === 0 ? 'none yet' : `${patches.length} in your library`}
        </span>
      </div>

      {patches.length === 0 ? (
        <div
          className={cn(
            'px-[22px] py-8 text-center',
            'rounded-2xl border border-dashed border-line',
          )}
        >
          <div className="font-ui text-[13.5px] text-text mb-1">
            No patched versions yet
          </div>
          <div className="font-ui text-[12.5px] text-text-dim leading-[1.5] max-w-[320px] mx-auto">
            Combine this ROM with a community patch file (IPS, BPS, UPS) in the
            Patcher to bake a new playable version.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {patches.map((p) => (
            <DerivedRow key={p.id} rom={rom} patch={p} onOpen={() => onOpenPatch(p)} />
          ))}
        </div>
      )}
    </div>
  );
}

function DerivedRow({
  rom,
  patch,
  onOpen,
}: {
  rom: Rom;
  patch: Patch;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'w-full text-left flex items-center gap-3 px-3.5 py-3',
        'rounded-2xl border border-line bg-panel',
        'hover:bg-panel-hi transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
      )}
    >
      <div className="w-10 h-10 shrink-0">
        <CoverArt
          hue={rom.art.hue}
          accent={rom.art.accent}
          glyph={patch.name[0]?.toUpperCase() ?? rom.art.glyph}
          radius={9}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-ui text-[13.5px] font-semibold text-text tracking-[-0.1px] truncate">
          {patch.name}
        </div>
        <div className="mt-0.5 font-ui text-[11.5px] text-text-dim truncate">
          {formatDate(patch.added)} · {patch.outputSize}
        </div>
      </div>
      <Badge tone="accent">{patch.formatLabel}</Badge>
      <ChevronRightIcon size={15} className="text-text-faint" />
    </button>
  );
}

function formatDate(iso: string): string {
  return iso.slice(0, 10);
}
