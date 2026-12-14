import { createContext, useContext, useEffect, useState } from 'react';
import {
  applyTheme, prefersDark, readThemeChoice, resolveTheme, storeThemeChoice,
  type Theme, type ThemeChoice,
} from '../utils/theme';

/** The theme in effect, for the few components that draw differently per theme. */
export const ThemeContext = createContext<Theme>('light');
export const useActiveTheme = () => useContext(ThemeContext);

export function useTheme() {
  const [choice, setChoiceState] = useState<ThemeChoice>(readThemeChoice);
  const [systemDark, setSystemDark] = useState(prefersDark);
  const theme = resolveTheme(choice, systemDark);

  // Follow the operating system's light/dark setting while "Match my system" is chosen.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => { applyTheme(theme); }, [theme]);

  const setChoice = (next: ThemeChoice) => {
    storeThemeChoice(next);
    setChoiceState(next);
  };

  return { choice, theme, setChoice };
}
