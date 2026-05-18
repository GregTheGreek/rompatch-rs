import { useEffect, useMemo, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { ApplyPanel } from './components/ApplyPanel';
import { BrowsePage } from './components/BrowsePage';
import { LibraryPage } from './components/LibraryPage';
import { PreferencesModal } from './components/PreferencesModal';
import { RomDetail } from './components/RomDetail';
import { Sidebar } from './components/Sidebar';
import type { Page } from './components/Sidebar';
import { SidebarToggle } from './components/SidebarToggle';
import { ToastProvider } from './components/Toast';
import { UpdateBanner } from './components/UpdateBanner';
import {
  LibraryCtx,
  useLibraryProviderValue,
} from './lib/library';
import { useAccent, useTheme } from './lib/theme';

// Wire up window dragging for elements marked with data-tauri-drag-region.
// Tauri ships a built-in handler, but it can miss elements that are nested
// or under stacking transforms; doing it explicitly is reliable.
function useWindowDrag() {
  useEffect(() => {
    const appWindow = getCurrentWindow();

    function onMouseDown(e: MouseEvent) {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const dragEl = target.closest('[data-tauri-drag-region]');
      if (!dragEl) return;
      const blocker = target.closest(
        'button, a, input, textarea, select, [role="button"], [role="switch"]',
      );
      if (blocker && dragEl.contains(blocker)) return;
      e.preventDefault();
      if (e.detail === 2) {
        void appWindow.toggleMaximize();
      } else {
        void appWindow.startDragging();
      }
    }

    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);
}

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [page, setPage] = useState<Page>('library');
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [openRomId, setOpenRomId] = useState<string | null>(null);
  const [openPatchId, setOpenPatchId] = useState<string | null>(null);

  // Theme + accent hooks apply `data-theme` / `data-accent` to <html>
  // and stay in sync with system pref while in auto mode. We hold onto
  // the setters here so the Preferences modal can drive them.
  const { theme, setTheme } = useTheme();
  const { accent, setAccent } = useAccent();
  useWindowDrag();

  // Shared library state — Sidebar count + LibraryPage list read from
  // the same fetch + refresh callback.
  const library = useLibraryProviderValue();

  const openRom = useMemo(() => {
    if (!openRomId || library.state.status !== 'ready') return null;
    return library.state.roms.find((r) => r.id === openRomId) ?? null;
  }, [openRomId, library.state]);

  const openPatch = useMemo(() => {
    if (!openRom || !openPatchId) return null;
    return openRom.patches.find((p) => p.id === openPatchId) ?? null;
  }, [openRom, openPatchId]);

  // Close the slide-over when switching primary views.
  useEffect(() => {
    setOpenRomId(null);
    setOpenPatchId(null);
  }, [page]);

  function handleNavigate(romId: string, patchId: string | null) {
    setOpenRomId(romId);
    setOpenPatchId(patchId);
  }

  function handleCloseDetail() {
    setOpenRomId(null);
    setOpenPatchId(null);
  }

  return (
    <ToastProvider>
     <LibraryCtx.Provider value={library}>
      <div className="flex h-full bg-bg text-text font-sans overflow-hidden relative">
        <SidebarToggle
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((v) => !v)}
        />
        <Sidebar
          open={sidebarOpen}
          currentPage={page}
          onPageChange={setPage}
          onOpenPreferences={() => setPrefsOpen(true)}
        />
        <main className="flex-1 flex flex-col overflow-hidden relative">
          <div data-tauri-drag-region className="h-12 shrink-0" />
          <UpdateBanner />
          {page === 'library' && <LibraryPage onOpen={handleNavigate} />}
          {page === 'patcher' && <ApplyPanel />}
          {page === 'browse' && <BrowsePage />}
          {openRom && (
            <RomDetail
              rom={openRom}
              patch={openPatch}
              onClose={handleCloseDetail}
              onNavigate={handleNavigate}
              onRefresh={library.refresh}
            />
          )}
        </main>
      </div>
      <PreferencesModal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        theme={theme}
        setTheme={setTheme}
        accent={accent}
        setAccent={setAccent}
      />
     </LibraryCtx.Provider>
    </ToastProvider>
  );
}
