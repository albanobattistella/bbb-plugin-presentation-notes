import * as React from 'react';
export type Theme = 'light' | 'dark';
const readTheme = (): Theme => document.documentElement.dataset.bbbTheme === 'dark' ? 'dark' : 'light';
export const useTheme = (): Theme => {
  const [theme, setTheme] = React.useState<Theme>(readTheme);
  React.useEffect(() => {
    const update = () => setTheme(readTheme());
    const eventUpdate = (event: Event) => setTheme((event as CustomEvent<{ enabled: boolean }>).detail?.enabled ? 'dark' : 'light');
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bbb-theme'] });
    window.addEventListener('darkmodechange', eventUpdate);
    return () => { observer.disconnect(); window.removeEventListener('darkmodechange', eventUpdate); };
  }, []);
  return theme;
};
