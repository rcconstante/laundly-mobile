import { useLocale } from "../../shared/i18n/LocaleProvider";
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, Text, TextInput, View } from 'react-native';
import { HugeiconsIcon } from '@hugeicons/react-native';
import Tick02Icon from '@hugeicons/core-free-icons/Tick02Icon';
import ViewIcon from '@hugeicons/core-free-icons/ViewIcon';
import ViewOffIcon from '@hugeicons/core-free-icons/ViewOffIcon';
import { colors } from '../../theme';
import { FieldError, ShakeableField } from './FieldError';
import { styles, type AuthFormProps } from './formStyles';
import { useFormFocus } from './useFormFocus';
import { isValidEmail } from './validation';

const REMEMBERED_EMAIL_KEY = '@laundly/remembered-email';

export function LoginForm({ onContinue, scrollTo, onForgotPassword }: AuthFormProps & { onForgotPassword: () => void }) {
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const modifiedRef = useRef(false);
  const formOffsetYRef = useRef(0);
  const loginForm = useFormFocus<'email' | 'password'>();

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(REMEMBERED_EMAIL_KEY).then((savedEmail) => {
      if (active && !modifiedRef.current && savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  function handleLogin() {
    const fieldErrors: Partial<Record<'email' | 'password', string>> = {};
    if (!email.trim()) {
      fieldErrors.email = 'Please enter your email address.';
    } else if (!isValidEmail(email)) {
      fieldErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      fieldErrors.password = 'Please enter your password.';
    }

    if (loginForm.reportErrors(fieldErrors, ['email', 'password'], {
      scrollTo,
      containerOffsetY: formOffsetYRef.current,
    })) return;

    modifiedRef.current = true;
    void (rememberMe
      ? AsyncStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim())
      : AsyncStorage.removeItem(REMEMBERED_EMAIL_KEY)).catch(() => {});
    setPassword('');
    setShowPassword(false);
    onContinue();
  }

  return (
    <View style={styles.form} onLayout={(event) => { formOffsetYRef.current = event.nativeEvent.layout.y; }}>
      <ShakeableField
        shakeKey={loginForm.getShakeKey('email')}
        onLayout={loginForm.registerLayout('email')}
        style={styles.fieldGroup}
      >
        <Text style={styles.label}>{t("Email")}</Text>
        <View
          style={[
            styles.inputBox,
            loginForm.errors.email ? styles.inputBoxError : null,
          ]}
        >
          <TextInput
            ref={loginForm.registerInput('email')}
            accessibilityLabel={t("Email address")} autoComplete="email"
            value={email}
            onChangeText={(text) => {
              modifiedRef.current = true;
              setEmail(text);
              loginForm.clearError('email');
            }}
            placeholder={t("Email address")}
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => loginForm.focusInput('password')}
            style={styles.input}
          />
        </View>
        <FieldError message={loginForm.errors.email} />
      </ShakeableField>

      <ShakeableField
        shakeKey={loginForm.getShakeKey('password')}
        onLayout={loginForm.registerLayout('password')}
        style={styles.fieldGroup}
      >
        <Text style={styles.label}>{t("Password")}</Text>
        <View
          style={[
            styles.inputBox,
            loginForm.errors.password ? styles.inputBoxError : null,
          ]}
        >
          <TextInput
            ref={loginForm.registerInput('password')}
            accessibilityLabel={t("Password")} autoComplete="current-password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              loginForm.clearError('password');
            }}
            placeholder={t("Password")}
            placeholderTextColor={colors.muted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => void handleLogin()}
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showPassword ? t("Hide password") : t("Show password")}
            onPress={() => setShowPassword((prev) => !prev)}
            style={styles.eye}
          >
            <HugeiconsIcon
              icon={showPassword ? ViewIcon : ViewOffIcon}
              size={19}
              color={colors.muted}
              strokeWidth={1.8}
            />
          </Pressable>
        </View>
        <FieldError message={loginForm.errors.password} />
      </ShakeableField>
      <View style={styles.optionsRow}>
        <Pressable accessibilityRole="checkbox" accessibilityLabel={t("Remember email")} accessibilityState={{ checked: rememberMe }}
          onPress={() => {
            modifiedRef.current = true;
            if (rememberMe) void AsyncStorage.removeItem(REMEMBERED_EMAIL_KEY).catch(() => {});
            setRememberMe(!rememberMe);
          }} style={styles.rememberRow} hitSlop={8}>
          <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
            {rememberMe && <HugeiconsIcon icon={Tick02Icon} size={12} color={colors.white} strokeWidth={2.6} />}
          </View>
          <Text style={styles.rememberText}>{t("Remember me")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onForgotPassword} hitSlop={8}>
          <Text style={styles.forgotText}>{t("Forgot password?")}</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={handleLogin}
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
        <Text style={styles.primaryLabel}>{t("Log in")}</Text>
      </Pressable>
    </View>
  );
}
