import { describe, it, expect } from 'vitest';
import { parseRuntimeConfig, resolveValidationEndpoints, DEFAULT_CONFIG } from './runtimeConfig';

describe('resolveValidationEndpoints', () => {
  it('uses an absolute base as-is', () => {
    const e = resolveValidationEndpoints('https://wis2-gdc.weather.gc.ca/', 'https://example.org/editor/');
    expect(e.etsUrl).toBe('https://wis2-gdc.weather.gc.ca/processes/pywcmp-wis2-wcmp2-ets/execution');
    expect(e.kpiUrl).toBe('https://wis2-gdc.weather.gc.ca/processes/pywcmp-wis2-wcmp2-kpi/execution');
  });

  it('adds a missing trailing slash', () => {
    const e = resolveValidationEndpoints('https://example.org/api', 'https://x.org/');
    expect(e.etsUrl).toBe('https://example.org/api/processes/pywcmp-wis2-wcmp2-ets/execution');
  });

  it('resolves a relative base against the editor page (catalogue at root)', () => {
    const e = resolveValidationEndpoints('../../', 'https://catalogue.example.org/static/editor/index.html');
    expect(e.apiRoot).toBe('https://catalogue.example.org/');
    expect(e.etsUrl).toBe('https://catalogue.example.org/processes/pywcmp-wis2-wcmp2-ets/execution');
  });

  it('resolves a relative base against the editor page (catalogue under a sub-path)', () => {
    const e = resolveValidationEndpoints('../../', 'https://example.org/gdc/static/editor/index.html');
    expect(e.kpiUrl).toBe('https://example.org/gdc/processes/pywcmp-wis2-wcmp2-kpi/execution');
  });
});

describe('parseRuntimeConfig', () => {
  it('falls back to defaults for junk', () => {
    expect(parseRuntimeConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(parseRuntimeConfig({ validationApiBase: 42 })).toEqual(DEFAULT_CONFIG);
    expect(parseRuntimeConfig({ validationApiBase: '  ' })).toEqual(DEFAULT_CONFIG);
  });

  it('accepts a string base', () => {
    expect(parseRuntimeConfig({ validationApiBase: '../../' }).validationApiBase).toBe('../../');
  });
});
