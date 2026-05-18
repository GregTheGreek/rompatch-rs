import { cn } from '../lib/cn';
import { SearchIcon, XIcon } from '../lib/icons';

interface SearchFieldProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchField({
  value,
  onChange,
  placeholder,
  className,
}: SearchFieldProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 h-[38px] px-3.5',
        'rounded-full bg-panel border border-line',
        'min-w-[280px] flex-1 max-w-[380px]',
        className,
      )}
    >
      <SearchIcon size={15} className="text-text-faint shrink-0" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'flex-1 bg-transparent outline-none border-0 p-0',
          'text-[13px] text-text placeholder:text-text-faint',
          'tracking-[-0.05px]',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="text-text-faint hover:text-text shrink-0 p-0.5"
        >
          <XIcon size={14} />
        </button>
      )}
    </div>
  );
}
