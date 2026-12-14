export type ThemeChoice = 'system' | 'light' | 'dark' | 'motif' | 'extjs' | 'ascii';
export type Theme = Exclude<ThemeChoice, 'system'>;

export const THEME_OPTIONS: { id: ThemeChoice; label: string; group: 'mode' | 'vintage' }[] = [
  { id: 'system', label: 'Match my system', group: 'mode' },
  { id: 'light', label: 'Light', group: 'mode' },
  { id: 'dark', label: 'Dark', group: 'mode' },
  { id: 'motif', label: 'Sun/SGI workstation', group: 'vintage' },
  { id: 'extjs', label: 'Ext JS classic', group: 'vintage' },
  { id: 'ascii', label: 'ASCII terminal', group: 'vintage' },
];

const STORAGE_KEY = 'wcmp2-editor.theme';
const CHOICES = new Set<string>(THEME_OPTIONS.map(o => o.id));

export function readThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v && CHOICES.has(v) ? (v as ThemeChoice) : 'system';
  } catch {
    return 'system';
  }
}

export function storeThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage can be unavailable (private mode, embedded pages): the choice then lasts for this visit.
  }
}

export const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function resolveTheme(choice: ThemeChoice, systemDark = prefersDark()): Theme {
  if (choice === 'system') return systemDark ? 'dark' : 'light';
  return choice;
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}
