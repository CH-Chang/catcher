import { create } from 'zustand';

export type Theme = 'system' | 'light' | 'dark';

const key = 'catcher:theme';

export const useTheme = create<{ theme: Theme }>()(() => ({
  theme: (document.documentElement.dataset.theme as Theme | undefined) ?? 'system',
}));

export function setTheme(theme: Theme) {
  if (theme === 'system') {
    localStorage.removeItem(key);
    delete document.documentElement.dataset.theme;
  } else {
    localStorage.setItem(key, theme);
    document.documentElement.dataset.theme = theme;
  }
  useTheme.setState({ theme });
}
