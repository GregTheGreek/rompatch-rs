import { useMemo, useState } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { CoverArt } from './CoverArt';
import { PageHeader } from './PageHeader';
import { SearchField } from './SearchField';
import { SegmentedControl } from './SegmentedControl';
import type { SegmentedOption } from './SegmentedControl';
import { useToast } from './Toast';
import { cn } from '../lib/cn';
import { formatIpcError } from '../lib/errors';
import {
  ListIcon,
  PlusIcon,
  ShelfIcon,
} from '../lib/icons';
import { useLibrary } from '../lib/library';
import type { Patch, Rom } from '../lib/library';
import { libraryImportRom, pickFile } from '../lib/tauri';

type Filter = 'all' | 'base' | 'patched';
type Layout = 'grid' | 'list';

const FILTER_OPTIONS: SegmentedOption<Filter>[] = [
  { id: 'all', label: 'All' },
  { id: 'base', label: 'Base' },
  { id: 'patched', label: 'Patched' },
];

interface PatchItem {
  rom: Rom;
  patch: Patch;
}

interface LibraryPageProps {
  onOpen: (romId: string, patchId: string | null) => void;
}

export function LibraryPage({ onOpen }: LibraryPageProps) {
  const { state, refresh } = useLibrary();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [layout, setLayout] = useState<Layout>('grid');
  const [importing, setImporting] = useState(false);

  const roms: Rom[] = state.status === 'ready' ? state.roms : [];

  // Search predicate shared across base + patched sections so a query that
  // matches a patch's name still surfaces it even when the base title doesn't.
  const baseRoms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roms;
    return roms.filter(
      (rom) =>
        rom.title.toLowerCase().includes(q) ||
        rom.filename.toLowerCase().includes(q) ||
        rom.hash.toLowerCase().includes(q),
    );
  }, [query, roms]);

  const patchedItems = useMemo<PatchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const items: PatchItem[] = [];
    for (const rom of roms) {
      for (const patch of rom.patches) {
        if (
          q &&
          !patch.name.toLowerCase().includes(q) &&
          !patch.outputName.toLowerCase().includes(q) &&
          !patch.outputHash.toLowerCase().includes(q) &&
          !rom.title.toLowerCase().includes(q)
        ) {
          continue;
        }
        items.push({ rom, patch });
      }
    }
    // Most-recently-applied first.
    items.sort((a, b) => b.patch.added.localeCompare(a.patch.added));
    return items;
  }, [query, roms]);

  const showBase = filter === 'all' || filter === 'base';
  const showPatched = filter === 'all' || filter === 'patched';
  const hasResults =
    (showBase && baseRoms.length > 0) ||
    (showPatched && patchedItems.length > 0);

  const totalRoms = roms.length;
  const totalPatches = roms.reduce((n, r) => n + r.patches.length, 0);

  async function handleImportRom() {
    setImporting(true);
    try {
      const picked = await pickFile('Select ROM to import');
      if (!picked) return;
      const entry = await libraryImportRom(picked);
      toast({
        title: 'ROM imported',
        description: entry.rom_name,
        variant: 'success',
      });
      await refresh();
    } catch (err) {
      toast({
        title: 'Import failed',
        description: formatIpcError(err),
        variant: 'error',
      });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <PageHeader
        eyebrow="Your collection"
        title="Library"
        meta={
          state.status === 'ready' ? (
            <>
              {totalRoms} base · {totalPatches} patched
            </>
          ) : state.status === 'error' ? (
            <span className="text-danger">{state.error}</span>
          ) : (
            'Loading…'
          )
        }
        actions={
          <Button
            variant="primary"
            leftIcon={<PlusIcon size={15} />}
            onClick={handleImportRom}
            disabled={importing}
          >
            {importing ? 'Importing…' : 'Add ROM'}
          </Button>
        }
      />

      <div className="flex items-center gap-3 px-11 pb-[22px]">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search by title, filename, or hash…"
        />
        <SegmentedControl
          value={filter}
          onChange={setFilter}
          options={FILTER_OPTIONS}
        />
        <div className="flex-1" />
        <LayoutToggle layout={layout} onChange={setLayout} />
      </div>

      <div className="flex-1 overflow-y-auto px-11 pb-11">
        {state.status === 'loading' ? (
          <LoadingShelf />
        ) : totalRoms === 0 ? (
          <EmptyShelf onImport={handleImportRom} importing={importing} />
        ) : !hasResults ? (
          <NoMatches />
        ) : (
          <div className="flex flex-col gap-9">
            {showBase && (
              <Section
                title="Base ROMs"
                count={baseRoms.length}
                hint="Untouched originals — the source for any patch."
                empty={
                  filter === 'base' ? 'No base ROMs match your search.' : null
                }
              >
                {baseRoms.length > 0 &&
                  (layout === 'grid' ? (
                    <BaseGrid
                      roms={baseRoms}
                      onOpen={(id) => onOpen(id, null)}
                    />
                  ) : (
                    <BaseList
                      roms={baseRoms}
                      onOpen={(id) => onOpen(id, null)}
                    />
                  ))}
              </Section>
            )}

            {showPatched && (
              <Section
                title="Patched ROMs"
                count={patchedItems.length}
                hint="Baked playable versions — base ROM + community patch."
                empty={
                  patchedItems.length === 0
                    ? filter === 'patched'
                      ? 'No patched ROMs yet — head to the Patcher.'
                      : 'No patched ROMs yet.'
                    : null
                }
              >
                {patchedItems.length > 0 &&
                  (layout === 'grid' ? (
                    <PatchedGrid
                      items={patchedItems}
                      onOpen={(romId, patchId) => onOpen(romId, patchId)}
                    />
                  ) : (
                    <PatchedList
                      items={patchedItems}
                      onOpen={(romId, patchId) => onOpen(romId, patchId)}
                    />
                  ))}
              </Section>
            )}
          </div>
        )}

        {totalRoms > 0 && hasResults && (
          <DropHint onImport={handleImportRom} importing={importing} />
        )}
      </div>
    </div>
  );
}

