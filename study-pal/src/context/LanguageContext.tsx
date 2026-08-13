import React, { createContext, useContext, useState, useEffect } from 'react';
import { getTranslation, TranslationKeys } from '../utils/translations';
import { UserProfile } from '../types';

interface LanguageContextType {
  currentLanguage: string;
  setLanguage: (lang: string) => void;
  t: (key: keyof TranslationKeys) => string;
  translations: TranslationKeys;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_STORAGE_KEY = 'study_pal_preferred_language';

export const LanguageProvider: React.FC<{
  children: React.ReactNode;
  userProfile: UserProfile | null;
  onUpdateProfile?: (updated: UserProfile) => void;
}> = ({ children, userProfile, onUpdateProfile }) => {
  const [currentLanguage, setCurrentLanguage] = useState<string>(() => {
    if (userProfile?.preferredLanguage) {
      return userProfile.preferredLanguage;
    }
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved || 'English';
  });

  // Keep state synced if user profile language changes externally
  useEffect(() => {
    if (userProfile?.preferredLanguage && userProfile.preferredLanguage !== currentLanguage) {
      setCurrentLanguage(userProfile.preferredLanguage);
    }
  }, [userProfile?.preferredLanguage]);

  const handleSetLanguage = (newLang: string) => {
    setCurrentLanguage(newLang);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);

    if (userProfile && onUpdateProfile) {
      if (userProfile.preferredLanguage !== newLang) {
        onUpdateProfile({
          ...userProfile,
          preferredLanguage: newLang,
        });
      }
    }
  };

  const translations = getTranslation(currentLanguage);

  const t = (key: keyof TranslationKeys): string => {
    return translations[key] || getTranslation('English')[key] || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        setLanguage: handleSetLanguage,
        t,
        translations,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback if rendered outside provider
    const fallbackLang = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'English';
    const translations = getTranslation(fallbackLang);
    return {
      currentLanguage: fallbackLang,
      setLanguage: () => {},
      t: (key: keyof TranslationKeys) => translations[key] || key,
      translations,
    };
  }
  return context;
};
