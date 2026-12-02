import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { useLocale, useMoney } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { balanceFor, isActiveLoad, type Branch } from '../../entities/owner/model';
import { getOps, getWorkspace, memberFor, selectedBranch, type BranchRole, type WorkspaceRole } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Field, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { FinancesDesk, HelpDesk } from '../owner/BusinessDesk';
import { Loads, NewLoad, OrderDesk } from '../owner/LoadScreens';
import { OperationsScreen } from '../owner/OperationsScreen';
import { useOwner } from '../owner/OwnerProvider';
import { BookingDesk } from './BookingDesk';
import { MachinesDesk } from './MachinesDesk';
import { PhotoField, ScanClaim, NativeScan } from './ProofTools';
import { DeliveryDesk } from './DeliveryDesk';
import { roles, workspaceHref, type Destination } from './roles';
import { Choices, QuickForm } from './WorkflowUI';
import { useBranchActions } from './useBranchActions';

function navigate(role: BranchRole, destination?: Destination) {
  router.replace(workspaceHref(role, destination));
}

export function JoinShop({ role }: { role: BranchRole }) {
  const { t } = useLocale();
  const { state, commit } = useOwner();
  const workspace = getWorkspace(state);
  const branches = state.branches.filter((branch) =>
    memberFor(state, branch, role));
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  return <>
    <Heading title={role === 'client' ? t("Your laundry shops") : t("Join a branch")}
      detail={role === 'client' ? t("Connect with a laundry shop using its invitation code.") : t("Use the private invitation for your role.")} />
    {!!branches.length && <Panel title={t("Connected branches")}>
      {branches.map((branch) => <ItemRow key={branch.id} title={branch.name} detail={branch.address}
        value={workspace.selection[role] === branch.id ? 'Current' : 'Switch'} action={() => {
          const problem = commit({ type: 'workspace.select', role, branchId: branch.id });
          if (problem) setError(problem); else navigate(role);
        }} />)}
    </Panel>}
    <Panel title={t("Invitation")}>
      <Field label={t("Invitation code")} value={code} onChangeText={setCode} autoCapitalize="characters" />
      {Platform.OS !== 'web' && <Action secondary label={scanning ? t("Close scanner") : t("Scan invitation QR")} onPress={() => setScanning(!scanning)} />}
      {scanning && <NativeScan onResult={(result) => { setScanning(false); setCode(result); }} />}
      <ErrorText message={error} />
      <Action label={t("Join shop")} onPress={() => {
        const problem = commit({ type: 'workspace.join', role, code });
        if (problem) setError(problem); else navigate(role);
      }} />
      <Copy>{t("Only invitations created in this local preview can be used here.")}</Copy>
    </Panel>
  </>;
}

export function InboxDesk({ branch, role }: { branch: Branch; role: WorkspaceRole }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { run } = useBranchActions(role, branch.id);
  const ops = getOps(branch);
  const [orderId, selectOrder] = useState('');
  const [message, setMessage] = useState('');
  const [photo, setPhoto] = useState<string>();
  const [error, setError] = useState('');
  const visibleOrders = role === 'client' ? branch.loads.filter((load) => ops.bookings.some((booking) => booking.loadId === load.id)) : branch.loads;
  const messages = ops.messages.filter((item) => (item.orderId ?? '') === orderId);
  const unread = messages.filter((item) => !item.readBy.includes(role)).length;
  return <>
    <Heading title={t("Inbox")} detail={branch.name} />
    <Panel title={t("Conversations")}>
      <Choices label={t("Conversation")} options={[{ id: '', name: t("Shop chat") }, ...visibleOrders.map((load) => ({ id: load.id, name: 'Load #' + load.number }))]}
        value={orderId} onChange={selectOrder} />
      <Copy>{unread ? unread + t(" unread") : t("You’re caught up")}</Copy>
      {unread > 0 && <Action secondary label={t("Mark as read")} onPress={() => setError(run({ type: 'message.read' }) ?? '')} />}
      {messages.length ? messages.map((item) => <View key={item.id}>
        <ItemRow title={item.role === role ? t("You") : t(roles[item.role].label)} detail={item.body + ' · ' + labelDate(item.at)} />
        {item.photo && <Image source={{ uri: item.photo }} style={{ width: '100%', height: 152, borderRadius: 10 }} contentFit="cover" accessibilityLabel={t("Message attachment")} />}
      </View>) : <Copy>{t("No messages in this conversation. Send a message below.")}</Copy>}
      {role !== 'client' && <Choices label={t("Quick replies")} options={['Laundry received', 'Ready for pickup', 'We’ll confirm shortly'].map((name) => ({ id: name, name }))}
        value={message} onChange={setMessage} />}
      <Field label={t("Message")} multiline value={message} onChangeText={setMessage} />
      <PhotoField photo={photo} onChange={setPhoto} />
      <ErrorText message={error} />
      <Action label={t("Send message")} onPress={() => {
        const problem = run({ type: 'message.send', body: message, orderId: orderId || undefined, photo });
        setError(problem ?? '');
        if (!problem) { setMessage(''); setPhoto(undefined); }
      }} />
    </Panel>
    {role === 'owner' && <Panel title={t("Shop announcements")}>
      <QuickForm label={t("Publish announcement")} fields={[{ id: 'body', label: t("Announcement") }]}
        submit={({ body }) => run({ type: 'announcement.add', body })} />
      {ops.announcements.map((item) => <ItemRow key={item.id} title={item.body} detail={labelDate(item.at)} />)}
    </Panel>}
  </>;
}

