import { useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Copy, Check, Download, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { DraftAnalysis } from '../utils/jsonDraft';
import { Drawer } from './layout/Overlay';

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

/** Light syntax colouring: keys in cold-front blue, literals in amber, strings in ink. */
function highlight(json: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(json))) {
    if (m.index > last) out.push(json.slice(last, m.index));
    if (m[1] && m[2]) {
      out.push(<span key={i++} className="text-blue-800">{m[1]}</span>, m[2]);
    } else if (m[1]) {
      out.push(<span key={i++} className="text-ink">{m[1]}</span>);
    } else {
      out.push(<span key={i++} className="text-amber-700">{m[0]}</span>);
    }
    last = TOKEN.lastIndex;
  }
  out.push(json.slice(last));
  return out;
}

// The highlighted copy and the textarea must lay text out identically.
const TEXT_LAYOUT =
  'm-0 px-5 py-4 text-[12.5px] leading-relaxed font-mono whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:2]';

function StatusLine({ analysis, dirty, onGoToError }: { analysis: DraftAnalysis; dirty: boolean; onGoToError: () => void }) {
  const [open, setOpen] = useState(false);

  if (analysis.syntax) {
    const where = analysis.syntax.line ? ` on line ${analysis.syntax.line}, column ${analysis.syntax.column}` : '';
    return (
      <div className="flex items-start gap-2 text-sm text-red-800">
        <XCircle size={16} className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <span className="font-semibold">Not valid JSON{where}.</span> {analysis.syntax.message}.
          {analysis.syntax.position !== undefined && (
            <button type="button" onClick={onGoToError} className="ml-1.5 font-medium text-blue-700 hover:underline">
              Go to error
            </button>
          )}
        </div>
      </div>
    );
  }

  if (analysis.blocking.length > 0) {
    return (
      <div className="flex items-start gap-2 text-sm text-red-800">
        <XCircle size={16} className="text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <span className="font-semibold">The editor can't load this record.</span> {analysis.blocking[0]}
          {analysis.blocking.length > 1 && ` (and ${analysis.blocking.length - 1} more)`}
        </div>
      </div>
    );
  }

  const notes = [
    ...analysis.dropped.map(p => `Not supported by the editor, so saving removes it: ${p}`),
    ...analysis.warnings,
  ];

  if (notes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-700">
        <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
        {dirty ? 'Valid WCMP2 record. Save to update the form.' : 'Valid WCMP2 record.'}
      </div>
    );
  }

  return (
    <div className="text-sm text-amber-800">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex items-start gap-2 text-left"
      >
        <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <span className="font-semibold">
            {notes.length === 1 ? '1 thing to check' : `${notes.length} things to check`}.
          </span>{' '}
          {dirty ? 'You can still save.' : ''}{' '}
          <span className="font-medium text-blue-700 hover:underline">{open ? 'Hide' : 'Show'}</span>
        </span>
      </button>
      {open && (
        <ul className="mt-2 ml-6 space-y-1 max-h-32 overflow-y-auto pr-2">
          {notes.map((n, i) => <li key={i} className="list-disc">{n}</li>)}
        </ul>
      )}
    </div>
  );
}

interface Props {
  text: string;
  onChange: (text: string) => void;
  analysis: DraftAnalysis;
  dirty: boolean;
  /** The form was changed elsewhere after editing started here. */
  formChangedSinceEdit: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onDownload: () => void;
  onClose: () => void;
  width: number;
  resize?: ComponentProps<typeof Drawer>['resize'];
}

export function JsonDrawer({
  text, onChange, analysis, dirty, formChangedSinceEdit, onSave, onDiscard, onDownload, onClose, width, resize,
}: Props) {
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nodes = useMemo(() => highlight(text), [text]);
  const canSave = !!analysis.form;
  const hasError = !!analysis.syntax || analysis.blocking.length > 0;

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const goToError = () => {
    const pos = analysis.syntax?.position;
    const el = inputRef.current;
    if (pos === undefined || !el) return;
    el.focus();
    el.setSelectionRange(pos, Math.min(text.length, pos + 1));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (dirty && canSave) onSave();
    }
  };

  return (
    <Drawer
      title="Record JSON"
      onClose={onClose}
      width={width}
      resize={resize}
      aside={dirty ? <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800">Unsaved changes</span> : undefined}
      footer={
        <div className="space-y-3">
          <div id="json-status" aria-live="polite">
            <StatusLine analysis={analysis} dirty={dirty} onGoToError={goToError} />
          </div>
          <div className="flex items-center gap-2">
            {dirty ? (
              <>
                <button
                  type="button"
                  onClick={onDiscard}
                  className="mr-auto h-8 px-3 rounded-md text-sm font-medium text-ink hover:bg-gray-100"
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  onClick={onSave}
                  disabled={!canSave}
                  title={canSave ? 'Save changes (Ctrl+S or ⌘S)' : 'Fix the problem above to save'}
                  className="btn-primary h-8 px-4 rounded-md text-sm font-semibold text-on-accent bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed"
                >
                  Save changes
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-gray-500 mr-auto min-w-0 leading-snug">Edit the JSON here, or in the form.</p>
                <button
                  type="button"
                  onClick={copy}
                  className="shrink-0 whitespace-nowrap flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium text-ink hover:bg-gray-100"
                >
                  {copied ? <Check size={14} className="text-blue-600" /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={onDownload}
                  className="shrink-0 whitespace-nowrap flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-50"
                >
                  <Download size={14} /> Download JSON
                </button>
              </>
            )}
          </div>
        </div>
      }
    >
      {formChangedSinceEdit && (
        <p className="mx-5 mt-4 px-3 py-2 rounded-md bg-amber-50 text-sm text-amber-800">
          The form has changed since you started editing here. Saving replaces those changes with this JSON.
        </p>
      )}
      <div className="relative min-h-full bg-gray-50 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-600">
        <pre aria-hidden="true" className={`${TEXT_LAYOUT} text-gray-600 pointer-events-none`}>
          {nodes}
          {'\n'}
        </pre>
        <textarea
          ref={inputRef}
          value={text}
          onChange={e => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          aria-label="Record JSON"
          aria-invalid={hasError}
          aria-describedby="json-status"
          className={`json-input ${TEXT_LAYOUT} absolute inset-0 w-full h-full resize-none overflow-hidden border-0 bg-transparent text-transparent caret-ink focus:outline-none`}
        />
      </div>
    </Drawer>
  );
}
