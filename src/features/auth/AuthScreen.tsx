import { useLocale } from "../../shared/i18n/LocaleProvider";
import ArrowLeft01Icon from '@hugeicons/core-free-icons/ArrowLeft01Icon';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../../shared/brand/BrandLogo';
import { brandName } from '../../shared/brand/brand';
import { LegalLinks } from '../../shared/legal/LegalLinks';
import { colors } from '../../theme';
import { getWorkspace } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Field, Panel } from '../../shared/ui/WorkspaceUI';
import { useOwner } from '../owner/OwnerProvider';
import { isRole, workspaceHref } from '../workspace/roles';
import { LoginForm } from './LoginForm';
import { SignUpForm } from './SignUpForm';
import { FirstLogin } from './FirstLogin';

const authOptions = [
  { mode: 'login', label: 'Log in', pathname: '/login' },
  { mode: 'signup', label: 'Sign up', pathname: '/signup' },
] as const;

export function AuthScreen({ mode }: { mode: 'login' | 'signup' }) {
  const { t } = useLocale();
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const role = roleParam && isRole(roleParam) ? roleParam : 'client';
  const { state, ready } = useOwner();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [onboarding, setOnboarding] = useState(false);
  const formProps = {
    onContinue: () => {
      if (!ready) setError('Branch data is still loading.');
      else if (getWorkspace(state).onboarded?.includes(role)) router.replace(workspaceHref(role));
      else setOnboarding(true);
    },
    scrollTo: (y: number) => scroll.current?.scrollTo({ y, animated: true }),
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Go back")} onPress={() => router.dismissTo('/')}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <HugeiconsIcon icon={ArrowLeft01Icon} size={20} color={colors.ink} strokeWidth={2} />
          </Pressable>

          <View style={styles.hero}>
            <BrandLogo markSize={64} />
            <Text accessibilityRole="header" style={styles.title}>{t("Get started now")}</Text>
            <Text style={styles.subtitle}>{t("Create an account or log in to")}{" "}{brandName}.</Text>
          </View>

          <View accessibilityRole="tablist" accessibilityLabel={t("Account access")} style={styles.switcher}>
            {authOptions.map((option) => {
              const selected = option.mode === mode;
              return (
                <Pressable key={option.mode} accessibilityRole="tab" aria-selected={selected}
                  onPress={() => { if (!selected) router.replace({ pathname: option.pathname, params: { role } }); }}
                  style={[styles.option, selected && styles.selectedOption]}>
                  <Text style={[styles.optionLabel, selected && styles.selectedLabel]}>{t(option.label)}</Text>
                </Pressable>
              );
            })}
          </View>

          {mode === 'signup' && verifying ? <Panel title={t("Verify your email")}>
            <Copy>{t("Preview code: 123456. This form does not send email.")}</Copy>
            <Field label={t("Email verification code")} value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" />
            <ErrorText message={error} />
            <Action label={t("Verify and continue")} onPress={() => {
              if (code === '123456') formProps.onContinue();
              else setError('Enter the six digits from the preview code.');
            }} />
            <Action secondary label={t("Back to registration")} onPress={() => { setVerifying(false); setCode(''); setError(''); }} />
          </Panel> : mode === 'signup' ? <SignUpForm {...formProps} onContinue={() => setVerifying(true)} /> : (
            <LoginForm {...formProps} onForgotPassword={() => router.push({ pathname: '/forgot-password', params: { role } })} />
          )}
          {!verifying && <ErrorText message={error} />}

          <View style={styles.footer}><LegalLinks /></View>
        </ScrollView>
      </KeyboardAvoidingView>
      {onboarding && <FirstLogin key={role} role={role} onBack={() => setOnboarding(false)} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 12, width: '100%', maxWidth: 480, alignSelf: 'center' },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.canvas,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  pressed: { opacity: 0.75 },
  hero: { alignItems: 'center', gap: 10, marginTop: 10, marginBottom: 24 },
  title: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 37,
    letterSpacing: -1.1, textAlign: 'center', marginTop: 4 },
  subtitle: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center' },
  switcher: { flexDirection: 'row', backgroundColor: '#EFF3F9', padding: 4, borderRadius: 13, gap: 4, marginBottom: 22 },
  option: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 44, borderRadius: 10 },
  selectedOption: { backgroundColor: colors.white, boxShadow: '0px 1px 4px rgba(8, 24, 67, 0.10)' },
  optionLabel: { color: colors.muted, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  selectedLabel: { color: colors.ink },
  footer: { paddingTop: 24, marginTop: 'auto' },
});
