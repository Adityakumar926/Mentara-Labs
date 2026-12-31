import { useState, useEffect } from 'react';

export default function useIsLightTheme() {
  const [isLight, setIsLight] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('light')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const syncTheme = () => {
      setIsLight(document.documentElement.classList.contains('light'));
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });
    return () => observer.disconnect();
  }, []);

  return isLight;
}
