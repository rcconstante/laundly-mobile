import { useState } from 'react';
import { countryCodes, countryName, currencies, defaultCurrency, type Preferences } from '../../entities/owner/regional';
import { Action, Copy, Field, ItemRow, Panel } from '../ui/WorkspaceUI';
import { Choices } from '../../features/workspace/WorkflowUI';
import { languages } from './messages';
import { useLocale } from './LocaleProvider';

export function PreferencesFields({ value, onChange }: { value: Preferences; onChange: (value: Preferences) => void }) {
  const { detected, t, locale } = useLocale();
  const [picker, setPicker] = useState<keyof Preferences>();
  const [countryFilter, setCountryFilter] = useState('');
  const language = languages.find(({ id }) => id === value.language)?.name ?? t('Use device language');
  const countries = [...new Set([value.country, detected.country, ...countryCodes])].map((id) => ({ id, name: countryName(id, locale) }))
    .sort((first, second) => first.name.localeCompare(second.name, locale))
    .filter(({ id, name }) => (name + ' ' + id).toLowerCase().includes(countryFilter.trim().toLowerCase()));

  function toggle(next: keyof Preferences) {
    setPicker(picker === next ? undefined : next);
    setCountryFilter('');
  }

  return <Panel title={t('Regional preferences')}>
    <Copy>{t('Country and currency start from your device or browser settings.')}</Copy>
    <ItemRow title={t('Country')} detail={countryName(value.country, locale)} value={t('Change')} action={() => toggle('country')} />
    {picker === 'country' && <>
      <Field label={t('Search countries')} value={countryFilter} onChangeText={setCountryFilter} />
      <Choices label={t('Country')} options={countries} value={value.country} onChange={(country) => {
        onChange({ ...value, country, currency: defaultCurrency(country) ?? value.currency });
        toggle('country');
      }} />
      {countries.length === 0 && <Copy>{t('No matches')}</Copy>}
    </>}
    <ItemRow title={t('Currency')} detail={value.currency} value={t('Change')} action={() => toggle('currency')} />
    {picker === 'currency' && <Choices label={t('Currency')} options={currencies.map((id) => ({ id, name: id }))} value={value.currency}
      onChange={(currency) => { onChange({ ...value, currency }); toggle('currency'); }} />}
    <ItemRow title={t('Language')} detail={language} value={t('Change')} action={() => toggle('language')} />
    {picker === 'language' && <Choices label={t('Language')} options={[{ id: 'auto', name: t('Use device language') }, ...languages]} value={value.language}
      onChange={(language) => { onChange({ ...value, language }); toggle('language'); }} />}
    {(value.country !== detected.country || value.currency !== detected.currency) &&
      <Action secondary label={t('Use detected region')} onPress={() => onChange({ ...detected, language: value.language })} />}
    <Copy>{t('Your currency is used when you create a new workspace. Existing workspaces keep their original currency.')}</Copy>
  </Panel>;
}
