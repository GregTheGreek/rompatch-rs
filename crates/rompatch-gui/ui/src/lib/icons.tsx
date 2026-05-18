// Hand-rolled inline SVG icons. We pull a handful of glyphs from the
// lucide.dev set (ISC licensed) and inline them so we don't need an
// icon library dep. Each icon takes the standard `size` and `className`
// props and inherits stroke colour from `currentColor`.

interface IconProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

function svg({ size = 16, className, strokeWidth = 2 }: IconProps, children: React.ReactNode) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const SaveIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </>
  ));

export const CheckIcon = (p: IconProps) =>
  svg(p, <polyline points="20 6 9 17 4 12" />);

export const XIcon = (p: IconProps) =>
  svg(p, (
    <>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </>
  ));

export const AlertIcon = (p: IconProps) =>
  svg(p, (
    <>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </>
  ));

export const PlayIcon = (p: IconProps) =>
  svg(p, <polygon points="5 3 19 12 5 21 5 3" />);

export const BoltIcon = (p: IconProps) =>
  svg(p, <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />);

export const HardDriveIcon = (p: IconProps) =>
  svg(p, (
    <>
      <line x1="22" y1="12" x2="2" y2="12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      <line x1="6" y1="16" x2="6.01" y2="16" />
      <line x1="10" y1="16" x2="10.01" y2="16" />
    </>
  ));

export const PlusCircleIcon = (p: IconProps) =>
  svg(p, (
    <>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="16" />
      <line x1="8" y1="12" x2="16" y2="12" />
    </>
  ));

export const ChevronDownIcon = (p: IconProps) =>
  svg(p, <polyline points="6 9 12 15 18 9" />);

export const DownloadIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </>
  ));

export const UploadIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </>
  ));

export const PackageIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M16.5 9.4 7.55 4.24" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </>
  ));

export const FolderIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </>
  ));

export const DatabaseIcon = (p: IconProps) =>
  svg(p, (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v6c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      <path d="M3 11v6c0 1.66 4 3 9 3s9-1.34 9-3v-6" />
    </>
  ));

export const RefreshIcon = (p: IconProps) =>
  svg(p, (
    <>
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </>
  ));

export const ShieldCheckIcon = (p: IconProps) =>
  svg(p, (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </>
  ));

export const PanelLeftIcon = (p: IconProps) =>
  svg(p, (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </>
  ));

export const TrashIcon = (p: IconProps) =>
  svg(p, (
    <>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </>
  ));

export const SettingsIcon = (p: IconProps) =>
  svg(p, (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ));

// ─── Added for the redesign ───
// Path data lifted from the prototype Icon switch in
// `~/Desktop/design_handoff_rom_redesign/src/ui.jsx`. Default strokeWidth
// bumped to 1.6 for the design's lighter visual weight.

export const ShelfIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <rect x="3" y="4" width="4" height="16" rx="1" />
      <rect x="9" y="4" width="4" height="16" rx="1" />
      <rect x="15" y="9" width="6" height="11" rx="1" />
      <path d="M3 9h4M9 14h4" />
    </>
  ));

export const SearchIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4-4" />
    </>
  ));

export const FileIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5" />
    </>
  ));

export const ChevronRightIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, <path d="M9 6l6 6-6 6" />);

export const ChevronLeftIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, <path d="M15 6l-6 6 6 6" />);

export const ArrowRightIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, <path d="M5 12h14M13 6l6 6-6 6" />);

export const SidebarIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ));

export const ListIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, <path d="M4 7h16M4 12h16M4 17h16" />);

export const DotIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <circle cx="12" cy="12" r="3" fill="currentColor" />
  ));

export const PlusIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, <path d="M12 5v14M5 12h14" />);

export const CheckCircleIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12l3 3 5-6" />
    </>
  ));

// Brand cartridge — the icon inside the sidebar's accent squircle.
// Stylised game cartridge: outer shell + label strip + connector tabs at the
// bottom edge.
export const CartridgeIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3z" />
      <path d="M8 7h8v6H8z" />
      <path d="M9 21v-3M12 21v-3M15 21v-3" />
    </>
  ));

export const SparkleIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" />
      <path d="M19 14l.6 1.4L21 16l-1.4.6L19 18l-.6-1.4L17 16l1.4-.6L19 14z" />
    </>
  ));

export const EyeIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ));

export const InfoIcon = (p: IconProps) =>
  svg({ strokeWidth: 1.6, ...p }, (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M11 12h1v5h1" />
    </>
  ));
