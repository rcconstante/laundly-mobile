import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { toMinorAmount } from "../../entities/owner/regional";
import { useMoney, useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { getOps, getWorkspace, inviteCode, paymentMethods, plans, plansDetails, staffRoles,
  type Business, type WorkspaceRole } from '../../entities/owner/workspace';
import { type Branch } from '../../entities/owner/model';
import type { Currency } from '../../entities/owner/regional';
import { Action, Copy, ErrorText, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { Choices, optionsFor, QuickForm } from '../workspace/WorkflowUI';
import { CodeTile } from '../workspace/ProofTools';
import { useBranchActions } from '../workspace/useBranchActions';
import { useOwner } from './OwnerProvider';

export function Businesses({ onSelect }: { onSelect: () => void }) {
  const { t } = useLocale();
  const { state, commit } = useOwner();
  const data = getWorkspace(state);
  const [error, setError] = useState('');
  const active = data.businesses.find((item) => item.id === data.activeBusinessId);

  function activate(id: string) {
    const problem = commit({ type: 'workspace.activate', id });
    setError(problem ?? '');
    if (!problem) onSelect();
  }

  return <>
    <Heading title={t("Business workspaces")} detail={t("Run separate laundry businesses and switch between their branches.")} />
    <Panel title={t("Your workspaces")}>
      {state.branches.some((item) => !item.businessId) && <ItemRow title={t("Original workspace")}
        value={active ? 'Switch' : 'Current'} action={() => activate('')} />}
      {data.businesses.map((item) => <ItemRow key={item.id} title={item.name}
        detail={t(plansDetails[item.billing].label) + ' · ' + state.branches.filter((branch) => branch.businessId === item.id).length + t(" branches")}
        value={active?.id === item.id ? 'Current' : 'Switch'} action={() => activate(item.id)} />)}
      {!data.businesses.length && !state.branches.length && <Copy>{t("Create a workspace to start adding laundry branches.")}</Copy>}
      <ErrorText message={error} />
    </Panel>
    <Panel title={t("Create a business")}>
      <QuickForm label={t("Create workspace")}
        fields={[{ id: 'name', label: t("Business name") }, { id: 'contact', label: t("Contact details") }, { id: 'logoUrl', label: t("Logo URL (optional)") }]}
        submit={({ name, contact, logoUrl }) => {
          const problem = commit({ type: 'workspace.business', name, contact, logoUrl });
          if (!problem) onSelect();
          return problem;
        }} />
    </Panel>
  </>;
}

export function BillingDesk({ onWorkspaces }: { onWorkspaces: () => void }) {
  const { t } = useLocale();
  const { state, commit } = useOwner();
  const data = getWorkspace(state);
  const business = data.businesses.find((item) => item.id === data.activeBusinessId);
  const [cycle, setCycle] = useState<Business['billingCycle']>(business?.billingCycle ?? 'monthly');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  return <>
    <Heading title={t("Plans and billing")} detail={t("Compare plans and preview subscription changes.")} />
    {!business ? <Panel title={t("Choose a business")}><Copy>{t("Plans are configured per business workspace.")}</Copy>
      <Action label={t("Business workspaces")} onPress={onWorkspaces} /></Panel> : <>
      <Panel title={business.name}>
        <Copy>{t("Current plan: ") + t(plansDetails[business.billing].label) + ' · ' + business.billingCycle}</Copy>
        <Copy>{t("Preview only. No payment method is collected or charged.")}</Copy>
        <Choices label={t("Billing interval")} options={optionsFor(['monthly', 'annual'] as const)} value={cycle} onChange={setCycle} />
      </Panel>
      {plans.map((plan) => <Panel key={plan} title={t(plansDetails[plan].label)}>
        <Copy>{t("{branches} branches · {staff} staff members", { branches: plansDetails[plan].branchLimit, staff: plansDetails[plan].staffLimit })}</Copy>
        {plan === 'trial' && business.billing !== 'trial' ? null : <Action label={business.billing === plan ? t("Save billing interval") : t("Select ") + t(plansDetails[plan].label)}
          onPress={() => {
            const problem = commit({ type: 'workspace.billing', id: business.id, plan, cycle });
            setError(problem ?? '');
            if (!problem) setNotice('Preview plan updated.');
          }} />}
      </Panel>)}
      {business.billing !== 'trial' && <Action secondary label={t("Return to trial plan")} onPress={() => {
        const result = commit({ type: 'workspace.billing', id: business.id, plan: 'trial', cycle: 'monthly' });
        setError(result ?? '');
        if (!result) setNotice('Preview plan returned to trial.');
      }} />}
      <ErrorText message={error} />
      {notice && <Copy>{notice}</Copy>}
    </>}
  </>;
}

export function BranchSettings({ branch }: { branch: Branch }) {
  const { t } = useLocale();
  const { state, commit } = useOwner();
  const { run } = useBranchActions('owner', branch.id);
  const ops = getOps(branch);
  const business = getWorkspace(state).businesses.find((item) => item.id === branch.businessId);
  const [methods, setMethods] = useState(ops.paymentMethods ?? [...paymentMethods]);
  const [qr, setQr] = useState('');
  return <>
    <Heading title={t("Business settings")} detail={branch.name} />
    {business && <Panel title={t("Brand identity")}>
      {business.logoUrl && <Image source={{ uri: business.logoUrl }} style={styles.logo} contentFit="contain" accessibilityLabel={t("Business logo")} />}
      <QuickForm key={business.id} label={t("Save business profile")} reset={false}
        fields={[{ id: 'name', label: t("Business name"), initial: business.name }, { id: 'contact', label: t("Business contact"), initial: business.contact },
          { id: 'logoUrl', label: t("Logo URL"), initial: business.logoUrl }]}
        submit={(values) => commit({ type: 'workspace.business', id: business.id, name: values.name, contact: values.contact, logoUrl: values.logoUrl })} />
    </Panel>}
    <Panel title={t("Branch details")}>
      <QuickForm key={branch.id} label={t("Save branch details")} reset={false}
        fields={[{ id: 'name', label: t("Branch name"), initial: branch.name }, { id: 'address', label: t("Address"), initial: branch.address }]}
        submit={({ name, address }) => commit({ type: 'branch.edit', id: branch.id, name, address })} />
    </Panel>
    <Panel title={t("Operating preferences")}>
      {paymentMethods.map((method) => <ItemRow key={method} title={method} value={methods.includes(method) ? 'Enabled' : 'Disabled'}
        action={() => setMethods(methods.includes(method) ? methods.filter((item) => item !== method) : [...methods, method])} />)}
      <QuickForm label={t("Save operating preferences")} reset={false}
        fields={[{ id: 'hours', label: t("Operating hours"), initial: ops.hours }, { id: 'contact', label: t("Branch contact"), initial: ops.contact },
          { id: 'fee', label: t("Pickup and delivery fee ({currency})", { currency: branch.region?.currency ?? "PHP" }), mode: 'decimal', initial: String(ops.deliveryFee / 100) },
          { id: 'note', label: t("Claim stub note"), initial: ops.receiptNote }]}
        submit={({ hours, contact, fee, note }) => run({ type: 'branch.settings', hours, contact, receiptNote: note, deliveryFee: toMinorAmount(fee), paymentMethods: methods })} />
    </Panel>
    <Panel title={t("Shop invitation")}>
      <Copy>{t("Customers can join this local preview using the code or QR below.")}</Copy>
      <Action label={qr ? t("Hide customer QR") : t("Show customer QR")} secondary onPress={() => setQr(qr ? '' : inviteCode(branch, 'client'))} />
      {qr && <CodeTile value={qr} />}
    </Panel>
  </>;
}

export function StaffDesk({ branch }: { branch: Branch }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { run } = useBranchActions('owner', branch.id);
  const ops = getOps(branch);
  const [role, setRole] = useState<(typeof staffRoles)[number]>('staff');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  return <>
    <Heading title={t("Staff and riders")} detail={branch.name} />
    <Panel title={t("Add a team member")}>
      <Choices label={t("Staff role")} options={optionsFor(staffRoles)} value={role} onChange={setRole} />
      <QuickForm label={t("Add team member")} fields={[{ id: 'name', label: t("Team member name") }]}
        submit={({ name }) => run({ type: 'staff.add', name, role })} />
    </Panel>
    <Panel title={t("Private preview invitations")}>
      <Copy>{t("Use a role-specific code on this device. Production invitations will need server validation and expiry.")}</Copy>
      {ops.staff.filter((item) => item.active).map((item) => <Action key={item.id} secondary label={t("Invite ") + item.name}
        onPress={() => setCode(inviteCode(branch, item.role, item.id))} />)}
      {!ops.staff.some((item) => item.active) && <Copy>{t("Add an active team member to create an invitation.")}</Copy>}
      {code && <CodeTile value={code} />}
    </Panel>
    <Panel title={t("Branch team")}>
      {!ops.staff.length && <Copy>{t("No team members yet.")}</Copy>}
      {ops.staff.map((person) => <ItemRow key={person.id} title={person.name} detail={person.role} value={person.active ? 'Deactivate' : 'Activate'}
        action={() => setError(run({ type: 'staff.toggle', id: person.id }) ?? '')} />)}
      <ErrorText message={error} />
    </Panel>
    <Panel title={t("Recent activity")}>
      {!ops.activity.length && <Copy>{t("Branch changes will appear here.")}</Copy>}
      {ops.activity.slice(0, 6).map((item) => <ItemRow key={item.id} title={item.description} detail={labelDate(item.at)} />)}
    </Panel>
  </>;
}

export function InventoryDesk({ branch }: { branch: Branch }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { run } = useBranchActions('owner', branch.id);
  const ops = getOps(branch);
  const [selected, setSelected] = useState('');
  const item = ops.stock.find((item) => item.id === selected);
  return <>
    <Heading title={t("Inventory")} detail={branch.name} />
    <Panel title={t("Add a supply")}>
      <QuickForm label={t("Save supply")} fields={[{ id: 'name', label: t("Supply") }, { id: 'onHand', label: t("Opening quantity"), mode: 'decimal' },
        { id: 'minimum', label: t("Low-stock threshold"), mode: 'decimal' }, { id: 'supplier', label: t("Supplier") }]}
        submit={({ name, onHand, minimum, supplier }) => run({ type: 'stock.add', name, onHand: Number(onHand), minimum: Number(minimum), supplier })} />
    </Panel>
    <Panel title={t("Stock levels")}>
      {!ops.stock.length && <Copy>{t("No supplies recorded.")}</Copy>}
      {ops.stock.map((stock) => <ItemRow key={stock.id} title={stock.name} detail={(stock.supplier || t("No supplier")) +
        (stock.onHand <= stock.minimum ? t(" · Low stock") : '')} value={String(stock.onHand)} action={() => setSelected(stock.id)} />)}
      {item && <QuickForm key={item.id} label={t("Adjust ") + item.name}
        fields={[{ id: 'change', label: t("Quantity change (negative for stock out)"), mode: 'decimal' }, { id: 'note', label: t("Reason") }]}
        submit={({ change, note }) => run({ type: 'stock.adjust', id: item.id, change: Number(change), note })} />}
    </Panel>
    <Panel title={t("Stock history")}>
      {!ops.stockLog.length && <Copy>{t("No movements yet.")}</Copy>}
      {ops.stockLog.map((entry) => <ItemRow key={entry.id} title={ops.stock.find((item) => item.id === entry.itemId)?.name ?? t("Supply")}
        detail={entry.note + ' · ' + labelDate(entry.at)} value={(entry.change > 0 ? '+' : '') + entry.change} />)}
    </Panel>
  </>;
}

export function FinancesDesk({ branch, role }: { branch: Branch; role: WorkspaceRole }) {
  const labelDate = useLocalizedDate();
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const { run } = useBranchActions(role, branch.id);
  const ops = getOps(branch);
  const open = ops.shifts.find((item) => !item.closedAt);
  return <>
    <Heading title={role === 'owner' ? t("Finance and shifts") : t("Cashier shift")} detail={branch.name} />
    <Panel title={open ? t("Open shift") : t("Open cashier shift")}>
      {open && <Copy>{t("Opening cash ") + money(open.opening) + ' · ' + labelDate(open.at)}</Copy>}
      <QuickForm key={open?.id ?? 'new'} label={open ? t("Close shift") : t("Open shift")}
        fields={[{ id: 'cash', label: open ? t("Counted cash ({currency})", { currency: branch.region?.currency ?? "PHP" }) : t("Opening cash ({currency})", { currency: branch.region?.currency ?? "PHP" }), mode: 'decimal' }]}
        submit={({ cash }) => run(open ? { type: 'shift.close', closing: toMinorAmount(cash) } : { type: 'shift.open', opening: toMinorAmount(cash) })} />
      {ops.shifts.filter((item) => item.closedAt).slice(0, 8).map((shift) => <ItemRow key={shift.id}
        title={shift.closedAt ? labelDate(shift.closedAt) : t("Closed shift")} detail={t("Expected ") + money(shift.expected) + t(" · Counted ") + money(shift.closing ?? 0)}
        value={'Variance ' + money((shift.closing ?? 0) - shift.expected)} />)}
    </Panel>
    {role === 'owner' && <>
      <Panel title={t("Record an expense")}>
        <QuickForm label={t("Save expense")} fields={[{ id: 'label', label: t("Expense") }, { id: 'category', label: t("Category") }, { id: 'amount', label: t("Amount ({currency})", { currency: branch.region?.currency ?? "PHP" }), mode: 'decimal' }]}
          submit={({ label, category, amount }) => run({ type: 'expense.add', label, category, amount: toMinorAmount(amount) })} />
        {ops.expenses.map((item) => <ItemRow key={item.id} title={item.label} detail={item.category + ' · ' + labelDate(item.at)} value={money(item.amount)} />)}
      </Panel>
      <Panel title={t("Rider remittance")}>
        {!ops.deliveries.some((item) => item.collected > 0) && <Copy>{t("No cash collection has been recorded.")}</Copy>}
        {ops.deliveries.filter((item) => item.collected > 0).map((item) =>
          <RemittanceRow key={item.id} id={item.id} amount={item.collected} expected={item.cod} remitted={item.remitted} currency={branch.region?.currency}
            remit={() => run({ type: 'delivery.remit', id: item.id })} />)}
      </Panel>
    </>}
  </>;
}

function RemittanceRow({ amount, expected, remitted, remit, currency }: {
  id: string; amount: number; expected: number; remitted: boolean; remit: () => string | undefined; currency?: Currency;
}) {
  const { t } = useLocale();
  const money = useMoney(currency);
  const [error, setError] = useState('');
  return <>
    <ItemRow title={remitted ? t("Remitted") : t("Pending handover")} detail={t("Variance ") + money(amount - expected)} value={money(amount)} />
    {!remitted && <Action secondary label={t("Confirm cash handover")} onPress={() => setError(remit() ?? '')} />}
    <ErrorText message={error} />
  </>;
}

export function HelpDesk() {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { state, commit } = useOwner();
  const data = getWorkspace(state);
  return <>
    <Heading title={t("Help and support")} />
    <Panel title={t("Support request")}>
      <QuickForm label={t("Create local support ticket")} fields={[{ id: 'subject', label: t("What do you need help with?") }]}
        submit={({ subject }) => commit({ type: 'workspace.ticket', subject })} />
      <Copy>{t("Tickets are saved in this preview. They are not sent to a support team.")}</Copy>
      {data.tickets.map((item) => <ItemRow key={item.id} title={item.subject} detail={labelDate(item.at)} value={item.status} />)}
    </Panel>
  </>;
}

const styles = StyleSheet.create({
  logo: { width: 80, height: 80 },
});
