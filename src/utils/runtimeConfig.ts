// Runtime configuration, read from ./config.json next to index.html.
//
// This lets a host deployment (e.g. a WMO Resource Catalogue that bundles the
// pre-built editor) change settings without rebuilding: it only has to
// overwrite config.json. A missing or invalid file falls back to defaults.

export interface RuntimeConfig {
  /**
   * Base URL of the OGC API that provides the pywcmp-wis2-wcmp2-ets and
   * pywcmp-wis2-wcmp2-kpi processes. May be relative (e.g. "../../"), in which
   * case it is resolved against the editor page's own URL.
   */
  validationApiBase: string;
}

export const DEFAULT_CONFIG: RuntimeConfig = {
  validationApiBase: 'https://wis2-gdc.weather.gc.ca/',
};

export interface ValidationEndpoints {
  /** Absolute API root, always ending in "/". */
  apiRoot: string;
  etsUrl: string;
  kpiUrl: string;
}

export function resolveValidationEndpoints(
  validationApiBase: string,
  documentBase: string,
): ValidationEndpoints {
  const withSlash = validationApiBase.endsWith('/') ? validationApiBase : `${validationApiBase}/`;
  const apiRoot = new URL(withSlash, documentBase).href;
  return {
    apiRoot,
    etsUrl: new URL('processes/pywcmp-wis2-wcmp2-ets/execution', apiRoot).href,
    kpiUrl: new URL('processes/pywcmp-wis2-wcmp2-kpi/execution', apiRoot).href,
  };
}

export function parseRuntimeConfig(raw: unknown): RuntimeConfig {
  const config = { ...DEFAULT_CONFIG };
  if (raw && typeof raw === 'object') {
    const base = (raw as Record<string, unknown>).validationApiBase;
    if (typeof base === 'string' && base.trim() !== '') {
      config.validationApiBase = base.trim();
    }
  }
  return config;
}

let current: RuntimeConfig = DEFAULT_CONFIG;
let endpoints: ValidationEndpoints | null = null;

/** Fetch ./config.json once at startup. Never throws. */
export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  try {
    const res = await fetch(new URL('config.json', document.baseURI), { cache: 'no-cache' });
    if (res.ok) current = parseRuntimeConfig(await res.json());
  } catch {
    // keep defaults
  }
  endpoints = null;
  return current;
}

export function getRuntimeConfig(): RuntimeConfig {
  return current;
}

export function getValidationEndpoints(): ValidationEndpoints {
  if (!endpoints) {
    try {
      endpoints = resolveValidationEndpoints(current.validationApiBase, document.baseURI);
    } catch {
      endpoints = resolveValidationEndpoints(DEFAULT_CONFIG.validationApiBase, document.baseURI);
    }
  }
  return endpoints;
}
