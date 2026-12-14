import { useEffect, useRef, useState } from 'react';
import { Download, ShieldCheck, RotateCcw, FolderOpen, GitBranch, ChevronDown, Loader2, Palette, Check } from 'lucide-react';
import { THEME_OPTIONS, type ThemeChoice } from '../../utils/theme';

interface HeaderProps {
  title: string;
  recordId: string;
  onValidate: () => void;
  onDownload: () => void;
  onReset: () => void;
  onImport: () => void;
  onPushToGitHub: () => void;
  validating: boolean;
  themeChoice: ThemeChoice;
  onThemeChange: (choice: ThemeChoice) => void;
}

interface MenuItem {
  label: string;
  icon?: typeof Download;
  onSelect: () => void;
  danger?: boolean;
  /** For a choice among options: shown as selected. */
  checked?: boolean;
  /** Starts a new group, with this heading above it. */
  groupLabel?: string;
}

function MenuButton({ trigger, label, items, width = 'w-56' }: {
  trigger: React.ReactNode;
  /** Accessible name, when the trigger is only an icon. */
  label?: string;
  items: MenuItem[];
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    const checked = items.findIndex(i => i.checked);
    itemRefs.current[Math.max(0, checked)]?.focus();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
    // Focus only when the menu opens, not when its items change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const els = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      els[(i + 1) % els.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      els[(i - 1 + els.length) % els.length]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const isChoice = items.some(i => i.checked !== undefined);

  return (
    <div ref={wrapRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium text-ink hover:bg-gray-100 transition-colors"
      >
        {trigger}
        <ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className={`absolute right-0 mt-1 ${width} rounded-lg bg-white shadow-lift py-1.5 z-10`}
        >
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={item.label}>
                {item.groupLabel && (
                  <div
                    role="presentation"
                    className={`px-3.5 pt-2 pb-1 text-xs text-gray-500 ${i > 0 ? 'border-t border-gray-200 mt-1.5' : ''}`}
                  >
                    {item.groupLabel}
                  </div>
                )}
                <button
                  ref={el => { itemRefs.current[i] = el; }}
                  role={isChoice ? 'menuitemradio' : 'menuitem'}
                  aria-checked={isChoice ? !!item.checked : undefined}
                  type="button"
                  onClick={() => { setOpen(false); item.onSelect(); }}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left focus:outline-none focus-visible:bg-gray-100 hover:bg-gray-100 ${
                    item.danger ? 'text-red-700 border-t border-gray-200 mt-1 pt-2.5' : 'text-ink'
                  } ${item.checked ? 'font-semibold' : ''}`}
                >
                  {isChoice ? (
                    <Check size={15} className={item.checked ? 'text-blue-600' : 'invisible'} aria-hidden="true" />
                  ) : Icon ? (
                    <Icon size={15} className={item.danger ? 'text-red-600' : 'text-gray-500'} />
                  ) : null}
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Header({
  title, recordId, onValidate, onDownload, onReset, onImport, onPushToGitHub, validating, themeChoice, onThemeChange,
}: HeaderProps) {
  // z-1160: above side panels (z-1150) so the Record menu always opens on top
  // of them, and below modal dialogs (z-1200).
  return (
    <header className="app-header sticky top-0 z-[1160] bg-white border-b border-gray-200">
      <div className="flex items-center gap-4 px-4 sm:px-6 h-[68px]">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="hidden sm:inline text-xs text-gray-500 whitespace-nowrap">WCMP2 editor</span>
            <h1 className={`text-[17px] leading-tight font-semibold truncate ${title ? 'text-ink' : 'text-gray-400'}`}>
              {title || 'Untitled record'}
            </h1>
          </div>
          <div className="font-mono text-[12.5px] text-gray-500 truncate mt-0.5" title={recordId || undefined}>
            {recordId || 'urn:wmo:md:{centre-id}:{local-id}'}
          </div>
        </div>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Record actions">
          <MenuButton
            label="Theme"
            trigger={<Palette size={16} aria-hidden="true" />}
            width="w-60"
            items={THEME_OPTIONS.map((o, i) => ({
              label: o.label,
              checked: o.id === themeChoice,
              onSelect: () => onThemeChange(o.id),
              groupLabel: i === 0 ? 'Light and dark' : o.group === 'vintage' && THEME_OPTIONS[i - 1].group !== 'vintage' ? 'Vintage' : undefined,
            }))}
          />
          <MenuButton
            trigger="Record"
            items={[
              { label: 'Import a record…', icon: FolderOpen, onSelect: onImport },
              { label: 'Push to GitHub…', icon: GitBranch, onSelect: onPushToGitHub },
              { label: 'Reset record…', icon: RotateCcw, onSelect: onReset, danger: true },
            ]}
          />
          <button
            type="button"
            onClick={onDownload}
            className="btn-secondary flex items-center gap-1.5 h-9 px-3 rounded-md text-sm font-medium text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-50 transition-colors"
          >
            <Download size={15} />
            <span className="sr-only sm:not-sr-only">Download JSON</span>
          </button>
          <button
            type="button"
            onClick={onValidate}
            disabled={validating}
            className="btn-primary flex items-center gap-1.5 h-9 px-4 rounded-md text-sm font-semibold text-on-accent bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {validating ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
            {validating ? 'Validating…' : 'Validate'}
          </button>
        </nav>
      </div>
    </header>
  );
}
