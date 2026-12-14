import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

function useEscapeAndFocus(onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Keep the latest callback without re-running the effect: the parent re-renders
  // on every keystroke, and re-running would pull focus out of the form.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);
  return panelRef;
}

interface DrawerProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Shown beside the title, e.g. a status chip. */
  aside?: ReactNode;
  footer?: ReactNode;
}

/**
 * Right-hand panel that sits beside the form rather than over it on wide
 * screens, so the record stays editable while results are open.
 */
export function Drawer({ title, onClose, children, aside, footer }: DrawerProps) {
  const panelRef = useEscapeAndFocus(onClose);
  return (
    <>
      <div className="fixed inset-0 z-[1140] bg-ink/30 lg:hidden" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        className="drawer-in fixed z-[1150] top-[68px] right-0 bottom-0 w-full sm:w-[440px] bg-white border-l border-gray-200 shadow-lift flex flex-col focus:outline-none"
      >
        <div className="flex items-center gap-3 px-5 h-14 border-b border-gray-200 shrink-0">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {aside}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto p-1.5 rounded-md text-gray-500 hover:bg-gray-100 hover:text-ink"
            aria-label={`Close ${title.toLowerCase()}`}
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0 border-t border-gray-200 px-5 py-3">{footer}</div>}
      </div>
    </>
  );
}

interface ConfirmProps {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

export function ConfirmDialog({ title, children, confirmLabel, cancelLabel, onConfirm, onCancel, danger }: ConfirmProps) {
  const panelRef = useEscapeAndFocus(onCancel);
  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-ink/40 p-4">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        tabIndex={-1}
        className="bg-white rounded-lg shadow-lift w-full max-w-sm p-6 focus:outline-none"
      >
        <h2 id="confirm-title" className="text-base font-semibold text-ink mb-2">{title}</h2>
        <div className="text-sm text-gray-600 mb-6">{children}</div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-md text-sm font-medium text-ink hover:bg-gray-100"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-9 px-4 rounded-md text-sm font-semibold text-white ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
