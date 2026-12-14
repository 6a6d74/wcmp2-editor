import { useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import type { Wcmp2Record } from '../types/wcmp2';
import { Drawer } from './layout/Overlay';

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

/** Light syntax colouring: keys in cold-front blue, literals in amber, strings in ink. */
function highlight(json: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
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

interface Props {
  record: Wcmp2Record;
  onDownload: () => void;
  onClose: () => void;
  width: number;
  resize?: ComponentProps<typeof Drawer>['resize'];
}

export function JsonDrawer({ record, onDownload, onClose, width, resize }: Props) {
  const [copied, setCopied] = useState(false);
  const json = useMemo(() => JSON.stringify(record, null, 2), [record]);
  const nodes = useMemo(() => highlight(json), [json]);

  const copy = async () => {
    await navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Drawer
      title="Record JSON"
      onClose={onClose}
      width={width}
      resize={resize}
      footer={
        <div className="flex items-center gap-2">
          <p className="text-xs text-gray-500 mr-auto">Updates as you edit.</p>
          <button
            type="button"
            onClick={copy}
            className="flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium text-ink hover:bg-gray-100"
          >
            {copied ? <Check size={14} className="text-blue-600" /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={onDownload}
            className="flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium text-blue-700 ring-1 ring-inset ring-blue-200 hover:bg-blue-50"
          >
            <Download size={14} /> Download JSON
          </button>
        </div>
      }
    >
      <pre className="px-5 py-4 text-[12.5px] leading-relaxed font-mono text-gray-600 whitespace-pre-wrap [overflow-wrap:anywhere] bg-gray-50 min-h-full">
        {nodes}
      </pre>
    </Drawer>
  );
}