function IncidentForm({ branch }: { branch: Branch }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { run } = useBranchActions('attendant', branch.id);
  const [loadId, setLoad] = useState('');
  const [photo, setPhoto] = useState<string>();
  if (!branch.loads.length) return null;
  return <Panel title={t("Damage or missing item report")}>
    <Choices label={t("Affected load")} options={branch.loads.map((load) => ({ id: load.id, name: 'Load #' + load.number }))}
      value={loadId} onChange={setLoad} />
    <PhotoField photo={photo} onChange={setPhoto} />
    <QuickForm label={t("Save issue")} fields={[{ id: 'note', label: t("Describe the incident") }]}
      submit={({ note }) => {
        const problem = run({ type: 'incident.add', loadId, note, photo });
        if (!problem) setPhoto(undefined);
        return problem;
      }} />
    {getOps(branch).incidents.map((item) => <ItemRow key={item.id} title={item.note} detail={labelDate(item.at)} />)}
  </Panel>;
}

function ClientWorkspace({ branch, destination }: { branch: Branch; destination: Destination }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const money = useMoney(branch.region?.currency);
  const ops = getOps(branch);
  const orders = branch.loads.filter((load) => ops.bookings.some((booking) => booking.loadId === load.id));
  if (destination === 'book') return <BookingDesk branch={branch} role="client" />;
  if (destination === 'inbox') return <InboxDesk branch={branch} role="client" />;
  if (destination === 'orders') return <>
    <Heading title={t("Your laundry orders")} detail={branch.name} />
    <Panel title={t("In progress")}><Loads branch={branch} role="client" loads={orders.filter(isActiveLoad)} /></Panel>
    <Panel title={t("Order history")}><Loads branch={branch} role="client" loads={orders.filter((item) => !isActiveLoad(item))} /></Panel>
    <Action secondary label={t("Book another pickup")} onPress={() => navigate('client', 'book')} />
  </>;
  return <>
    <Heading title={t("Laundry at a glance")} detail={branch.name + (ops.hours ? ' · ' + ops.hours : '')} />
    <Panel title={t("Your connected shop")}>
      <Copy>{branch.address || t("No address published")}{ops.contact ? ' · ' + ops.contact : ''}</Copy>
      <ItemRow title={t("Active orders")} value={String(orders.filter(isActiveLoad).length)} action={() => navigate('client', 'orders')} />
      <ItemRow title={t("Outstanding balance")} value={money(orders.reduce((sum, load) => sum + balanceFor(load), 0))} />
      <Action label={t("Book a pickup or delivery")} onPress={() => navigate('client', 'book')} />
      <Action secondary label={t("Switch or join a shop")} onPress={() => navigate('client', 'shops')} />
    </Panel>
    <Panel title={t("Available services")}>
      {branch.services.filter((item) => item.enabled !== false).map((item) =>
        <ItemRow key={item.id} title={item.name} value={money(item.price) + '/' + (item.unit ?? 'load')} />)}
      {!branch.services.some((item) => item.enabled !== false) && <Copy>{t("This shop hasn’t published services.")}</Copy>}
    </Panel>
    <Panel title={t("Shop announcements")}>
      {!ops.announcements.length && <Copy>{t("No announcements yet.")}</Copy>}
      {ops.announcements.map((item) => <ItemRow key={item.id} title={item.body} detail={labelDate(item.at)} />)}
    </Panel>
  </>;
}

