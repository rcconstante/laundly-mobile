import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { toMinorAmount } from "../../entities/owner/regional";
import { useMoney, useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { type Branch } from '../../entities/owner/model';
import { getOps, getWorkspace, memberFor, type Booking, type Delivery } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { useOwner } from '../owner/OwnerProvider';
import { openDirections, PhotoField } from './ProofTools';
import { workspaceHref, type Destination } from './roles';
import { QuickForm } from './WorkflowUI';
import { useBranchActions } from './useBranchActions';

function TaskCard({ task, booking, branch, map }: { task: Delivery; booking: Booking; branch: Branch; map?: boolean }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const money = useMoney(branch.region?.currency);
  const { run } = useBranchActions('rider', branch.id);
  const [error, setError] = useState('');
  const [proof, setProof] = useState<'delivered' | 'failed'>();
  const [photo, setPhoto] = useState<string>();
  const next = task.status === 'assigned' ? 'accepted' : task.status === 'accepted' ? 'picked up' : undefined;
  const active = task.status !== 'delivered' && task.status !== 'failed';
  return <Panel title={booking.mode + ' · ' + task.status}>
    <Copy>{booking.address} · {labelDate(booking.schedule)}</Copy>
    <Copy>{booking.name}{booking.notes ? ' · ' + booking.notes : ''}</Copy>
    {task.cod > 0 && <Copy>{t("Cash due ") + money(task.cod)}</Copy>}
    {task.proof && <Copy>{task.proof}</Copy>}
    {task.photo && <Image source={{ uri: task.photo }} style={styles.photo} contentFit="cover" accessibilityLabel={t("Delivery proof")} />}
    <ErrorText message={error} />
    <Action secondary label={t("Open directions")} onPress={() => {
      void openDirections(booking.address).catch(() => setError('Directions are unavailable.'));
    }} />
    {!map && active && <>
      {next && <Action label={next === 'accepted' ? t("Accept assignment") : t("Confirm pickup")} onPress={() =>
        setError(run({ type: 'delivery.advance', id: task.id, status: next }) ?? '')} />}
      {task.status === 'picked up' && <Action label={t("Confirm delivery")} onPress={() => setProof('delivered')} />}
      <Action secondary label={t("Report failed stop")} onPress={() => setProof('failed')} />
    </>}
    {!map && active && proof && <>
      <PhotoField photo={photo} onChange={setPhoto} />
      <QuickForm label={proof === 'failed' ? t("Save failed stop") : t("Save delivery proof")} fields={[{ id: 'notes', label: t("Confirmation or failure notes") }]}
        submit={({ notes }) => {
          const problem = run({ type: 'delivery.advance', id: task.id, status: proof, proof: notes, photo });
          if (!problem) { setProof(undefined); setPhoto(undefined); }
          return problem;
        }} />
    </>}
  </Panel>;
}

export function DeliveryDesk({ branch, destination }: { branch: Branch; destination: Destination }) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const { state, commit } = useOwner();
  const { run } = useBranchActions('rider', branch.id);
  const ops = getOps(branch);
  const available = getWorkspace(state).riderAvailable;
  const member = memberFor(state, branch, 'rider');
  const tasks = ops.deliveries.filter((task) => task.riderId === member?.staffId).flatMap((task) => {
    const booking = ops.bookings.find((entry) => entry.id === task.bookingId);
    return booking ? [{ task, booking }] : [];
  });
  const pending = tasks.filter(({ task }) => !['delivered', 'failed'].includes(task.status));
  const delivered = tasks.filter(({ task }) => task.status === 'delivered');
  const collected = delivered.reduce((sum, { task }) => sum + task.collected, 0);
  const pendingRemit = delivered.filter(({ task }) => !task.remitted).reduce((sum, { task }) => sum + task.collected, 0);

  if (destination === 'cash') return <>
    <Heading title={t("Rider cash")} detail={branch.name} />
    <Panel title={t("Cash overview")}>
      <ItemRow title={t("Collected")} value={money(collected)} />
      <ItemRow title={t("Pending handover")} value={money(pendingRemit)} />
    </Panel>
    {!delivered.some(({ task }) => task.cod > 0) && <Copy>{t("Cash payments appear after a COD delivery is completed.")}</Copy>}
    {delivered.filter(({ task }) => task.cod > 0).map(({ task, booking }) => <Panel key={task.id} title={booking.name}>
      <Copy>{t("Expected ") + money(task.cod) + t(" · Recorded ") + money(task.collected)}</Copy>
      {task.remitted ? <Copy>{t("Handover confirmed by the branch.")}</Copy> : <QuickForm label={t("Save collected cash")}
        fields={[{ id: 'cash', label: t("Cash collected ({currency})", { currency: branch.region?.currency ?? "PHP" }), mode: 'decimal', initial: ((task.collected || task.cod) / 100).toString() }]}
        submit={({ cash }) => run({ type: 'delivery.cash', id: task.id, amount: toMinorAmount(cash) })} />}
    </Panel>)}
  </>;

  if (destination === 'tasks' || destination === 'map') return <>
    <Heading title={destination === 'map' ? t("Route stops") : t("Delivery tasks")} detail={branch.name} />
    {destination === 'map' && <Copy>{t("Open a stop in your navigation app for routing and traffic estimates.")}</Copy>}
    {!(destination === 'map' ? pending : tasks).length && <Copy>{t("No assigned stops for this branch.")}</Copy>}
    {(destination === 'map' ? pending : tasks).map(({ task, booking }) =>
      <TaskCard key={task.id} {...{ branch, task, booking }} map={destination === 'map'} />)}
  </>;

  return <>
    <Heading title={t("Rider dashboard")} detail={branch.name} />
    <Panel title={t("Availability")}>
      <Copy>{available ? t("Available for assignments") : t("Unavailable for assignments")}</Copy>
      <Action secondary label={available ? t("Go unavailable") : t("Go available")} onPress={() => {
        commit({ type: 'workspace.availability', available: !available });
      }} />
    </Panel>
    <Panel title={t("Delivery overview")}>
      <ItemRow title={t("Pending tasks")} value={String(pending.length)} />
      <ItemRow title={t("Completed deliveries")} value={String(delivered.length)} />
      <ItemRow title={t("Pending cash handover")} value={money(pendingRemit)} action={() => router.replace(workspaceHref('rider', 'cash'))} />
      <Action label={t("Open delivery tasks")} onPress={() => router.replace(workspaceHref('rider', 'tasks'))} />
    </Panel>
  </>;
}

const styles = StyleSheet.create({ photo: { width: '100%', height: 165, borderRadius: 12 } });
