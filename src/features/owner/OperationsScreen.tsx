import { useMoney, useLocale } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import type { Branch, OwnerCommand } from '../../entities/owner/model';
import { Action, Copy, ErrorText, Field, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { useBranchActions } from '../workspace/useBranchActions';
import type { WorkspaceRole } from '../../entities/owner/workspace';

const operations = {
  customers: { title: 'Customers', singular: 'customer', label: 'Customer name', detail: 'Manage the people this branch serves.' },
  pricing: { title: 'Pricing', singular: 'service', label: 'Service name', detail: 'Set prices for services offered at this branch.' },
  machines: { title: 'Machines', singular: 'machine', label: 'Machine name', detail: 'Track machine availability for this branch.' },
};

export function OperationsScreen({ branch, section, role = 'owner' }: {
  branch: Branch; section: keyof typeof operations; role?: WorkspaceRole;
}) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const { order: commit } = useBranchActions(role, branch.id);
  const [name, setName] = useState('');
  const [extra, setExtra] = useState('');
  const [editingId, setEditingId] = useState<string>();
  const [error, setError] = useState('');
  const config = operations[section];
  const records = section === 'customers' ? branch.customers.map((record) => ({ ...record, detail: record.phone, input: record.phone }))
    : section === 'pricing' ? branch.services.map((record) => ({ ...record, detail: money(record.price), input: (record.price / 100).toFixed(2) }))
    : branch.machines.map((record) => ({ ...record, detail: record.available ? t("Available") : t("Unavailable"), input: '' }));

  function reset() {
    setEditingId(undefined);
    setName('');
    setExtra('');
    setError('');
  }

  function save() {
    const command: OwnerCommand = section === 'customers' ? { type: 'customer.save', id: editingId, name, phone: extra }
      : section === 'pricing' ? { type: 'service.save', id: editingId, name, price: extra }
      : { type: 'machine.add', name };
    const problem = commit(command);
    setError(problem ?? '');
    if (!problem) reset();
  }

  return <>
    <Heading title={t(config.title)} detail={t(config.detail)} />
    <Panel title={editingId ? t("Edit {singular}", { singular: t(config.singular) }) : t("Add a {singular}", { singular: t(config.singular) })}>
      <Field label={t(config.label)} value={name} onChangeText={setName} maxLength={80} />
      {section === 'customers' && <Field label={t("Phone (optional)")} value={extra} onChangeText={setExtra} inputMode="tel" maxLength={35} />}
      {section === 'pricing' && <Field label={t("Price in {currency}", { currency: branch.region?.currency ?? "PHP" })} placeholder="0.00" value={extra} onChangeText={setExtra} inputMode="decimal" />}
      <ErrorText message={error} />
      <Action label={editingId ? t("Save {singular}", { singular: t(config.singular) }) : t("Add {singular}", { singular: t(config.singular) })} onPress={save} />
      {editingId && <Action label={t("Cancel edit")} secondary onPress={reset} />}
    </Panel>
    <Panel title={t("{title} at {name}", { title: t(config.title), name: branch.name })}>
      {!records.length && <Copy>{t("No {value1} yet.", { value1: section === 'pricing' ? 'services' : section })}</Copy>}
      {records.map((record) => <ItemRow key={record.id} title={record.name} detail={record.detail}
        value={section === 'machines' ? 'Toggle status' : 'Edit'}
        action={() => {
          if (section === 'machines') {
            setError(commit({ type: 'machine.toggle', id: record.id }) ?? '');
            return;
          }
          setEditingId(record.id);
          setName(record.name);
          setExtra(record.input);
          setError('');
        }} />)}
    </Panel>
  </>;
}
