import type { ReactNode } from 'react';
import Cancel01Icon from '@hugeicons/core-free-icons/Cancel01Icon';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme';
import { useLocale } from '../i18n/LocaleProvider';
import { Heading } from './WorkspaceUI';

export function WorkspaceModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLocale();
  const insets = useSafeAreaInsets();

  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.backdrop, {
      paddingTop: Math.max(16, insets.top), paddingBottom: Math.max(16, insets.bottom),
    }]}>
      <View role="dialog" aria-label={title} aria-modal accessibilityViewIsModal style={styles.sheet}>
        <View style={styles.header}>
          <View style={styles.title}><Heading title={title} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Close')} onPress={onClose} style={styles.close}>
            <HugeiconsIcon icon={Cancel01Icon} size={20} color={colors.ink} strokeWidth={2} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', paddingHorizontal: 16, backgroundColor: '#091b3d80' },
  sheet: { width: '100%', maxWidth: 540, maxHeight: '100%', alignSelf: 'center', backgroundColor: colors.canvas,
    borderRadius: 24, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20, paddingBottom: 10 },
  title: { flex: 1 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingTop: 4, gap: 14 },
});