// ── Section header ───────────────────────────────────────────

function Section({
  title,
  count,
  hint,
  empty,
  children,
}: {
  title: string;
  count: number;
  hint: string;
  empty: string | null;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-baseline gap-2.5 mb-3.5">
        <h2 className="font-display italic text-[24px] tracking-[-0.4px] text-text font-normal m-0">
          {title}
        </h2>
        <span className="font-mono text-[11px] text-text-faint">
          {count}
        </span>
        <span className="font-mono text-[11px] text-text-faint">·</span>
        <span className="font-ui text-[12px] text-text-dim">{hint}</span>
      </div>
      {count === 0 && empty ? (
        <div
          className={cn(
            'px-[22px] py-7 text-center',
            'rounded-2xl border border-dashed border-line',
            'font-ui text-[12.5px] text-text-dim',
          )}
        >
          {empty}
        </div>
      ) : (
        children
      )}
    </section>
  );
}

// ── Base ROM grid + list ─────────────────────────────────────

function BaseGrid({
  roms,
  onOpen,
}: {
  roms: Rom[];
  onOpen: (id: string) => void;
}) {
  return (
    <div
      className="grid gap-[14px]"
      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(124px, 1fr))' }}
    >
      {roms.map((rom) => (
        <BaseRomCard key={rom.id} rom={rom} onOpen={() => onOpen(rom.id)} />
      ))}
    </div>
  );
}

function BaseRomCard({ rom, onOpen }: { rom: Rom; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'text-left flex flex-col gap-2 p-2 rounded-[10px]',
        'bg-panel border border-line',
        'transition-[transform,background-color,border-color] duration-200',
        'hover:bg-panel-hi hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
      )}
    >
      <div className="relative w-full" style={{ paddingTop: '100%' }}>
        <div className="absolute inset-0">
          <CoverArt
            hue={rom.art.hue}
            accent={rom.art.accent}
            glyph={rom.art.glyph}
            radius={7}
          />
        </div>
        <div
          className={cn(
            'absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded',
            'font-mono text-[9px] uppercase tracking-[1.2px] text-white font-medium',
          )}
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
        >
          {rom.system}
        </div>
        <div
          className={cn(
            'absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded',
            'font-mono text-[9px] uppercase tracking-[1.2px] text-white/95 font-medium',
          )}
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
        >
          Base
        </div>
      </div>
      <div className="min-w-0 px-0.5 pb-0.5">
        <div className="font-ui text-[11.5px] font-medium text-text leading-tight line-clamp-2 break-words tracking-[-0.1px]">
          {rom.title}
        </div>
        <div className="mt-0.5 font-mono text-[9px] uppercase text-text-faint tracking-[1px]">
          {rom.system} · {rom.size}
        </div>
      </div>
    </button>
  );
}

