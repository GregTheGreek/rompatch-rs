import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { cn } from '../lib/cn';
import { TrashIcon } from '../lib/icons';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  busy?: boolean;
  /** Header + confirm-button icon. Defaults to the delete trash can. */
  icon?: ReactNode;
  confirmIcon?: ReactNode;
  /** Confirm-button label while `busy`. Defaults to "Deleting…". */
  busyLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy,
  icon,
  confirmIcon,
  busyLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className={cn(
        'absolute inset-0 z-30 flex items-center justify-center',
        'bg-page-bg/70 backdrop-blur-[4px] animate-fade-in',
      )}
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'w-[440px] max-w-[calc(100%-80px)] p-[26px]',
          'bg-bg text-text rounded-2xl border border-line',
          'shadow-[0_30px_80px_-10px_rgba(0,0,0,0.35)]',
        )}
      >
        <div className="flex gap-3.5 items-start">
          <div
            className={cn(
              'w-[38px] h-[38px] rounded-xl shrink-0',
              'flex items-center justify-center',
              'bg-danger/15 text-danger',
            )}
          >
            {icon ?? <TrashIcon size={18} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display italic text-[19px] leading-[1.25] tracking-[-0.3px] text-text">
              {title}
            </div>
            <div className="mt-2 font-ui text-[13px] text-text-dim leading-[1.55]">
              {body}
            </div>
          </div>
        </div>
        <div className="mt-[22px] flex gap-2 justify-end">
          <Button variant="secondary" size="md" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="md"
            leftIcon={confirmIcon ?? <TrashIcon size={14} />}
            onClick={onConfirm}
            disabled={busy}
            className="bg-danger text-white hover:brightness-110"
          >
            {busy ? (busyLabel ?? 'Deleting…') : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
