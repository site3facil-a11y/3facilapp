import React, { createContext, useContext, useEffect, useState } from 'react';

export type ViewportMode = 'mobile' | 'desktop';
export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = '3facil_theme_mode';

interface ViewportContextValue {
  mode: ViewportMode;
  setMode: (mode: ViewportMode) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  isRealMobileScreen: boolean;
  /** Verdadeiro quando o app deve renderizar no layout compacto de celular */
  isMobileLayout: boolean;
}

const ViewportContext = createContext<ViewportContextValue | null>(null);

export function ViewportProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ViewportMode>('mobile');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [isRealMobileScreen, setIsRealMobileScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const onResize = () => {
      setIsRealMobileScreen(window.innerWidth < 1024);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const isMobileLayout = isRealMobileScreen || mode === 'mobile';

  return (
    <ViewportContext.Provider
      value={{
        mode,
        setMode,
        theme,
        toggleTheme,
        isRealMobileScreen,
        isMobileLayout,
      }}
    >
      {children}
    </ViewportContext.Provider>
  );
}

export function useViewport(): ViewportContextValue {
  const ctx = useContext(ViewportContext);
  if (!ctx) {
    throw new Error('useViewport deve ser usado dentro de ViewportProvider');
  }
  return ctx;
}
