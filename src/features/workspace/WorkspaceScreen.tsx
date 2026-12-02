import { useLocale } from "../../shared/i18n/LocaleProvider";
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandLogo } from '../../shared/brand/BrandLogo';
import { LaundryBackdrop } from '../../shared/brand/LaundryBackdrop';
import { brandName } from '../../shared/brand/brand';
import { colors } from '../../theme';
import { OwnerWorkspace } from '../owner/OwnerWorkspace';
import { ProfileScreen } from '../profile/ProfileScreen';
import { RoleWorkspace } from './RoleWorkspace';
import { roles, type Destination, type Role } from './roles';

export function WorkspaceScreen({ role, tab }: { role: Role; tab: Destination }) {
  const { t } = useLocale();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      {tab === 'profile' && <LaundryBackdrop />}
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { paddingBottom: Math.max(insets.bottom, 12) + 94 }]}>
        {tab === 'home' && <View style={styles.brand}>
          <BrandLogo markSize={36} />
          <Text style={styles.brandName}>{brandName}</Text>
          <Text style={styles.roleName}>{t(roles[role].label)}{" "}{t("workspace")}</Text>
        </View>}
        {role === 'owner' ? <OwnerWorkspace destination={tab} /> :
          tab === 'profile' ? <ProfileScreen role={role} /> : <RoleWorkspace role={role} destination={tab} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', paddingVertical: 4, gap: 10 },
  brandName: { color: colors.ink, fontSize: 17, fontFamily: 'Inter_700Bold' },
  roleName: { color: colors.muted, fontSize: 12, lineHeight: 16, fontFamily: 'Inter_600SemiBold' },
  page: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 16, paddingHorizontal: 18, gap: 14 },
});
