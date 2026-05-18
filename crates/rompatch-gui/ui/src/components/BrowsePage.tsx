import { PageHeader } from './PageHeader';
import { SparkleIcon } from '../lib/icons';

// Stub for the "Discover hacks" route. The full grid + community catalog
// integration lands in a later phase; this placeholder just keeps the
// route reachable so the sidebar's third nav item resolves cleanly.

export function BrowsePage() {
  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <PageHeader
        eyebrow="Community"
        title="Discover hacks"
        meta="Browse community-made romhacks, translations, and QoL patches."
      />
      <div className="flex-1 flex flex-col items-center justify-center text-center px-10 pb-20 gap-3">
        <div className="w-14 h-14 rounded-[14px] flex items-center justify-center bg-accent/[0.12] text-accent">
          <SparkleIcon size={26} />
        </div>
        <div className="font-display italic text-[22px] text-text tracking-[-0.4px]">
          Coming soon
        </div>
        <div className="font-ui text-[13.5px] text-text-dim max-w-[360px] leading-relaxed">
          The discovery feed wires up after the Library and Patcher redesigns
          land — community catalog, ratings, and one-click install land next.
        </div>
      </div>
    </div>
  );
}
