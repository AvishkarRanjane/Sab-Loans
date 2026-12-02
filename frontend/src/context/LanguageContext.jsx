import React, { createContext, useContext, useEffect, useState } from 'react';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../i18n/translations';

const LanguageContext = createContext(null);
const LANG_STORAGE_KEY = 'sab_loanss_lang';

export function LanguageProvider({ children }) {
  const [langCode, setLangCode] = useState(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return SUPPORTED_LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  const activeLanguage = SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    localStorage.setItem(LANG_STORAGE_KEY, langCode);
    document.documentElement.lang = langCode;
    document.documentElement.dir = activeLanguage.dir;
  }, [langCode, activeLanguage.dir]);

  const t = (key) => {
    const dict = TRANSLATIONS[langCode] || TRANSLATIONS.en;
    return dict[key] || TRANSLATIONS.en[key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        langCode,
        setLangCode,
        activeLanguage,
        languages: SUPPORTED_LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
