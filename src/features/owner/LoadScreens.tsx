import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { toMinorAmount } from "../../entities/owner/regional";
import { useMoney, useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { balanceFor, nextLoadStatus, orderModes, paidFor, paymentsFor, priceLoad,
  statusLabels, type Branch, type Load, type OwnerCommand } from '../../entities/owner/model';
import { paymentMethods, type WorkspaceRole } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Field, Heading, Panel } from '../../shared/ui/WorkspaceUI';
import { colors } from '../../theme';
import { Choices, optionsFor, QuickForm } from '../workspace/WorkflowUI';
import { ClaimTicket, PhotoField } from '../workspace/ProofTools';
import { useBranchActions } from '../workspace/useBranchActions';

export function NewLoad({ branch, onCustomers, onPricing, onDone, role = 'owner', existing }: {
  branch: Branch; onCustomers: () => void; onPricing?: () => void; onDone: () => void; role?: WorkspaceRole; existing?: Load;
}) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const { order } = useBranchActions(role, branch.id);
  const [customerId, setCustomer] = useState(existing?.customerId ?? '');
  const [serviceId, setService] = useState(existing?.serviceId ?? '');
  const [mode, setMode] = useState<NonNullable<Load['mode']>>(existing?.mode ?? 'walk-in');
  const [workflow, setWorkflow] = useState(existing?.detailed ? 'detailed' : 'classic');
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 1));
  const [discount, setDiscount] = useState(existing?.discount ? String(existing.discount / 100) : '');
  const [extra, setExtra] = useState(existing?.extra ? String(existing.extra / 100) : '');
  const [addon, setAddon] = useState(existing?.addon ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [due, setDue] = useState(existing?.dueAt ?? '');
  const [photo, setPhoto] = useState(existing?.photo);
  const [error, setError] = useState('');
  const services = branch.services.filter((item) => item.enabled !== false);
  const service = services.find((item) => item.id === serviceId);
  let total: number | undefined;
  try {
    if (service) total = priceLoad(service, Number(quantity), toMinorAmount(discount),
      toMinorAmount(extra) + (mode === 'walk-in' ? 0 : branch.operations?.deliveryFee ?? 0));
  } catch { /* Invalid drafts are displayed without a quote. */ }

  return <>
    <Heading title={existing ? t("Edit load") : t("New load")} detail={branch.name} />
    <Panel title={t("Customer")}>
      {branch.customers.length ? <Choices label={t("Customer")} options={branch.customers} value={customerId} onChange={setCustomer} />
        : <Action secondary label={t("Add a customer")} onPress={onCustomers} />}
    </Panel>
    <Panel title={t("Service")}>
      {services.length ? <Choices label={t("Service")} value={serviceId} onChange={setService}
        options={services.map((item) => ({ id: item.id, name: item.name + ' · ' + money(item.price) }))} />
        : onPricing ? <Action secondary label={t("Set up pricing")} onPress={onPricing} /> : <Copy>{t("Ask an owner to enable a service for this branch.")}</Copy>}
      <Choices label={t("Order type")} options={optionsFor(orderModes)} value={mode} onChange={setMode} />
      <Field label={t("Quantity (") + (service?.unit ?? t("load")) + ')'} inputMode="decimal" value={quantity} onChangeText={setQuantity} />
      <Field label={t("Add-on description")} value={addon} onChangeText={setAddon} />
      <Field label={t("Additional charges ({currency})", { currency: branch.region?.currency ?? "PHP" })} inputMode="decimal" value={extra} onChangeText={setExtra} />
      <Field label={t("Discount ({currency})", { currency: branch.region?.currency ?? "PHP" })} inputMode="decimal" value={discount} onChangeText={setDiscount} />
    </Panel>
    <Panel title={t("Laundry intake")}>
      <Field label={t("Instructions")} value={notes} onChangeText={setNotes} multiline />
      <Field label={t("Estimated ready date and time")} placeholder="2027-01-20 16:00" value={due} onChangeText={setDue} />
      <Choices label={t("Laundry stages")} options={[{ id: 'classic', name: t("Standard stages") }, { id: 'detailed', name: t("Include drying and folding") }]}
        value={workflow} onChange={setWorkflow} />
      <PhotoField photo={photo} onChange={setPhoto} />
    </Panel>
    <Copy>{total === undefined ? t("Choose a service and valid quantities to see the total.") : t("Order total ") + money(total)}</Copy>
    <ErrorText message={error} />
    <Action label={existing ? t("Save load") : t("Create load")} disabled={!customerId || total === undefined} onPress={() => {
      const details = { customerId, serviceId, mode, quantity: Number(quantity), addon, notes, dueAt: due,
        discount: toMinorAmount(discount), extra: toMinorAmount(extra), detailed: workflow === 'detailed', photo };
      const problem = order(existing ? { type: 'load.edit', id: existing.id, ...details } : { type: 'load.add', ...details });
      if (problem) setError(problem); else onDone();
    }} />
    {existing && <Action label={t("Cancel edit")} secondary onPress={onDone} />}
  </>;
}