export function RoleWorkspace({ role, destination }: { role: BranchRole; destination: Destination }) {
  const { t } = useLocale();
  const { ready, error, retry, state } = useOwner();
  const branch = selectedBranch(state, role);
  if (destination === 'help') return <HelpDesk />;
  if (!ready) return error ? <Panel title={t("Branch data")}><ErrorText message={error} /><Action label={t("Try again")} onPress={retry} /></Panel> : <Copy>{t("Loading your workspace…")}</Copy>;
  if (destination === 'shops' || !branch) return <JoinShop role={role} />;
  if (role === 'client') return <ClientWorkspace branch={branch} destination={destination} />;
  if (role === 'rider') return <DeliveryDesk branch={branch} destination={destination} />;
  if (destination === 'machines') return <MachinesDesk branch={branch} role={role} />;
  if (destination === 'scan') return <ScannerDesk branch={branch} role={role} />;
  if (role === 'attendant') return <>
    <Heading title={destination === 'history' ? t("Completed loads") : t("Assigned laundry tasks")} detail={branch.name} />
    <Panel title={destination === 'history' ? t("Load history") : t("Pending and active")}>
      <Loads role={role} branch={branch} loads={branch.loads.filter((item) =>
        destination === 'history' ? !isActiveLoad(item) : isActiveLoad(item))} allowChanges={destination !== 'history'} />
    </Panel>
    {destination !== 'history' && <IncidentForm branch={branch} />}
  </>;

  if (destination === 'orders') return <OrderDesk branch={branch} role={role}
    onNew={() => navigate(role, 'new-load')} onCustomers={() => navigate(role, 'customers')} />;
  if (destination === 'new-load') return <NewLoad role={role} branch={branch}
    onCustomers={() => navigate(role, 'customers')} onDone={() => navigate(role, 'orders')} />;
  if (destination === 'customers') return <OperationsScreen branch={branch} section="customers" role={role} />;
  if (destination === 'inbox') return <InboxDesk branch={branch} role={role} />;
  if (destination === 'finances') return <FinancesDesk branch={branch} role={role} />;

  return <>
    <Heading title={destination === 'home' ? t("Counter dashboard") : t("Staff tools")} detail={branch.name} />
    {destination === 'home' && <Panel title={t("Daily tasks")}>
      <ItemRow title={t("Active orders")} value={String(branch.loads.filter(isActiveLoad).length)} action={() => navigate(role, 'orders')} />
      <ItemRow title={t("Ready for pickup")} value={String(branch.loads.filter((item) => item.status === 'ready').length)} action={() => navigate(role, 'scan')} />
      <ItemRow title={t("Shift status")} value={getOps(branch).shifts.some((item) => !item.closedAt) ? 'Open' : 'Closed'} action={() => navigate(role, 'finances')} />
      <Action label={t("Create laundry order")} onPress={() => navigate(role, 'new-load')} />
    </Panel>}
    <Panel title={t("Counter tools")}>
      <ItemRow title={t("Customers")} action={() => navigate(role, 'customers')} />
      <ItemRow title={t("Messages")} action={() => navigate(role, 'inbox')} />
      <ItemRow title={t("Shift and cash reconciliation")} action={() => navigate(role, 'finances')} />
      <ItemRow title={t("Switch branch")} action={() => navigate(role, 'shops')} />
      <ItemRow title={t("Profile and settings")} action={() => navigate(role, 'profile')} />
    </Panel>
  </>;
}

function ScannerDesk({ branch, role }: { branch: Branch; role: 'staff' | 'attendant' }) {
  const { t } = useLocale();
  const { order } = useBranchActions(role, branch.id);
  return <>
    <Heading title={t("Scan laundry")} detail={branch.name} />
    <ScanClaim branch={branch} allowHandoff={role === 'staff'} onFound={(load) => order({ type: 'load.advance', id: load.id })} />
  </>;
}
