import { getOps, getWorkspace, selectedBranch } from '../../entities/owner/workspace';
import { useOwner } from '../owner/OwnerProvider';
import { QuickForm } from '../workspace/WorkflowUI';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { websiteUrl } from '../../shared/brand/brand';
import { LegalLinks } from '../../shared/legal/LegalLinks';
import { Action, Copy, ErrorText, Field, Heading, Panel } from '../../shared/ui/WorkspaceUI';
import { colors } from '../../theme';
import { countryName, type Preferences } from '../../entities/owner/regional';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { PreferencesFields } from '../../shared/i18n/PreferencesFields';
import { isValidEmail } from '../auth/validation';
import { roleOptions, roles, workspaceHref, type Role } from '../workspace/roles';
import { ProfileArtwork, ProfileSetting } from './ProfileSetting';

type Profile = { name: string; email: string; notifications: boolean };

const version = Constants.expoConfig?.version ?? '1.0.0';

export function ProfileScreen({ role, embedded = false }: { role: Role; embedded?: boolean }) {
  const key = 'laundly.profile.' + role;
  const { state, commit } = useOwner();
  const { preferences, locale, t } = useLocale();
  const workspace = getWorkspace(state);
  const branch = selectedBranch(state, role);
  const [profile, setProfile] = useState<Profile>({ name: roles[role].label + ' demo', email: '', notifications: false });
  const [draft, setDraft] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signOut, setSignOut] = useState(false);
  const [regional, setRegional] = useState<Preferences>();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then((value) => {
      if (!active || !value) return;
      const parsed = JSON.parse(value) as Partial<Profile>;
      if (typeof parsed.name !== 'string' || typeof parsed.email !== 'string' || typeof parsed.notifications !== 'boolean') {
        throw new Error('Invalid profile');
      }
      setProfile({ name: parsed.name, email: parsed.email, notifications: parsed.notifications });
    }).catch(() => { if (active) setError('Could not read the saved profile.'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [key]);

  async function save(next: Profile) {
    if (busy || !ready) return;
    setBusy(true);
    setError('');
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      setProfile(next);
      setDraft(null);
    } catch {
      setError('Could not save the profile. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function saveDetails() {
    if (!draft) return;
    const name = draft.name.trim();
    const email = draft.email.trim();
    if (!name || (email && !isValidEmail(email))) {
      setError('Enter a name and a valid email address, or leave the email blank.');
      return;
    }
    void save({ ...draft, name, email });
  }

  return (
    <>
      {!embedded && <Heading title={t("Profile")} />}
      <View style={styles.profileHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("Open profile editor")}
          disabled={!ready || busy} onPress={() => setDraft(profile)} style={styles.avatar}>
          <ProfileArtwork name="account" size={50} />
        </Pressable>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{profile.name}</Text>
          <Copy>{profile.email || t(roles[role].label) + t(" workspace")}</Copy>
          <Pressable accessibilityRole="button" disabled={!ready || busy} onPress={() => setDraft(profile)} style={styles.edit}>
            <Text style={styles.link}>{t("Edit profile")}</Text>
          </Pressable>
        </View>
        <Text numberOfLines={1} style={styles.badge}>{t(roles[role].label)}</Text>
      </View>
      <ErrorText message={error} />
      {draft && (
        <Panel title={t("Edit profile details")}>
          <Field label={t("Display name")} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} maxLength={80} />
          <Field label={t("Profile email")} value={draft.email} onChangeText={(email) => setDraft({ ...draft, email })}
            autoCapitalize="none" keyboardType="email-address" maxLength={150} />
          <Action label={t("Save profile")} disabled={busy} onPress={saveDetails} />
          <Action label={t("Cancel")} secondary disabled={busy} onPress={() => { setDraft(null); setError(''); }} />
        </Panel>
      )}

      <Panel title={t("Switch profile")}>
        <View accessibilityRole="radiogroup" accessibilityLabel={t("Switch profile")} style={styles.roles}>
          {roleOptions.map((choice) => (
            <Pressable key={choice} accessibilityRole="radio" accessibilityLabel={t(roles[choice].label)}
              aria-checked={role === choice} disabled={busy} style={[styles.role, role === choice && styles.selected]}
              onPress={() => { if (choice !== role) router.replace(workspaceHref(choice, 'profile')); }}>
              <Text style={[styles.roleText, role === choice && styles.link]}>{t(roles[choice].label)}</Text>
            </Pressable>
          ))}
        </View>
      </Panel>

      <ProfileSetting icon="preferences" title={t("Laundry updates")} detail={t("Notification preference saved on this device")}
        control={<Switch accessibilityLabel={t("Laundry updates")} value={profile.notifications} disabled={busy || !ready || !!draft}
          onValueChange={(notifications) => { void save({ ...profile, notifications }); }} />} />
      {role !== 'owner' && <Panel title={t("Workspace membership")}>
        <Copy>{branch?.name ?? t("No branch connected")}</Copy>
        {branch?.address && <Copy>{branch.address}</Copy>}
        <Action secondary label={t("Join or switch branch")} onPress={() => router.replace(workspaceHref(role, 'shops'))} />
      </Panel>}
      {role === 'client' && <Panel title={t("Saved addresses")}>
        <QuickForm label={t("Save address")} fields={[{ id: 'address', label: t("Delivery address") }]}
          submit={({ address }) => commit({ type: 'workspace.address', address })} />
        {(workspace.addresses ?? []).map((address) => <View key={address} style={styles.address}>
          <Copy>{address}</Copy>
          <Action secondary label={t("Remove address")} onPress={() => setError(commit({ type: 'workspace.address', address, remove: true }) ?? '')} />
        </View>)}
      </Panel>}
      {role === 'rider' && <Panel title={t("Delivery preferences")}>
        <Copy>{workspace.riderAvailable ? t("Available") : t("Unavailable")}</Copy>
        <Switch accessibilityLabel={t("Available for delivery")} value={workspace.riderAvailable} onValueChange={(available) =>
          setError(commit({ type: 'workspace.availability', available }) ?? '')} />
        {branch && <Copy>{getOps(branch).deliveries.filter((item) => item.status === 'delivered').length}{" "}{t("completed deliveries")}</Copy>}
      </Panel>}
      {!embedded && <Action secondary label={t("Help and support")} onPress={() => router.replace(workspaceHref(role, 'help'))} />}
      <ProfileSetting icon="language" title={t('Regional preferences')} detail={countryName(preferences.country, locale) + ' · ' + preferences.currency}>
        {regional ? <>
          <PreferencesFields value={regional} onChange={setRegional} />
          <Action label={t('Save regional preferences')} onPress={() => {
            const problem = commit({ type: 'workspace.preferences', preferences: regional });
            setError(problem ?? '');
            if (!problem) setRegional(undefined);
          }} />
          <Action secondary label={t('Cancel')} onPress={() => setRegional(undefined)} />
        </> : <Action secondary label={t('Edit regional preferences')} onPress={() => setRegional(preferences)} />}
      </ProfileSetting>
      {!embedded && <AboutApp />}
      {signOut ? (
        <Panel title={t("Sign out")}>
          <Copy>{t("Return to the welcome screen? Your local settings and branch records will remain available.")}</Copy>
          <Action label={t("Confirm sign out")} disabled={busy} onPress={() => router.dismissTo('/')} />
          <Action label={t("Cancel sign out")} secondary onPress={() => setSignOut(false)} />
        </Panel>
      ) : <Action label={t("Sign out")} secondary onPress={() => setSignOut(true)} />}
    </>
  );
}

export function AboutApp() {
  const { t } = useLocale();
  const [error, setError] = useState('');
  return <ProfileSetting icon="about" title={t('About LabaPilot')} detail={t('Version {version} · Legal and privacy', { version })}>
    <Pressable accessibilityRole="link" onPress={() => {
      setError('');
      Linking.openURL(websiteUrl).catch(() => setError('Could not open the LabaPilot website.'));
    }} style={styles.website}>
      <Text style={styles.link}>{t('Visit LabaPilot website')}</Text>
    </Pressable>
    <ErrorText message={error} />
    <LegalLinks includeCookies />
  </ProfileSetting>;
}

const styles = StyleSheet.create({
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  avatar: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.line },
  profileInfo: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 19 },
  edit: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { color: colors.blue, fontFamily: 'Inter_700Bold', fontSize: 13 },
  badge: { color: colors.blue, fontFamily: 'Inter_600SemiBold', fontSize: 12, maxWidth: '28%',
    backgroundColor: colors.paleBlue, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, overflow: 'hidden' },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  role: { flexGrow: 1, minWidth: 75, minHeight: 44, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center',
    borderColor: colors.line, borderWidth: 1, borderRadius: 22 },
  selected: { backgroundColor: colors.paleBlue, borderColor: '#B7CBFF' },
  roleText: { color: colors.muted, fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'center' },
  address: { gap: 5 },
  website: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
});
