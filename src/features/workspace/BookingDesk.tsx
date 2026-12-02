import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { toMinorAmount } from "../../entities/owner/regional";
import { useMoney, useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { balanceFor, type Branch } from '../../entities/owner/model';
import { getOps, getWorkspace, type Booking, type WorkspaceRole } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Heading, Panel } from '../../shared/ui/WorkspaceUI';
import { useOwner } from '../owner/OwnerProvider';
import { Choices, QuickForm } from './WorkflowUI';
import { useBranchActions } from './useBranchActions';

export function BookingDesk({ branch, role }: { branch: Branch; role: WorkspaceRole }) {
  const labelDate = useLocalizedDate();
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const { run } = useBranchActions(role, branch.id);
  const { state } = useOwner();
  const ops = getOps(branch);
  const [serviceId, setService] = useState('');
  const [riderId, setRider] = useState('');
  const [editing, setEditing] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<Booking['mode']>('pickup');
  const services = branch.services.filter((item) => item.enabled !== false);
  const service = services.find((item) => item.id === serviceId);
  const riders = ops.staff.filter((item) => item.active && item.role === 'rider');
  const bookings = ops.bookings.filter((item) => filter === 'all' || item.status === filter)
    .sort((a, b) => Date.parse(a.schedule) - Date.parse(b.schedule));

  function status(id: string, next: Exclude<Booking['status'], 'requested'>) {
    setError(run({ type: 'booking.status', id, status: next }) ?? '');
  }

  return <>
    <Heading title={role === 'client' ? t("Book laundry") : t("Bookings and deliveries")} detail={branch.name} />
    {role === 'client' && <Panel title={t("Request a booking")}>
      {services.length ? <>
        <Choices label={t("Booking type")} options={[{ id: 'pickup', name: t("Pickup") }, { id: 'delivery', name: t("Delivery") }]} value={mode} onChange={setMode} />
        <Choices label={t("Service")} options={services.map((item) => ({ id: item.id, name: item.name + ' · ' + money(item.price) }))}
          value={serviceId} onChange={setService} />
        {service && <Copy>{t("Estimated total ") + money(service.price + ops.deliveryFee)}</Copy>}
        <QuickForm label={t("Request booking")} fields={[{ id: 'name', label: t("Your name") }, { id: 'schedule', label: t("Preferred date and time (YYYY-MM-DD HH:mm)") },
          { id: 'address', label: t("Delivery or pickup address"), initial: getWorkspace(state).addresses?.[0] }, { id: 'notes', label: t("Special instructions") }]}
          submit={(values) => run({ type: 'booking.add', serviceId, mode, name: values.name, address: values.address, schedule: values.schedule, notes: values.notes })} />
      </> : <Copy>{t("This branch hasn’t published a service yet.")}</Copy>}
    </Panel>}
    <Panel title={t("Booking calendar")}>
      <Choices label={t("Filter bookings")} options={[{ id: 'all', name: t("All") }, { id: 'requested', name: t("Requested") },
        { id: 'accepted', name: t("Accepted") }, { id: 'cancelled', name: t("Cancelled") }, { id: 'rejected', name: t("Rejected") }]} value={filter} onChange={setFilter} />
      <ErrorText message={error} />
      {!bookings.length && <Copy>{t("No bookings match this view.")}</Copy>}
    </Panel>
    {bookings.map((booking) => {
      const delivery = ops.deliveries.find((item) => item.bookingId === booking.id && item.status !== 'failed');
      const load = branch.loads.find((item) => item.id === booking.loadId);
      const editable = !delivery && ['requested', 'accepted'].includes(booking.status);
      return <Panel key={booking.id} title={booking.service + ' · ' + booking.status}>
        <Copy>{labelDate(booking.schedule)} · {booking.mode} · {money(booking.amount)}</Copy>
        <Copy>{booking.name} · {booking.address}</Copy>
        {booking.notes && <Copy>{booking.notes}</Copy>}
        {delivery && <Copy>{t("Delivery: ") + delivery.status}</Copy>}
        {booking.status === 'requested' && role !== 'client' && <>
          <Action label={t("Accept booking")} onPress={() => status(booking.id, 'accepted')} />
          <Action secondary label={t("Reject booking")} onPress={() => status(booking.id, 'rejected')} />
        </>}
        {editable && <>
          <Action secondary label={t("Cancel booking")} onPress={() => status(booking.id, 'cancelled')} />
          <Action secondary label={editing === booking.id ? t("Close reschedule") : t("Reschedule")} onPress={() => setEditing(editing === booking.id ? '' : booking.id)} />
        </>}
        {editable && editing === booking.id && <QuickForm label={t("Save new schedule")}
          fields={[{ id: 'schedule', label: t("New date and time"), initial: booking.schedule }, { id: 'address', label: t("Address"), initial: booking.address }]}
          submit={({ schedule, address }) => {
            const problem = run({ type: 'booking.reschedule', id: booking.id, schedule, address });
            if (!problem) setEditing('');
            return problem;
          }} />}
        {role === 'owner' && booking.status === 'accepted' && !delivery && (riders.length ? <>
          <Choices label={t("Rider")} options={riders} value={riderId} onChange={setRider} />
          <QuickForm label={t("Assign delivery")} fields={[{ id: 'cod', label: t("Cash to collect ({currency})", { currency: branch.region?.currency ?? "PHP" }), mode: 'decimal', initial: String((load ? balanceFor(load) : 0) / 100) }]}
            submit={({ cod }) => run({ type: 'delivery.assign', bookingId: booking.id, riderId, cod: toMinorAmount(cod) })} />
        </> : <Copy>{t("Add an active rider in Staff before assigning this booking.")}</Copy>)}
      </Panel>;
    })}
  </>;
}
