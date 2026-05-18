// Patching prefs persisted to localStorage. Only includes toggles that
// have backing behavior in `ApplyOptions` — anything decorative is
// deliberately omitted until the backend grows real support.

import { useEffect, useState } from 'react';

export interface PatchingPrefs {
  stripHeader: boolean;
  fixChecksum: boolean;
}

const KEYS = {
  stripHeader: 'rom.prefs.strip_header',
  fixChecksum: 'rom.prefs.fix_checksum',
} as const;

const DEFAULTS: PatchingPrefs = {
  stripHeader: false,
  fixChecksum: false,
};

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    /* localStorage may be disabled */
  }
  return fallback;
}

export function readPatchingPrefs(): PatchingPrefs {
  return {
    stripHeader: readBool(KEYS.stripHeader, DEFAULTS.stripHeader),
    fixChecksum: readBool(KEYS.fixChecksum, DEFAULTS.fixChecksum),
  };
}

export function usePatchingPrefs() {
  const [prefs, setPrefs] = useState<PatchingPrefs>(readPatchingPrefs);

  const update = (next: Partial<PatchingPrefs>) => {
    setPrefs((prev) => {
      const merged = { ...prev, ...next };
      try {
        localStorage.setItem(KEYS.stripHeader, String(merged.stripHeader));
        localStorage.setItem(KEYS.fixChecksum, String(merged.fixChecksum));
      } catch {
        /* localStorage may be disabled */
      }
      // Notify other listeners in the same window.
      window.dispatchEvent(new Event('rom-prefs-changed'));
      return merged;
    });
  };

  // Pick up changes from other components in the same window.
  useEffect(() => {
    function onChange() {
      setPrefs(readPatchingPrefs());
    }
    window.addEventListener('rom-prefs-changed', onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener('rom-prefs-changed', onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);

  return { prefs, update };
}
