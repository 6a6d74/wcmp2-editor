import { describe, it, expect } from 'vitest';
import { analyzeDraft, describeSyntaxError, droppedFields, shapeProblems } from './jsonDraft';

const valid = {
  id: 'urn:wmo:md:ca-eccc-msc:synop',
  type: 'Feature',
  conformsTo: ['http://wis.wmo.int/spec/wcmp/2/conf/core'],
  geometry: null,
  time: null,
  properties: {
    type: 'dataset',
    title: 'Hourly surface observations',
    description: 'Hourly SYNOP observations from Canadian stations.',
    themes: [{ scheme: 'https://codes.wmo.int/wis/topic-hierarchy/earth-system-discipline', concepts: [{ id: 'weather' }] }],
    contacts: [{ organization: 'ECCC', roles: ['host'] }],
    created: '2026-01-01T00:00:00Z',
    'wmo:dataPolicy': 'core',
  },
  links: [{ rel: 'data', href: 'https://example.org/data', type: 'application/json' }],
};

describe('analyzeDraft', () => {
  it('accepts a valid record and returns a form', () => {
    const a = analyzeDraft(JSON.stringify(valid, null, 2));
    expect(a.syntax).toBeUndefined();
    expect(a.blocking).toEqual([]);
    expect(a.form?.title).toBe('Hourly surface observations');
  });

  it('reports a syntax error with a line number', () => {
    const text = '{\n  "id": "x",\n  "type": "Feature"\n  "links": []\n}';
    const a = analyzeDraft(text);
    expect(a.syntax).toBeDefined();
    expect(a.syntax?.line).toBe(4);
    expect(a.form).toBeUndefined();
  });

  it('blocks a record whose themes lack concepts', () => {
    const bad = { ...valid, properties: { ...valid.properties, themes: [{ scheme: 'x' }] } };
    const a = analyzeDraft(JSON.stringify(bad));
    expect(a.blocking.join(' ')).toMatch(/concepts/);
    expect(a.form).toBeUndefined();
  });

  it('allows saving with WCMP2 warnings', () => {
    const noLinks = { ...valid, links: [] };
    const a = analyzeDraft(JSON.stringify(noLinks));
    expect(a.form).toBeDefined();
    expect(a.warnings.join(' ')).toMatch(/links/);
  });

  it('lists unsupported fields that saving would drop', () => {
    const extra = { ...valid, properties: { ...valid.properties, 'x-custom': 'kept?' } };
    const a = analyzeDraft(JSON.stringify(extra));
    expect(a.dropped).toContain('properties.x-custom');
  });
});

describe('shapeProblems', () => {
  it('rejects arrays and non-objects', () => {
    expect(shapeProblems([])).toHaveLength(1);
    expect(shapeProblems('x')).toHaveLength(1);
  });

  it('rejects links that are not objects', () => {
    expect(shapeProblems({ links: ['https://example.org'] }).join(' ')).toMatch(/links\[0\]/);
  });

  it('rejects contact roles that are not a list of text', () => {
    expect(shapeProblems({ properties: { contacts: [{ roles: 'host' }] } }).join(' ')).toMatch(/roles/);
  });
});

describe('describeSyntaxError', () => {
  it('reads a Chrome-style position', () => {
    const p = describeSyntaxError('{\n"a": 1,\n}', new SyntaxError("Expected double-quoted property name in JSON at position 10 (line 3 column 1)"));
    expect(p).toMatchObject({ line: 3, column: 1, position: 10 });
    expect(p.message).toBe('Expected double-quoted property name');
  });

  it('reads a Firefox-style location', () => {
    const p = describeSyntaxError('{\n"a": 1,\n}', new SyntaxError('JSON.parse: expected double-quoted property name at line 3 column 1 of the JSON data'));
    expect(p).toMatchObject({ line: 3, column: 1, position: 10 });
    expect(p.message).toBe('Expected double-quoted property name');
  });
});

describe('droppedFields', () => {
  it('ignores empty values', () => {
    expect(droppedFields({ a: 1, b: [] }, { a: 1 })).toEqual([]);
  });
});
