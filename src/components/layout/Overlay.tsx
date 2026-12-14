import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

function useEscapeAndFocus(onClose: () => void, isModal = false) {
  const panelRef = useRef<HTMLDivElement>(null);
  // Keep the latest callback without re-running the effect: the parent re-renders
  // on every keystroke, and re-running would pull focus out of the form.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // A modal dialog above this panel handles Escape itself.
      if (!isModal && document.querySelector('[aria-modal="true"]')) return;
      closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [isModal]);
  return panelRef;
}

interface DrawerProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Shown beside the title, e.g. a status chip. */
  aside?: ReactNode;
  footer?: ReactNode;
  /** Panel width in pixels on screens wide enough to show it beside the editor. */
  width?: number;
  /** Given with width: lets the user drag the panel's left edge to resize it. */
  resize?: {
    min: number;
    max: number;
    onResize: (width: number) => void;
  };
}

function ResizeHandle({ width, min, max, onResize }: { width: number; min: number; max: number; onResize: (w: number) => void }) {
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    document.body.classList.add('is-resizing');
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    onResize(window.innerWidth - e.clientX);
  };
  const stop = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
    document.body.classList.remove('is-resizing');
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 120 : 32;
    if (e.key === 'ArrowLeft') { e.preventDefault(); onResize(width + step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onResize(width - step); }
    else if (e.key === 'Home') { e.preventDefault(); onResize(max); }
    else if (e.key === 'End') { e.preventDefault(); onResize(min); }
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panel"
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      title="Drag to resize"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={onKeyDown}
      className="group absolute left-0 top-0 bottom-0 -translate-x-1/2 w-3 z-10 cursor-col-resize touch-none focus:outline-none"
    >
      <span
        aria-hidden="true"
        className={`absolute left-1/2 top-0 bottom-0 -translate-x-1/2 transition-[width,background-color] ${
          dragging
            ? 'w-[3px] bg-blue-600'
            : 'w-px bg-transparent group-hover:w-[3px] group-hover:bg-blue-400 group-focus-visible:w-[3px] group-focus-visible:bg-blue-600'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-1.5 rounded-full ${
          dragging ? 'bg-blue-600' : 'bg-gray-300 group-hover:bg-blue-400 group-focus-visible:bg-blue-600'
        }`}
      />
    </div>
  );
}

/**
 * Right-hand panel that sits beside the form rather than over it on wide
 * screens, so the record stays editable while results are open.
 */
export function Drawer({ title, onClose, children, aside, footer, width = 440, resize }: DrawerProps) {
  const panelRef = useEscapeAndFocus(onClose);
  return (
    <>
      <div className="fixed inset-0 z-[1140] bg-scrim/30 lg:hidden" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        style={{ '--drawer-w': `${width}px` } as React.CSSProperties}
        className="drawer-in fixed z-[1150] top-[68px] right-0 bottom-0 w-full sm:w-[var(--drawer-w)] bg-white border-l border-gray-200 shadow-lift flex flex-col focus:outline-none"
      >
        {resize && (
          <div className="hidden lg:block">
            <ResizeHandle width={width} min={resize.min} max={resize.max} onResize={resize.onResize} />
          </div>
        )}
        <div className="panel-head flex items-center gap-3 px-5 h-14 border-b border-gray-200 shrink-0">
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
  confirmDisabled?: boolean;
  /** A third choice, shown between cancel and confirm (e.g. Discard changes). */
  alternative?: { label: string; onClick: () => void };
}

export function ConfirmDialog({
  title, children, confirmLabel, cancelLabel, onConfirm, onCancel, danger, confirmDisabled, alternative,
}: ConfirmProps) {
  const panelRef = useEscapeAndFocus(onCancel, true);
  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-scrim/40 p-4">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        tabIndex={-1}
        className={`bg-white rounded-lg shadow-lift w-full ${alternative ? "max-w-md" : "max-w-sm"} p-6 focus:outline-none`}
      >
        <h2 id="confirm-title" className="text-base font-semibold text-ink mb-2">{title}</h2>
        <div className="text-sm text-gray-600 mb-6">{children}</div>
        <div className="flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-md text-sm font-medium text-ink hover:bg-gray-100"
          >
            {cancelLabel}
          </button>
          {alternative && (
            <button
              type="button"
              onClick={alternative.onClick}
              className="h-9 px-4 rounded-md text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50"
            >
              {alternative.label}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirmDisabled}
            className={`btn-primary h-9 px-4 rounded-md text-sm font-semibold text-on-accent disabled:opacity-50 disabled:cursor-not-allowed ${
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