function BaseList({
  roms,
  onOpen,
}: {
  roms: Rom[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-line bg-panel overflow-hidden">
      <ListHeader />
      {roms.map((rom, i) => (
        <BaseRomRow
          key={rom.id}
          rom={rom}
          last={i === roms.length - 1}
          onOpen={() => onOpen(rom.id)}
        />
      ))}
    </div>
  );
}

function BaseRomRow({
  rom,
  last,
  onOpen,
}: {
  rom: Rom;
  last: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'w-full text-left grid gap-4 px-[18px] py-3.5 items-center',
        'transition-colors duration-150',
        'hover:bg-text/[0.03]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
        !last && 'border-b border-line',
      )}
      style={{ gridTemplateColumns: '56px 1fr 90px 110px 130px' }}
    >
      <div className="w-11 h-11">
        <CoverArt
          hue={rom.art.hue}
          accent={rom.art.accent}
          glyph={rom.art.glyph}
          radius={8}
        />
      </div>
      <div className="min-w-0">
        <div className="font-ui text-[13.5px] font-medium text-text truncate tracking-[-0.1px]">
          {rom.title}
        </div>
        <div className="mt-0.5 font-mono text-[10.5px] text-text-faint truncate">
          {rom.filename}
        </div>
      </div>
      <div className="font-mono text-[11px] text-text-dim">{rom.system}</div>
      <div className="font-mono text-[11px] text-text-dim">{rom.size}</div>
      <div className="flex justify-end">
        <Badge tone="outline">Base</Badge>
      </div>
    </button>
  );
}

// ── Patched ROM grid + list ──────────────────────────────────

function PatchedGrid({
  items,
  onOpen,
}: {
  items: PatchItem[];
  onOpen: (romId: string, patchId: string) => void;
}) {
  return (
    <div
      className="grid gap-[14px]"
      style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(124px, 1fr))' }}
    >
      {items.map(({ rom, patch }) => (
        <PatchedCard
          key={patch.id}
          rom={rom}
          patch={patch}
          onOpen={() => onOpen(rom.id, patch.id)}
        />
      ))}
    </div>
  );
}

function PatchedCard({
  rom,
  patch,
  onOpen,
}: {
  rom: Rom;
  patch: Patch;
  onOpen: () => void;
}) {
  const glyph = patch.name[0]?.toUpperCase() ?? rom.art.glyph;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'text-left flex flex-col gap-2 p-2 rounded-[10px]',
        'bg-panel border border-line',
        'transition-[transform,background-color,border-color] duration-200',
        'hover:bg-panel-hi hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
      )}
    >
      <div className="relative w-full" style={{ paddingTop: '100%' }}>
        <div className="absolute inset-0">
          <CoverArt
            hue={rom.art.hue}
            accent={rom.art.accent}
            glyph={glyph}
            radius={7}
          />
        </div>
        <div
          className={cn(
            'absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded',
            'font-mono text-[9px] uppercase tracking-[1.2px] text-white font-medium',
          )}
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)' }}
        >
          {rom.system}
        </div>
        <div
          className={cn(
            'absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded',
            'font-mono text-[9px] uppercase tracking-[1.2px] font-medium',
            'bg-accent text-accent-ink',
          )}
        >
          {patch.formatLabel}
        </div>
      </div>
      <div className="min-w-0 px-0.5 pb-0.5">
        <div className="font-ui text-[11.5px] font-medium text-text leading-tight line-clamp-2 break-words tracking-[-0.1px]">
          {patch.name}
        </div>
        <div className="mt-0.5 font-mono text-[9px] uppercase text-text-faint tracking-[1px]">
          {rom.system} · {patch.outputSize}
        </div>
      </div>
    </button>
  );
}

function PatchedList({
  items,
  onOpen,
}: {
  items: PatchItem[];
  onOpen: (romId: string, patchId: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-line bg-panel overflow-hidden">
      <ListHeader patched />
      {items.map(({ rom, patch }, i) => (
        <PatchedRow
          key={patch.id}
          rom={rom}
          patch={patch}
          last={i === items.length - 1}
          onOpen={() => onOpen(rom.id, patch.id)}
        />
      ))}
    </div>
  );
}

function PatchedRow({
  rom,
  patch,
  last,
  onOpen,
}: {
  rom: Rom;
  patch: Patch;
  last: boolean;
  onOpen: () => void;
}) {
  const glyph = patch.name[0]?.toUpperCase() ?? rom.art.glyph;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'w-full text-left grid gap-4 px-[18px] py-3.5 items-center',
        'transition-colors duration-150',
        'hover:bg-text/[0.03]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
        !last && 'border-b border-line',
      )}
      style={{ gridTemplateColumns: '56px 1fr 90px 110px 130px' }}
    >
      <div className="w-11 h-11">
        <CoverArt
          hue={rom.art.hue}
          accent={rom.art.accent}
          glyph={glyph}
          radius={8}
        />
      </div>
      <div className="min-w-0">
        <div className="font-ui text-[13.5px] font-medium text-text truncate tracking-[-0.1px]">
          {patch.name}
        </div>
        <div className="mt-0.5 font-mono text-[10.5px] text-text-faint truncate">
          based on {rom.title}
        </div>
      </div>
      <div className="font-mono text-[11px] text-text-dim">{rom.system}</div>
      <div className="font-mono text-[11px] text-text-dim">{patch.outputSize}</div>
      <div className="flex justify-end">
        <Badge tone="accent">{patch.formatLabel}</Badge>
      </div>
    </button>
  );
}

