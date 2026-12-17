import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { STRINGS, type Lang, type UiStrings } from '@/constants/uzhavu-i18n';

interface LanguageValue {
  lang: Lang;
  /** UI strings for the current language. */
  t: UiStrings;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageValue | null>(null);

/** Holds the Tamil / English choice for the whole screen. Tamil is the default. */
export function LanguageProvider({ children, initial = 'ta' }: { children: React.ReactNode; initial?: Lang }) {
  const [lang, setLang] = useState<Lang>(initial);
  const toggleLang = useCallback(() => setLang((l) => (l === 'ta' ? 'en' : 'ta')), []);
  const value = useMemo(() => ({ lang, t: STRINGS[lang], setLang, toggleLang }), [lang, toggleLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return ctx;
}
