import { useLocale, useMoney } from "../../shared/i18n/LocaleProvider";
import { getOps, getWorkspace } from '../../entities/owner/workspace';
import { MachinesDesk } from '../workspace/MachinesDesk';
import { BookingDesk } from '../workspace/BookingDesk';
import { InboxDesk } from '../workspace/RoleWorkspace';
import { BillingDesk, BranchSettings, Businesses, FinancesDesk, HelpDesk, InventoryDesk, StaffDesk } from './BusinessDesk';
import { ReportDesk } from './ReportDesk';
import Add01Icon from '@hugeicons/core-free-icons/Add01Icon';
import UserGroupIcon from '@hugeicons/core-free-icons/UserGroupIcon';
import Tag01Icon from '@hugeicons/core-free-icons/Tag01Icon';
import { HugeiconsIcon } from '@hugeicons/react-native';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getSales, isActiveLoad, type Branch } from '../../entities/owner/model';
import { Action, Copy, ErrorText, Heading, ItemRow, Panel, type WorkspaceIcon } from '../../shared/ui/WorkspaceUI';
import { colors } from '../../theme';
import { tabs, workspaceHref, type Destination } from '../workspace/roles';
import { ProfileScreen } from '../profile/ProfileScreen';
import { BranchScreen } from './BranchScreen';
import { Loads, NewLoad, OrderDesk } from './LoadScreens';
import { OperationsScreen } from './OperationsScreen';
import { useOwner } from './OwnerProvider';
import { OwnerMore } from './OwnerMore';

const shortcuts: { destination: Destination; title: string; icon: WorkspaceIcon }[] = [
  { destination: 'new-load', title: 'New load', icon: Add01Icon },
  { destination: 'machines', title: 'Machines', icon: tabs.machines.icon },
  { destination: 'orders', title: 'Orders', icon: tabs.orders.icon },
  { destination: 'customers', title: 'Customers', icon: UserGroupIcon },
  { destination: 'pricing', title: 'Pricing', icon: Tag01Icon },
  { destination: 'reports', title: 'Reports', icon: tabs.reports.icon },
];

function open(destination: Destination) {
  router.replace(workspaceHref('owner', destination));
}

function Dashboard({ branch }: { branch: Branch }) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const sales = getSales(branch.loads);
  const active = branch.loads.filter(isActiveLoad);
  const ops = getOps(branch);
  return <>
    <Heading title={t("Owner dashboard")} detail={t("Track sales and keep loads moving.")} />
    <Pressable accessibilityRole="button" accessibilityLabel={t("View today's sales report")}
      onPress={() => open('reports')} style={styles.sales}>
      <View style={styles.salesTop}>
        <Text style={styles.salesLabel}>{t("Today’s sales")}</Text>
        <HugeiconsIcon icon={tabs.reports.icon} color={colors.white} size={23} />
      </View>
      <Text style={styles.salesValue}>{money(sales.today)}</Text>
      <Text style={styles.salesDetail}>{sales.paidToday} {sales.paidToday === 1 ? t("payment") : t("payments")}{" "}{t("recorded today")}</Text>
    </Pressable>
    <View style={styles.grid}>
      {shortcuts.map(({ destination, title, icon }) => (
        <Pressable key={destination} accessibilityRole="button" onPress={() => open(destination)}
          style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
          <View style={styles.tileIcon}><HugeiconsIcon icon={icon} color={colors.blue} size={22} /></View>
          <Text style={styles.tileTitle}>{title}</Text>
        </Pressable>
      ))}
    </View>
    <Panel title={t("Branch overview")}>
      <ItemRow title={t("Machines in service")} value={String(branch.machines.filter((item) => item.available).length)} action={() => open('machines')} />
      <ItemRow title={t("Outstanding payments")} value={money(sales.pending)} action={() => open('reports')} />
      <ItemRow title={t("Booking requests")} value={String(ops.bookings.filter((item) => item.status === 'requested').length)} action={() => open('book')} />
      <ItemRow title={t("Low-stock supplies")} value={String(ops.stock.filter((item) => item.onHand <= item.minimum).length)} action={() => open('inventory')} />
      <ItemRow title={t("Unread messages")} value={String(ops.messages.filter((item) => !item.readBy.includes('owner')).length)} action={() => open('inbox')} />
    </Panel>
    <Panel title={t("Setup checklist")}>
      <ItemRow title={t("Add a service")} value={t(branch.services.length ? 'Done' : 'Start')} action={() => open('pricing')} />
      <ItemRow title={t("Register a customer")} value={t(branch.customers.length ? 'Done' : 'Start')} action={() => open('customers')} />
      <ItemRow title={t("Configure operating hours")} value={t(ops.hours ? 'Done' : 'Start')} action={() => open('settings')} />
    </Panel>
    <Panel title={t("Active loads ({length})", { length: active.length })}>
      <Loads branch={branch} loads={active.slice(0, 5)} />
      {!!active.length && <Action secondary label={t("View orders")} onPress={() => open('orders')} />}
    </Panel>
  </>;
}

