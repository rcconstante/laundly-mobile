import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';
import { websiteUrl } from '../brand/brand';
import { LegalWebModal, type LegalModalTarget } from './LegalWebModal';
import { useLocale } from '../i18n/LocaleProvider';

const pages: LegalModalTarget[] = [
  { title: 'Privacy Policy', url: websiteUrl + '/privacy' },
  { title: 'Terms and Conditions', url: websiteUrl + '/terms' },
];

const cookies = { title: 'Cookies', url: websiteUrl + '/cookies' };

export function LegalLinks({ includeCookies = false }: { includeCookies?: boolean }) {
  const { t } = useLocale();
  const [target, setTarget] = useState<LegalModalTarget | null>(null);

  return (
    <View style={styles.row}>
      {(includeCookies ? [...pages, cookies] : pages).map((page) => (
        <Pressable key={page.url} accessibilityRole="link" onPress={() => setTarget({ ...page, title: t(page.title) })} style={styles.item}>
          <Text style={styles.link}>{t(page.title)}</Text>
        </Pressable>
      ))}
      <LegalWebModal target={target} onClose={() => setTarget(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18 },
  item: { minHeight: 44, justifyContent: 'center' },
  link: { color: colors.blue, fontFamily: 'Inter_600SemiBold', fontSize: 12, textDecorationLine: 'underline' },
});
