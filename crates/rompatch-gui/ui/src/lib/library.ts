// Library data layer for the redesigned Library view.
//
// Adapts the Rust IPC (`library_list_roms`, `library_list`) into the
// view-model the new Library view consumes (a `Rom` per ROM with its
// applied patches grouped underneath). Fields the IPC doesn't carry
// today (`system`, `region`, `art`) are derived client-side from the
// ROM filename + hash so the UI has something to render without
// requiring a Rust schema change. Replace with native fields once
// `LibraryRomEntry` grows them.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { libraryList, libraryListRoms, libraryRoot } from './tauri';
import { FORMAT_DISPLAY } from './types';
import type {
  FormatKind,
  HeaderKind,
  LibraryEntry,
  LibraryRomEntry,
} from './types';

export type SystemCode =
  | 'GBA'
  | 'SNES'
  | 'NDS'
  | 'NES'
  | 'GB'
  | 'GBC'
  | 'MD'
  | 'N64'
  | 'PSX'
  | 'FDS'
  | 'LYNX'
  | 'ROM';

export interface CoverArtSpec {
  hue: number;
  accent: string;
  glyph: string;
}

export interface Patch {
  id: string;
  name: string;
  format: FormatKind;
  formatLabel: string;
  added: string;
  applied: boolean;
  outputName: string;
  outputSize: string;
  outputHash: string;
}

export interface Rom {
  id: string;
  title: string;
  filename: string;
  system: SystemCode;
  size: string;
  hash: string;
  added: string;
  art: CoverArtSpec;
  patches: Patch[];
}

// ── Derivation helpers ───────────────────────────────────────

const HEADER_SYSTEM: Record<HeaderKind, SystemCode> = {
  SmcSnes: 'SNES',
  INes: 'NES',
  Fds: 'FDS',
  Lynx: 'LYNX',
};

const EXTENSION_SYSTEM: Record<string, SystemCode> = {
  gba: 'GBA',
  sfc: 'SNES',
  smc: 'SNES',
  nds: 'NDS',
  nes: 'NES',
  fds: 'FDS',
  gb: 'GB',
  gbc: 'GBC',
  md: 'MD',
  gen: 'MD',
  smd: 'MD',
  z64: 'N64',
  n64: 'N64',
  v64: 'N64',
  lnx: 'LYNX',
};

function deriveSystem(filename: string, header: HeaderKind | null): SystemCode {
  if (header) return HEADER_SYSTEM[header];
  const ext = filename.toLowerCase().split('.').pop() ?? '';
  return EXTENSION_SYSTEM[ext] ?? 'ROM';
}

function stripExtension(filename: string): string {
  const i = filename.lastIndexOf('.');
  return i > 0 ? filename.slice(0, i) : filename;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${bytes} B`;
}

function deriveHue(hash: string): number {
  // First 6 hex chars → 0-360 hue. Deterministic per ROM hash.
  const slice = hash.slice(0, 6) || '0';
  const n = parseInt(slice, 16);
  return Number.isFinite(n) ? n % 360 : 0;
}

function deriveGlyph(title: string): string {
  // First alphanumeric character, uppercased. Falls back to '?'.
  for (const ch of title) {
    if (/[a-z0-9]/i.test(ch)) return ch.toUpperCase();
  }
  return '?';
}

function adaptPatch(entry: LibraryEntry): Patch {
  return {
    id: entry.id,
    name: stripExtension(entry.patch_name),
    format: entry.patch_format,
    formatLabel: FORMAT_DISPLAY[entry.patch_format],
    added: entry.applied_at,
    // Every LibraryEntry in the store represents a successfully applied
    // patch — the backend doesn't track "available but not yet applied"
    // patches today, so we mark all of them applied for UI purposes.
    applied: true,
    outputName: entry.output_name,
    outputSize: formatBytes(entry.output_size),
    outputHash: entry.output_hash,
  };
}

function adaptRom(
  rom: LibraryRomEntry,
  entries: LibraryEntry[],
): Rom {
  const title = stripExtension(rom.rom_name);
  const hue = deriveHue(rom.rom_hash);
  return {
    id: rom.id,
    title,
    filename: rom.rom_name,
    system: deriveSystem(rom.rom_name, rom.header),
    size: formatBytes(rom.rom_size),
    hash: rom.rom_hash,
    added: rom.added_at,
    art: {
      hue,
      accent: `oklch(0.62 0.16 ${hue})`,
      glyph: deriveGlyph(title),
    },
    patches: entries.map(adaptPatch),
  };
}

function mergeIntoRoms(
  roms: LibraryRomEntry[],
  entries: LibraryEntry[],
): Rom[] {
  const entriesByHash = new Map<string, LibraryEntry[]>();
  for (const entry of entries) {
    const arr = entriesByHash.get(entry.source_rom_hash) ?? [];
    arr.push(entry);
    entriesByHash.set(entry.source_rom_hash, arr);
  }
  // Seed the ROM list explicitly so bare ROMs (no patches) still render.
  const seeded = new Map<string, Rom>();
  for (const rom of roms) {
    seeded.set(
      rom.rom_hash,
      adaptRom(rom, entriesByHash.get(rom.rom_hash) ?? []),
    );
  }
  // Layer in any entries that don't have a matching ROM record yet
  // (shouldn't happen in practice, but the legacy code defended against it).
  for (const [hash, items] of entriesByHash) {
    if (seeded.has(hash)) continue;
    const first = items[0];
    if (!first) continue;
    seeded.set(hash, {
      id: hash,
      title: stripExtension(first.source_rom_name),
      filename: first.source_rom_name,
      system: deriveSystem(first.source_rom_name, first.header),
      size: formatBytes(first.source_rom_size),
      hash,
      added: first.applied_at,
      art: {
        hue: deriveHue(hash),
        accent: `oklch(0.62 0.16 ${deriveHue(hash)})`,
        glyph: deriveGlyph(first.source_rom_name),
      },
      patches: items.map(adaptPatch),
    });
  }
  // Sort: most-recently-touched first, then alphabetical for bare ROMs.
  const all = Array.from(seeded.values());
  all.sort((a, b) => {
    const aLatest = a.patches[0]?.added ?? '';
    const bLatest = b.patches[0]?.added ?? '';
    if (aLatest && bLatest) return bLatest.localeCompare(aLatest);
    if (aLatest) return -1;
    if (bLatest) return 1;
    return a.title.localeCompare(b.title);
  });
  return all;
}

// ── React state ──────────────────────────────────────────────

export type LibraryState =
  | { status: 'loading'; roms: null; root: null; error: null }
  | { status: 'ready'; roms: Rom[]; root: string; error: null }
  | { status: 'error'; roms: null; root: null; error: string };

interface LibraryContextValue {
  state: LibraryState;
  refresh: () => Promise<void>;
}

const LibraryCtx = createContext<LibraryContextValue | null>(null);

export function useLibraryProviderValue(): LibraryContextValue {
  const [state, setState] = useState<LibraryState>({
    status: 'loading',
    roms: null,
    root: null,
    error: null,
  });

  const refresh = useCallback(async () => {
    try {
      const [root, roms, entries] = await Promise.all([
        libraryRoot(),
        libraryListRoms(),
        libraryList(),
      ]);
      setState({
        status: 'ready',
        roms: mergeIntoRoms(roms, entries),
        root,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Failed to read library';
      setState({ status: 'error', roms: null, root: null, error: message });
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, refresh };
}

export { LibraryCtx };

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryCtx);
  if (!ctx) {
    throw new Error('useLibrary must be used inside <LibraryProvider>');
  }
  return ctx;
}
