import { cn } from '../lib/cn';

// Procedural cover-art tile. No bitmap assets and deliberately abstract so
// nothing here implies real game artwork. Each ROM stores `{ hue, accent,
// glyph }` and we paint:
//   - a radial gradient at the given hue (darker at edges)
//   - a 135° accent sheen at low opacity
//   - a small dot in the top-right corner
//   - a single italic Instrument Serif letter at the bottom-left
//   - a 3px accent stripe along the bottom edge

interface CoverArtProps {
  hue: number;
  accent: string;
  glyph: string;
  size?: number;
  /** Border radius in pixels. */
  radius?: number;
  className?: string;
}

export function CoverArt({
  hue,
  accent,
  glyph,
  size,
  radius = 14,
  className,
}: CoverArtProps) {
  const sized = size !== undefined;
  const fontSize = sized ? Math.round(size * 0.42) : '42%';
  const dotSize = sized ? Math.round(size * 0.06) : '6%';
  const dotOffset = sized ? Math.round(size * 0.08) : '8%';
  const glyphPad = sized ? Math.round(size * 0.12) : '12%';

  return (
    <div
      className={cn('relative overflow-hidden shadow-cover', className)}
      style={{
        width: sized ? size : '100%',
        height: sized ? size : '100%',
        borderRadius: radius,
        background: `radial-gradient(120% 80% at 20% 10%, oklch(0.34 0.07 ${hue}) 0%, oklch(0.18 0.04 ${hue}) 60%, oklch(0.10 0.02 ${hue}) 100%)`,
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, transparent 40%, ${accent} 130%)`,
          opacity: 0.22,
        }}
      />
      <div
        aria-hidden
        className="absolute rounded-full"
        style={{
          top: dotOffset,
          right: dotOffset,
          width: dotSize,
          height: dotSize,
          background: accent,
          opacity: 0.9,
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 flex items-end justify-start font-display italic leading-none"
        style={{
          padding: glyphPad,
          fontSize,
          color: 'rgba(255,255,255,0.95)',
          letterSpacing: '-0.02em',
        }}
      >
        {glyph}
      </div>
      <div
        aria-hidden
        className="absolute bottom-0 left-0 right-0"
        style={{ height: 3, background: accent, opacity: 0.7 }}
      />
    </div>
  );
}