export function Loads({ loads, allowChanges = false, branch, role = 'owner', onEdit }: {
  loads: Load[]; allowChanges?: boolean; branch?: Branch; role?: WorkspaceRole; onEdit?: (load: Load) => void;
}) {
  const labelDate = useLocalizedDate();
  const { t } = useLocale();
  const money = useMoney(branch?.region?.currency);
  const { order } = useBranchActions(role, branch?.id ?? '');
  const [expanded, setExpanded] = useState('');
  const [error, setError] = useState('');
  const [method, setMethod] = useState<(typeof paymentMethods)[number]>('Cash');
  const [machine, setMachine] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  function run(command: OwnerCommand) {
    setError(order(command) ?? '');
  }
  return <>
    <ErrorText message={error} />
    {!loads.length && <Copy>{t("No loads here yet.")}</Copy>}
    {allowChanges && picked.length > 0 && <Action secondary label={t("Advance ") + picked.length + t(" selected")} onPress={() => {
      run({ type: 'load.batch', ids: picked });
      setPicked([]);
    }} />}
    {loads.map((load) => {
      const status = nextLoadStatus(load);
      const balance = balanceFor(load);
      const selected = picked.includes(load.id);
      return <View key={load.id} style={styles.load}>
        <View style={styles.header}>
          <Text style={styles.label}>{t("Load #")}{String(load.number).padStart(3, '0')}</Text>
          <Text style={styles.badge}>{t(statusLabels[load.status])}</Text>
        </View>
        <Copy>{load.customerName} · {load.serviceName}</Copy>
        <Copy>{money(load.amount)} · {balance ? money(balance) + t(" due") : t("No balance")}</Copy>
        {branch && <Action secondary label={expanded === load.id ? t("Hide order details") : t("Order details")} onPress={() => {
          setExpanded(expanded === load.id ? '' : load.id);
          setMachine(load.machineId ?? '');
        }} />}
        {allowChanges && branch && <View style={styles.actions}>
          {status && <Action secondary label={t("Mark ") + t(statusLabels[status].toLowerCase())} onPress={() => run({ type: 'load.advance', id: load.id })} />}
          {balance > 0 && ['owner', 'staff'].includes(role) && <Action secondary label={t("Record payment")}
            onPress={() => run({ type: 'load.pay', id: load.id })} />}
          {status && role !== 'staff' && <Action secondary label={selected ? t("Deselect") : t("Select for batch")} onPress={() => {
            setPicked(selected ? picked.filter((item) => item !== load.id) : [...picked, load.id]);
          }} />}
        </View>}
        {expanded === load.id && branch && <Panel title={t("Load activity")}>
          <Copy>{(load.mode ?? t("walk-in")) + t(" · Quantity ") + (load.quantity ?? 1)}</Copy>
          {load.dueAt && <Copy>{t("Estimated ready: ") + labelDate(load.dueAt)}</Copy>}
          {load.addon && <Copy>{t("Add-on: ") + load.addon}</Copy>}
          {load.notes && <Copy>{load.notes}</Copy>}
          {load.photo && <Image source={{ uri: load.photo }} contentFit="cover" style={styles.photo} accessibilityLabel={t("Laundry intake photo")} />}
          {(load.history ?? [{ status: load.status, at: load.createdAt }]).map(({ status, at }, index) =>
            <Copy key={at + index}>{t(statusLabels[status])} · {labelDate(at)}</Copy>)}
          {paymentsFor(load).map((item, index) => <Copy key={item.at + index}>{item.method} · {money(item.cents)} · {labelDate(item.at)}</Copy>)}
          <ClaimTicket branch={branch} load={load} />
          {allowChanges && <>
            {onEdit && load.status === 'received' && paymentsFor(load).length === 0 && <Action secondary label={t("Edit received order")} onPress={() => onEdit(load)} />}
            {status && branch.machines.some((item) => item.available) && <>
              <Choices label={t("Available machine")} options={branch.machines.filter((item) => item.available)} value={machine} onChange={setMachine} />
              <Action secondary label={t("Assign machine")} disabled={!machine} onPress={() => run({ type: 'load.assign', id: load.id, machineId: machine })} />
            </>}
            {['owner', 'staff'].includes(role) && (balance > 0 || (role === 'owner' && paidFor(load) > 0)) && <>
              <Choices label={t("Payment method")} options={optionsFor(paymentMethods)} value={method} onChange={setMethod} />
              {balance > 0 && <QuickForm label={t("Apply partial payment")} fields={[{ id: 'amount', label: t("Payment amount ({currency})", { currency: branch?.region?.currency ?? "PHP" }), mode: 'decimal' }]}
                submit={({ amount }) => order({ type: 'load.payment', id: load.id, cents: toMinorAmount(amount), method })} />}
              {role === 'owner' && paidFor(load) > 0 && <QuickForm label={t("Record refund")}
                fields={[{ id: 'amount', label: t("Refund amount ({currency})", { currency: branch?.region?.currency ?? "PHP" }), mode: 'decimal' }]}
                submit={({ amount }) => order({ type: 'load.refund', id: load.id, cents: toMinorAmount(amount), method })} />}
            </>}
            {role === 'owner' && status && paidFor(load) === 0 && <Action secondary label={t("Cancel order")} onPress={() => run({ type: 'load.cancel', id: load.id })} />}
          </>}
        </Panel>}
      </View>;
    })}
  </>;
}

