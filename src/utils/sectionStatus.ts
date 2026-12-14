import type { FormState } from '../hooks/useWcmp2Form';

export type SectionState = 'complete' | 'partial' | 'empty' | 'issue';

export interface SectionInfo {
  id: string;
  label: string;
  required: boolean;
  state: SectionState;
  /** Short plain-language note shown beside a section that needs attention. */
  note?: string;
  /** KPI result ids whose hints belong to this section. */
  kpiIds: string[];
}

const LOCAL_ID_OK = (v: string) => /^[\x21-\x7E]+$/.test(v) && !/[ ;]/.test(v);

function isJsonOk(text: string): boolean {
  if (!text.trim()) return true;
  try { JSON.parse(text); return true; } catch { return false; }
}

function count(...flags: boolean[]): number {
  return flags.filter(Boolean).length;
}

function fromCount(filled: number, total: number): SectionState {
  if (filled === 0) return 'empty';
  return filled >= total ? 'complete' : 'partial';
}

/**
 * Derives a completion state for each editor section from the form state.
 * Read-only: it never changes the record, and has no bearing on KPI scores.
 */
export function sectionStatuses(form: FormState): SectionInfo[] {
  // Identity
  const identityIssue = form.localId.length > 0 && !LOCAL_ID_OK(form.localId);
  const identity: SectionInfo = {
    id: 'identity', label: 'Identity', required: true, kpiIds: [],
    state: identityIssue ? 'issue' : fromCount(count(!!form.centreId, !!form.localId, !!form.created), 3),
    note: identityIssue ? 'Local identifier has invalid characters' : undefined,
  };

  // Core properties
  const descLen = form.description.length;
  const propsIssue = descLen > 2048;
  const properties: SectionInfo = {
    id: 'properties', label: 'Core properties', required: true, kpiIds: ['title', 'description'],
    state: propsIssue ? 'issue' : fromCount(count(!!form.resourceType && (!!form.title || !!form.description), !!form.title, !!form.description), 3),
    note: propsIssue ? 'Description is over 2048 characters' : undefined,
  };
  if (!form.title && !form.description) properties.state = propsIssue ? 'issue' : 'empty';

  // Themes
  const conceptCount = form.themes.reduce((n, t) => n + t.concepts.length, 0);
  const themes: SectionInfo = {
    id: 'themes', label: 'Themes', required: true, kpiIds: [],
    state: conceptCount > 0 ? 'complete' : 'empty',
  };

  // Geospatial (optional)
  const spatialJsonBad = form.includeAdditionalSpatialExtents && !isJsonOk(form.additionalSpatialExtentsJson);
  const geospatial: SectionInfo = {
    id: 'geospatial', label: 'Geospatial extent', required: false, kpiIds: [],
    state: spatialJsonBad ? 'issue' : form.geometry ? 'complete' : 'empty',
    note: spatialJsonBad ? 'Additional spatial extents JSON is invalid' : undefined,
  };

  // Temporal (optional)
  let temporalState: SectionState = 'empty';
  let temporalNote: string | undefined;
  if (form.timeType === 'date') temporalState = form.timeDate ? 'complete' : 'partial';
  else if (form.timeType === 'timestamp') temporalState = form.timeTimestamp ? 'complete' : 'partial';
  else if (form.timeType === 'interval') {
    const b = form.timeBegin, e = form.timeEnd;
    if (b && e && b !== '..' && e !== '..' && new Date(b).getTime() >= new Date(e).getTime()) {
      temporalState = 'issue';
      temporalNote = 'Begin is not earlier than end';
    } else {
      temporalState = fromCount(count(!!b || !!e, !!form.temporalResolution), 2);
    }
  }
  if (form.includeAdditionalExtents && !isJsonOk(form.additionalExtentsJson)) {
    temporalState = 'issue';
    temporalNote = 'Additional extents JSON is invalid';
  }
  const temporal: SectionInfo = {
    id: 'temporal', label: 'Temporal extent', required: false, kpiIds: ['time'],
    state: temporalState, note: temporalNote,
  };

  // Contacts
  const host = form.contacts.find(c => c.roles?.includes('host'));
  const contacts: SectionInfo = {
    id: 'contacts', label: 'Contacts', required: true, kpiIds: ['contacts'],
    state: form.contacts.length === 0 ? 'empty' : host ? 'complete' : 'partial',
    note: form.contacts.length > 0 && !host ? 'No contact has the host role' : undefined,
  };

  // Data policy
  const needsLicence = form.dataPolicy === 'recommended' && !form.links.some(l => l.rel === 'license');
  const datapolicy: SectionInfo = {
    id: 'datapolicy', label: 'Data policy', required: true, kpiIds: [],
    state: needsLicence ? 'issue' : 'complete',
    note: needsLicence ? 'Recommended data needs a licence link' : undefined,
  };

  // Links
  const usable = form.links.filter(l => l.rel && l.href);
  const links: SectionInfo = {
    id: 'links', label: 'Links', required: true, kpiIds: ['links', 'graphic'],
    state: form.links.length === 0 ? 'empty' : usable.length === form.links.length ? 'complete' : 'partial',
    note: usable.length < form.links.length ? 'A link is missing its relation or URL' : undefined,
  };

  // Optional fields
  const optionalFilled = count(
    form.keywords.length > 0, !!form.version, form.externalIds.length > 0, !!form.rights,
    !!form.status?.id, !!form.updated,
  );
  const optional: SectionInfo = {
    id: 'optional', label: 'Optional fields', required: false, kpiIds: ['pids'],
    state: optionalFilled > 0 ? 'complete' : 'empty',
  };

  return [identity, properties, themes, geospatial, temporal, contacts, datapolicy, links, optional];
}
