import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { useLocale, useMoney } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Platform, Share } from 'react-native';
import * as Print from 'expo-print';
import { getSales, isActiveLoad, paymentsFor, type Branch } from '../../entities/owner/model';
import { getOps, paymentMethods } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Field, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { Choices, optionsFor } from '../workspace/WorkflowUI';

function startOf(period: string, now: Date) {
  if (period === 'today') return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'week') return new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === 'year') return new Date(now.getFullYear(), 0, 1);
  return new Date(0);
}

function exportCsv(rows: string[][], title: string) {
  const csv = rows.map((row) => row.map((cell) => '"' + (/^[=+@\-]/.test(cell) ? "'" : '') + cell.replaceAll('"', '""') + '"').join(',')).join('\r\n');
  if (Platform.OS !== 'web') return Share.share({ title, message: csv });
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'labapilot-report.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return Promise.resolve();
}

export function ReportDesk({ current, branches }: { current: Branch; branches: Branch[] }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const money = useMoney(current.region?.currency);
  const [period, setPeriod] = useState('all');
  const [scope, setScope] = useState('branch');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const now = new Date();
  const start = period === 'custom' ? (from ? new Date(from + 'T00:00:00').getTime() : 0) : startOf(period, now).getTime();
  const end = period === 'custom' && to ? new Date(to + 'T23:59:59.999').getTime() : now.getTime();
  const valid = Number.isFinite(start) && Number.isFinite(end) && start <= end;
  const matches = (at: string) => valid && Date.parse(at) >= start && Date.parse(at) <= end;
  const selected = scope === 'business' ? branches : [current];
  const loads = selected.flatMap((branch) => branch.loads);
  const orders = loads.filter((load) => matches(load.createdAt));
  const payments = loads.flatMap(paymentsFor).filter((entry) => matches(entry.at));
  const ops = selected.map(getOps);
  const expenses = ops.flatMap((item) => item.expenses).filter((entry) => matches(entry.at));
  const revenue = payments.reduce((sum, item) => sum + item.cents, 0);
  const expense = expenses.reduce((sum, item) => sum + item.amount, 0);
  const lab = getSales(loads);
  const rows = [
    ['Net collected', money(revenue)], ['Expenses', money(expense)], ['Estimated profit', money(revenue - expense)],
    ['Outstanding balances', money(lab.pending)], ['Orders in range', String(orders.length)],
    ['Completed in range', String(orders.filter((load) => load.status === 'completed').length)],
    ['Active loads', String(loads.filter(isActiveLoad).length)],
  ].map(([name, value]) => [t(name), value]);
  const totals = paymentMethods.map((method) => [method, money(payments.filter((item) => item.method === method).reduce((sum, item) => sum + item.cents, 0))]);
  const serviceUsage = Object.entries(orders.reduce<Record<string, number>>((counts, load) => {
    counts[load.serviceName] = (counts[load.serviceName] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const repeatCustomers = new Set(orders.filter((order, index) => orders.findIndex((candidate) => candidate.customerId === order.customerId) !== index)
    .map((item) => item.customerId)).size;
  return <>
    <Heading title={t("Reports")} detail={scope === 'branch' ? current.name : t("All branches in this workspace")} />
    <Panel title={t("Filters")}>
      <Choices label={t("Scope")} options={[{ id: 'branch', name: t("Current branch") }, { id: 'business', name: t("All branches") }]} value={scope} onChange={setScope} />
      <Choices label={t("Date range")} options={optionsFor(['all', 'today', 'week', 'month', 'year', 'custom'] as const)} value={period} onChange={setPeriod} />
      {period === 'custom' && <>
        <Field label={t("From (YYYY-MM-DD)")} value={from} onChangeText={setFrom} />
        <Field label={t("To (YYYY-MM-DD)")} value={to} onChangeText={setTo} />
      </>}
      {!valid && <ErrorText message="Enter a valid date range." />}
    </Panel>
    <Panel title={t("Sales and profit")}>
      {rows.map(([title, value]) => <ItemRow key={title} title={title} value={value} />)}
      <ItemRow title={t("Repeat customers")} value={String(repeatCustomers)} />
      {orders.length > 0 && <ItemRow title={t("Expenses per order")} value={money(Math.round(expense / orders.length))} />}
    </Panel>
    <Panel title={t("Payment methods")}>{totals.map(([title, value]) => <ItemRow key={title} title={title} value={value} />)}</Panel>
    <Panel title={t("Popular services")}>
      {serviceUsage.length ? serviceUsage.map(([title, n]) => <ItemRow key={title} title={title} value={String(n)} />) : <Copy>{t("No services sold in this period.")}</Copy>}
    </Panel>
    <Panel title={t("Branch operations")}>
      {selected.map((branch) => <ItemRow key={branch.id} title={branch.name}
        detail={branch.machines.filter((machine) => machine.available).length + t(" in-service machines · ") +
          getOps(branch).deliveries.filter((item) => item.status === 'delivered' && matches(item.at)).length + t(" deliveries completed")}
        value={money(branch.loads.flatMap(paymentsFor).filter((item) => matches(item.at)).reduce((n, item) => n + item.cents, 0))} />)}
    </Panel>
    <Panel title={t("Recent transactions")}>
      {!payments.length && <Copy>{t("No payments in this period.")}</Copy>}
      {payments.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8).map((item, index) =>
        <ItemRow key={item.at + index} title={item.method} detail={labelDate(item.at)} value={money(item.cents)} />)}
    </Panel>
    <Panel title={t("Export")}>
      <ErrorText message={error} />
      <Action secondary disabled={!valid} label={t("Export CSV")} onPress={() => {
        void exportCsv([[t('Metric'), t('Value')], ...rows, ...totals], t('LabaPilot report')).catch(() => setError('CSV could not be exported.'));
      }} />
      <Action secondary disabled={!valid} label={t("Print or save PDF")} onPress={() => {
        const html = '<h1>LabaPilot financial report</h1><table>' + [...rows, ...totals]
          .map(([title, value]) => '<tr><th>' + title + '</th><td>' + value + '</td></tr>').join('') + '</table>';
        void Print.printAsync({ html }).catch(() => setError('The print dialog could not open.'));
      }} />
    </Panel>
  </>;
}
