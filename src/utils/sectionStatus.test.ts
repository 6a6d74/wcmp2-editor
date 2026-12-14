import { describe, it, expect } from 'vitest';
import { sectionStatuses } from './sectionStatus';
import type { FormState } from '../hooks/useWcmp2Form';

function base(overrides: Partial<FormState> = {}): FormState {
  return {
    id: '', centreId: '', localId: '', resourceType: 'dataset', title: '', description: '',
    themes: [], geometry: null, timeType: 'none', timeDate: '', timeTimestamp: '',
    timeBegin: '', timeEnd: '', temporalResolution: '', contacts: [], dataPolicy: 'core',
    links: [], keywords: [], version: '', externalIds: [], rights: '', status: {},
    created: '', updated: '', includeAdditionalExtents: false, additionalExtentsJson: '',
    includeAdditionalSpatialExtents: false, additionalSpatialExtentsJson: '',
    ...overrides,
  };
}

const stateOf = (form: FormState, id: string) => sectionStatuses(form).find(s => s.id === id)!;

describe('sectionStatuses', () => {
  it('marks an empty record as not started', () => {
    const form = base();
    expect(stateOf(form, 'identity').state).toBe('empty');
    expect(stateOf(form, 'properties').state).toBe('empty');
    expect(stateOf(form, 'links').state).toBe('empty');
  });

  it('distinguishes partial from complete identity', () => {
    expect(stateOf(base({ centreId: 'ca-eccc-msc' }), 'identity').state).toBe('partial');
    expect(stateOf(base({ centreId: 'ca-eccc-msc', localId: 'synop', created: '2026-01-01T00:00:00' }), 'identity').state).toBe('complete');
  });

  it('flags an invalid local identifier', () => {
    const s = stateOf(base({ localId: 'has space' }), 'identity');
    expect(s.state).toBe('issue');
    expect(s.note).toMatch(/invalid characters/);
  });

  it('flags recommended data without a licence link', () => {
    expect(stateOf(base({ dataPolicy: 'recommended' }), 'datapolicy').state).toBe('issue');
    expect(
      stateOf(base({ dataPolicy: 'recommended', links: [{ rel: 'license', href: 'https://x.org' }] }), 'datapolicy').state,
    ).toBe('complete');
  });

  it('flags an interval whose begin is after its end', () => {
    const form = base({ timeType: 'interval', timeBegin: '2026-02-01T00:00:00Z', timeEnd: '2026-01-01T00:00:00Z' });
    expect(stateOf(form, 'temporal').state).toBe('issue');
  });

  it('treats open-ended intervals as valid', () => {
    const form = base({ timeType: 'interval', timeBegin: '2026-01-01T00:00:00Z', timeEnd: '..', temporalResolution: 'PT1H' });
    expect(stateOf(form, 'temporal').state).toBe('complete');
  });

  it('flags invalid additional spatial extents JSON under geospatial', () => {
    const form = base({ includeAdditionalSpatialExtents: true, additionalSpatialExtentsJson: '{oops' });
    expect(stateOf(form, 'geospatial').state).toBe('issue');
  });

  it('marks contacts in progress until one has the host role', () => {
    expect(stateOf(base({ contacts: [{ roles: ['producer'] }] }), 'contacts').state).toBe('partial');
    expect(stateOf(base({ contacts: [{ roles: ['host'] }] }), 'contacts').state).toBe('complete');
  });
});