export function OwnerWorkspace({ destination }: { destination: Destination }) {
  const { t } = useLocale();
  const { ready, error, retry, state } = useOwner();
  const branch = state.branches.find((item) => item.id === state.activeBranchId);
  if (!ready) return error
    ? <Panel title={t("Branch data")}><ErrorText message={error} /><Action label={t("Try again")} onPress={retry} /></Panel>
    : <Copy>{t("Loading branches…")}</Copy>;

  const workspace = getWorkspace(state);
  let screen;
  if (destination === 'more') {
    screen = <OwnerMore branch={branch} open={open} />;
  } else if (destination === 'profile') {
    screen = <ProfileScreen role="owner" />;
  } else if (destination === 'shops') {
    screen = <Businesses onSelect={() => open('home')} />;
  } else if (destination === 'billing') {
    screen = <BillingDesk onWorkspaces={() => open('shops')} />;
  } else if (destination === 'help') {
    screen = <HelpDesk />;
  } else if (!branch || destination === 'branches') {
    screen = <BranchScreen automatic={destination === 'home'} onDone={() => open('home')} onBusinesses={() => open('shops')} />;
  } else {
    switch (destination) {
      case 'home': screen = <Dashboard branch={branch} />; break;
      case 'customers':
      case 'pricing': screen = <OperationsScreen branch={branch} section={destination} />; break;
      case 'machines': screen = <MachinesDesk branch={branch} role='owner' />; break;
      case 'new-load': screen = <NewLoad branch={branch} onCustomers={() => open('customers')}
        onPricing={() => open('pricing')} onDone={() => open('orders')} />; break;
      case 'orders': screen = <OrderDesk branch={branch} onNew={() => open('new-load')}
        onCustomers={() => open('customers')} onPricing={() => open('pricing')} />; break;
      case 'reports': screen = <ReportDesk current={branch} branches={state.branches.filter((item) => item.businessId === workspace.activeBusinessId)} />; break;
      case 'book': screen = <BookingDesk branch={branch} role="owner" />; break;
      case 'inbox': screen = <InboxDesk branch={branch} role="owner" />; break;
      case 'staff': screen = <StaffDesk branch={branch} />; break;
      case 'finances': screen = <FinancesDesk branch={branch} role="owner" />; break;
      case 'inventory': screen = <InventoryDesk branch={branch} />; break;
      case 'settings': screen = <BranchSettings branch={branch} />; break;
      default: screen = <OwnerMore branch={branch} open={open} />;
    }
  }

  return <>
    {error ? <Panel title={t("Saving changes")}><ErrorText message={error} /><Action label={t("Retry save")} onPress={retry} /></Panel> : null}
    {branch && destination === 'home' && <Pressable accessibilityRole="button"
      accessibilityLabel={t("Switch branch, current branch {name}", { name: branch.name })} onPress={() => open('branches')} style={styles.branch}>
      <View style={styles.branchDot} />
      <Text numberOfLines={1} style={styles.branchText}>{branch.name}</Text>
      <Text style={styles.branchLink}>{t("Switch")}</Text>
    </Pressable>}
    {screen}
  </>;
}

const styles = StyleSheet.create({
  branch: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, maxWidth: '100%',
    gap: 8, paddingHorizontal: 12, borderRadius: 23, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  branchDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.tealInk },
  branchText: { color: colors.ink, fontFamily: 'Inter_700Bold', flexShrink: 1, fontSize: 13 },
  branchLink: { color: colors.blue, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  sales: { borderRadius: 22, padding: 18, backgroundColor: colors.blue, gap: 8 },
  salesTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  salesLabel: { color: colors.white, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  salesValue: { color: colors.white, fontFamily: 'Inter_700Bold', fontSize: 34 },
  salesDetail: { color: '#E9F0FF', fontFamily: 'Inter_400Regular', fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  tile: { width: '32%', minHeight: 83, borderRadius: 16, borderWidth: 1, borderColor: colors.line,
    padding: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, gap: 6 },
  tilePressed: { backgroundColor: colors.paleBlue },
  tileIcon: { width: 36, height: 36, backgroundColor: colors.paleBlue, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center' },
  tileTitle: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12, textAlign: 'center' },
});
