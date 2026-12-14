import type { FormState } from '../hooks/useWcmp2Form';
import { validateAndParse } from './wcmp2Parser';
import { buildRecord } from './wcmp2Builder';

export interface SyntaxProblem {
  message: string;
  /** 0-based character offset, when the browser reports one. */
  position?: number;
  line?: number;
  column?: number;
}

export interface DraftAnalysis {
  /** The text is not valid JSON. */
  syntax?: SyntaxProblem;
  /** Valid JSON, but shaped so the editor cannot load it. Saving is blocked. */
  blocking: string[];
  /** Loadable, but does not meet WCMP2 requirements. Saving is allowed. */
  warnings: string[];
  /** Fields the editor does not support, which saving would drop. */
  dropped: string[];
  /** Present when the draft can be saved. */
  form?: FormState;
}

function lineColumnAt(text: string, position: number): { line: number; column: number } {
  const before = text.slice(0, position);
  const line = before.split('\n').length;
  const column = position - before.lastIndexOf('\n');
  return { line, column };
}

function positionOf(text: string, line: number, column: number): number {
  const lines = text.split('\n');
  let pos = 0;
  for (let i = 0; i < line - 1 && i < lines.length; i++) pos += lines[i].length + 1;
  return Math.min(text.length, pos + column - 1);
}

