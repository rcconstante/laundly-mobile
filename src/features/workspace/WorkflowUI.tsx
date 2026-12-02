import { useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Action, ErrorText, Field } from '../../shared/ui/WorkspaceUI';
import { colors } from '../../theme';


export function Choices<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly { id: T; name: string }[]; value: string; onChange: (value: T) => void;
}) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
    {options.map(({ id, name }) => (
      <Pressable key={id} accessibilityRole="radio" aria-checked={value === id} onPress={() => onChange(id)}
        style={[styles.chip, value === id && styles.active]}>
        <Text style={styles.label}>{name}</Text>
      </Pressable>
    ))}
  </View>;
}

export function optionsFor<T extends string>(values: readonly T[]) {
  return values.map((id) => ({ id, name: id.charAt(0).toUpperCase() + id.slice(1) }));
}

type FormField = { id: string; label: string; mode?: 'text' | 'decimal' | 'tel'; initial?: string };
export function QuickForm({ fields, label, submit, children, reset = true }: {
  fields: FormField[]; label: string; submit: (values: Record<string, string>) => string | undefined;
  children?: React.ReactNode; reset?: boolean;
}) {
  const { t } = useLocale();
  const initial = () => Object.fromEntries(fields.map(({ id, initial }) => [id, initial ?? '']));
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  return <>
    {fields.map(({ id, label, mode }) => <Field key={id} label={label} inputMode={mode ?? 'text'} value={values[id]}
      onChangeText={(value) => { setValues({ ...values, [id]: value }); setSaved(false); }} />)}
    {children}
    <ErrorText message={error} />
    {saved && <Text accessibilityLiveRegion="polite" style={styles.success}>{t("Saved")}</Text>}
    <Action label={label} onPress={() => {
      const problem = submit(values);
      setError(problem ?? '');
      setSaved(!problem);
      if (!problem && reset) setValues(initial());
    }} />
  </>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, backgroundColor: colors.white },
  active: { backgroundColor: colors.paleBlue, borderColor: colors.blue },
  label: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  success: { color: colors.tealInk, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