function ListHeader({ patched }: { patched?: boolean }) {
  return (
    <div
      className={cn(
        'grid gap-4 px-[18px] py-3 border-b border-line',
        'font-mono text-[10px] uppercase tracking-[1.5px] text-text-faint font-semibold',
      )}
      style={{ gridTemplateColumns: '56px 1fr 90px 110px 130px' }}
    >
      <span />
      <span>{patched ? 'Patch' : 'Title'}</span>
      <span>System</span>
      <span>Size</span>
      <span className="text-right">{patched ? 'Format' : 'Kind'}</span>
    </div>
  );
}

// ── Toolbar layout toggle ────────────────────────────────────

function LayoutToggle({
  layout,
  onChange,
}: {
  layout: Layout;
  onChange: (next: Layout) => void;
}) {
  return (
    <div className="inline-flex p-0.5 rounded-[10px] bg-panel border border-line">
      {(
        [
          { id: 'grid', icon: <ShelfIcon size={15} />, label: 'Grid layout' },
          { id: 'list', icon: <ListIcon size={15} />, label: 'List layout' },
        ] as const
      ).map((opt) => {
        const active = layout === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-label={opt.label}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'w-[30px] h-[30px] flex items-center justify-center rounded-[7px]',
              'transition-colors duration-150',
              active
                ? 'bg-panel-hi text-text'
                : 'text-text-faint hover:text-text',
            )}
          >
            {opt.icon}
          </button>
        );
      })}
    </div>
  );
}

// ── Hints & empty states ─────────────────────────────────────

function DropHint({
  onImport,
  importing,
}: {
  onImport: () => void;
  importing: boolean;
}) {
  return (
    <div
      className={cn(
        'mt-8 px-[22px] py-5 rounded-2xl flex items-center gap-3.5',
        'border border-dashed border-line bg-text/[0.015]',
      )}
    >
      <div
        className={cn(
          'w-[38px] h-[38px] rounded-[10px] flex items-center justify-center',
          'bg-accent/[0.12] text-accent shrink-0',
        )}
      >
        <PlusIcon size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-ui text-[14px] font-semibold text-text">
          Drag a ROM file here to add it
        </div>
        <div className="font-ui text-[12.5px] text-text-dim mt-0.5">
          Supports .gba, .sfc, .nds, .nes, .gb, .gbc, .md, .iso, .bin
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        leftIcon={<PlusIcon size={14} />}
        onClick={onImport}
        disabled={importing}
      >
        {importing ? 'Importing…' : 'Browse files'}
      </Button>
    </div>
  );
}

function EmptyShelf({
  onImport,
  importing,
}: {
  onImport: () => void;
  importing: boolean;
}) {
  return (
    <div
      className={cn(
        'mx-auto max-w-[480px] my-12 py-16 px-10 text-center',
        'rounded-[18px] border border-dashed border-line bg-text/[0.015]',
      )}
    >
      <div
        className={cn(
          'w-14 h-14 mx-auto rounded-[14px] flex items-center justify-center',
          'bg-accent/[0.12] text-accent',
        )}
      >
        <ShelfIcon size={26} />
      </div>
      <div className="mt-[18px] font-display italic text-[22px] text-text tracking-[-0.4px]">
        The shelf is empty
      </div>
      <div className="mt-1.5 mx-auto max-w-[380px] font-ui text-[13.5px] text-text-dim leading-relaxed">
        Drop a ROM file anywhere in this window, or browse for one to start
        your library.
      </div>
      <div className="mt-[22px] flex justify-center">
        <Button
          variant="primary"
          leftIcon={<PlusIcon size={15} />}
          onClick={onImport}
          disabled={importing}
        >
          {importing ? 'Importing…' : 'Add ROM'}
        </Button>
      </div>
    </div>
  );
}

function NoMatches() {
  return (
    <div className="py-16 text-center font-ui text-[13.5px] text-text-dim">
      No ROMs match your filters.
    </div>
  );
}

function LoadingShelf() {
  return (
    <div className="py-16 text-center font-ui text-[13.5px] text-text-faint">
      Loading library…
    </div>
  );
}
