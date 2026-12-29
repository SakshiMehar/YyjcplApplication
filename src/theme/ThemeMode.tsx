import React, { createContext, useContext, useMemo, useState } from 'react';

export type ThemePalette = {
  background: string;
  surface: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
};

const lightPalette: ThemePalette = {
  background: '#FFFFFF',
  surface: '#F8F8FA',
  border: '#ECE7E2',
  text: '#1C1917',
  textSecondary: '#6B6460',
  textMuted: '#A8A29E',
};

const darkPalette: ThemePalette = {
  background: '#1B1D22',
  surface: '#24272D',
  border: '#30343D',
  text: '#F5F5F4',
  textSecondary: '#C1BDB8',
  textMuted: '#8D8B91',
};

type ThemeModeContextValue = {
  isDark: boolean;
  palette: ThemePalette;
  toggle: () => void;
};

const ThemeModeContext = createContext<ThemeModeContextValue>({
  isDark: false,
  palette: lightPalette,
  toggle: () => undefined,
});

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const value = useMemo(
    () => ({ isDark, palette: isDark ? darkPalette : lightPalette, toggle: () => setIsDark(previous => !previous) }),
    [isDark],
  );
  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}