/** Turns a JSON.parse error from any browser into a plain message with a location. */
export function describeSyntaxError(text: string, err: unknown): SyntaxProblem {
  const raw = err instanceof Error ? err.message : String(err);
  // Chrome: "... in JSON at position 120 (line 5 column 3)"; Firefox: "... at line 5 column 3 of the JSON data"
  const lc = raw.match(/line (\d+) column (\d+)/);
  const pos = raw.match(/position (\d+)/);
  let position: number | undefined;
  let line: number | undefined;
  let column: number | undefined;
  if (lc) {
    line = Number(lc[1]);
    column = Number(lc[2]);
    position = pos ? Number(pos[1]) : positionOf(text, line, column);
  } else if (pos) {
    position = Number(pos[1]);
    ({ line, column } = lineColumnAt(text, position));
  }
  const message = raw
    .replace(/^JSON\.parse:\s*/i, '')
    .replace(/^JSON Parse error:\s*/i, '')
    .replace(/\s*(in JSON )?at position \d+.*$/i, '')
    .replace(/\s*at line \d+ column \d+.*$/i, '')
    .replace(/\s*\(line \d+ column \d+\)$/i, '')
    .trim();
  const sentence = message ? message.charAt(0).toUpperCase() + message.slice(1) : 'The JSON is not valid';
  return { message: sentence, position, line, column };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const isEmpty = (v: unknown) =>
  v === null || v === undefined || v === '' ||
  (Array.isArray(v) && v.length === 0) || (isObject(v) && Object.keys(v).length === 0);

/**
 * Checks that every field the editor reads has the type it expects, so a
 * hand-edited record cannot crash the form when it is loaded.
 */
export function shapeProblems(raw: unknown): string[] {
  const out: string[] = [];
  if (!isObject(raw)) return ['The record must be a JSON object, in { }.'];

  const arrayOfObjects = (v: unknown, path: string, each?: (o: Record<string, unknown>, p: string) => void) => {
    if (v === undefined) return;
    if (!Array.isArray(v)) { out.push(`${path} must be a list, in [ ].`); return; }
    v.forEach((item, i) => {
      if (!isObject(item)) out.push(`${path}[${i}] must be an object, in { }.`);
      else each?.(item, `${path}[${i}]`);
    });
  };
  const optString = (v: unknown, path: string) => {
    if (v !== undefined && typeof v !== 'string') out.push(`${path} must be text, in quotes.`);
  };
  const optStringList = (v: unknown, path: string) => {
    if (v === undefined) return;
    if (!Array.isArray(v) || v.some(x => typeof x !== 'string')) out.push(`${path} must be a list of text values.`);
  };

  optString(raw.id, 'id');

  const g = raw.geometry;
  if (g !== undefined && g !== null && !(isObject(g) && typeof g.type === 'string')) {
    out.push('geometry must be null or a GeoJSON geometry with a "type".');
  }

  const t = raw.time;
  if (t !== undefined && t !== null) {
    if (!isObject(t)) out.push('time must be null or an object, in { }.');
    else if (t.interval !== undefined && !(Array.isArray(t.interval) && t.interval.length === 2)) {
      out.push('time.interval must be a list of two values: begin and end.');
    }
  }

  arrayOfObjects(raw.links, 'links', (l, p) => {
    optString(l.href, `${p}.href`);
    optString(l.rel, `${p}.rel`);
    optString(l.type, `${p}.type`);
  });

  if (raw.additionalExtents !== undefined && raw.additionalExtents !== null && !isObject(raw.additionalExtents)) {
    out.push('additionalExtents must be an object, in { }.');
  }

  const props = raw.properties;
  if (props === undefined) return out;
  if (!isObject(props)) { out.push('properties must be an object, in { }.'); return out; }

  for (const k of ['type', 'title', 'description', 'version', 'rights', 'created', 'updated'] as const) {
    optString(props[k], `properties.${k}`);
  }
  arrayOfObjects(props.themes, 'properties.themes', (th, p) => {
    optString(th.scheme, `${p}.scheme`);
    arrayOfObjects(th.concepts, `${p}.concepts`, (c, cp) => optString(c.id, `${cp}.id`));
    if (th.concepts === undefined) out.push(`${p} needs a "concepts" list.`);
  });
  arrayOfObjects(props.contacts, 'properties.contacts', (c, p) => {
    optStringList(c.roles, `${p}.roles`);
    arrayOfObjects(c.emails, `${p}.emails`);
    arrayOfObjects(c.phones, `${p}.phones`);
    arrayOfObjects(c.addresses, `${p}.addresses`);
    arrayOfObjects(c.links, `${p}.links`);
  });
  optStringList(props.keywords, 'properties.keywords');
  arrayOfObjects(props.externalIds, 'properties.externalIds', (e, p) => {
    optString(e.scheme, `${p}.scheme`);
    optString(e.value, `${p}.value`);
  });
  if (props.status !== undefined && !isObject(props.status)) out.push('properties.status must be an object, in { }.');

  return out;
}

/** Paths present (and non-empty) in the edited record but absent after a round trip through the form. */
export function droppedFields(edited: unknown, rebuilt: unknown, path = '', out: string[] = []): string[] {
  if (out.length >= 8) return out;
  if (isObject(edited)) {
    const other = isObject(rebuilt) ? rebuilt : {};
    for (const [k, v] of Object.entries(edited)) {
      const p = path ? `${path}.${k}` : k;
      if (!(k in other)) {
        if (!isEmpty(v)) out.push(p);
      } else {
        droppedFields(v, other[k], p, out);
      }
    }
  } else if (Array.isArray(edited) && Array.isArray(rebuilt) && edited.length === rebuilt.length) {
    edited.forEach((v, i) => droppedFields(v, rebuilt[i], `${path}[${i}]`, out));
  }
  return out;
}

export function analyzeDraft(text: string): DraftAnalysis {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return { syntax: describeSyntaxError(text, err), blocking: [], warnings: [], dropped: [] };
  }

  const blocking = shapeProblems(raw);
  if (blocking.length > 0) return { blocking, warnings: [], dropped: [] };

  const { form, errors } = validateAndParse(raw);
  if (!form) return { blocking: errors, warnings: [], dropped: [] };

  let dropped: string[] = [];
  try {
    dropped = droppedFields(raw, JSON.parse(JSON.stringify(buildRecord(form))));
  } catch {
    // A field the builder re-parses (additionalExtents) is malformed: let the form report it.
  }
  return { blocking: [], warnings: errors, dropped, form };
}
