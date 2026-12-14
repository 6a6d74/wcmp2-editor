import { afterEach, describe, it, expect, vi } from 'vitest';
import { readThemeChoice, resolveTheme, storeThemeChoice, THEME_OPTIONS } from './theme';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  });
  return data;
}

afterEach(() => vi.unstubAllGlobals());

describe('resolveTheme', () => {
  it('follows the system setting when the choice is "system"', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('uses an explicit choice whatever the system says', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('ascii', false)).toBe('ascii');
  });
});

describe('theme storage', () => {
  it('defaults to "system" when nothing is stored', () => {
    fakeStorage();
    expect(readThemeChoice()).toBe('system');
  });

  it('remembers a choice, and forgets it on returning to "system"', () => {
    const data = fakeStorage();
    storeThemeChoice('motif');
    expect(readThemeChoice()).toBe('motif');
    storeThemeChoice('system');
    expect(data.size).toBe(0);
  });

  it('ignores an unknown stored value', () => {
    fakeStorage({ 'wcmp2-editor.theme': 'neon' });
    expect(readThemeChoice()).toBe('system');
  });

  it('copes with storage being unavailable', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    });
    expect(readThemeChoice()).toBe('system');
    expect(() => storeThemeChoice('dark')).not.toThrow();
  });

  it('offers every theme once', () => {
    const ids = THEME_OPTIONS.map(o => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
