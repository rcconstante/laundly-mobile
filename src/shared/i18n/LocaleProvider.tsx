import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { availableLanguages, translate, type MessageValues } from './messages';
import { useLocales } from 'expo-localization';
import { defaultPreferences, displayLanguage, moneyFormatter, preferenceDefaults, type Currency, type Preferences } from '../../entities/owner/regional';
import { getWorkspace } from '../../entities/owner/workspace';
import { useOwner } from '../../features/owner/OwnerProvider';

type LocaleContextValue = {
  preferences: Preferences;
  detected: Preferences;
  locale: string;
  t: (message: string, values?: MessageValues) => string;
};

const LocaleContext = createContext<LocaleContextValue>({
  preferences: defaultPreferences, detected: defaultPreferences, locale: 'en-PH', t: (message, values) => translate('en', message, values),
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const device = useLocales()[0];
  const { state } = useOwner();
  const detected = preferenceDefaults(device?.languageTag ?? '', device?.regionCode, device?.currencyCode);
  const preferences = getWorkspace(state).preferences ?? detected;
  const language = displayLanguage(preferences.language, device?.languageTag ?? '', availableLanguages);
  const locale = language + '-' + preferences.country;
  return <LocaleContext.Provider value={{ preferences, detected, locale, t: (message, values) => translate(language, message, values) }}>
    {children}
  </LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function useMoney(currency?: Currency) {
  const { locale } = useLocale();
  return useMemo(() => moneyFormatter(currency, locale), [currency, locale]);
}