export function OrderDesk({ branch, role = 'owner', onNew, onCustomers, onPricing }: {
  branch: Branch; role?: WorkspaceRole; onNew: () => void; onCustomers: () => void; onPricing?: () => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<Load>();
  const query = search.trim().toLowerCase();
  const results = branch.loads.filter((load) => (status === 'all' || load.status === status) &&
    (!query || [load.customerName, load.serviceName, String(load.number)].some((value) => value.toLowerCase().includes(query))));
  if (editing) return <NewLoad branch={branch} role={role} existing={editing} onCustomers={onCustomers} onPricing={onPricing} onDone={() => setEditing(undefined)} />;
  return <>
    <Heading title={t("Orders")} detail={t("Track each load at ") + branch.name + '.'} />
    <Action label={t("New load")} onPress={onNew} />
    <Field label={t("Search orders")} value={search} onChangeText={setSearch} />
    <Choices label={t("Order status")} options={[{ id: 'all', name: t("All") }, ...Object.entries(statusLabels).map(([id, name]) => ({ id, name }))]}
      value={status} onChange={setStatus} />
    <Panel title={status === 'all' && !query ? t("All loads (") + results.length + ')' : t("Results (") + results.length + ')'}>
      <Loads loads={results} branch={branch} role={role} allowChanges onEdit={setEditing} />
    </Panel>
  </>;
}

const styles = StyleSheet.create({
  load: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 6 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 },
  label: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 14 },
  badge: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.paleBlue, color: colors.blue,
    fontFamily: 'Inter_600SemiBold', fontSize: 11, paddingHorizontal: 9, paddingVertical: 5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 3 },
  photo: { width: '100%', height: 155, borderRadius: 12 },
});
