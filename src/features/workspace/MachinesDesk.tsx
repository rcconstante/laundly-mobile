import { useLocale } from "../../shared/i18n/LocaleProvider";
import { useLocalizedDate } from "../../shared/i18n/useLocalizedDate";
import { useEffect, useState } from 'react';
import { remainingSeconds, type Branch, type Machine } from '../../entities/owner/model';
import { getOps, type WorkspaceRole } from '../../entities/owner/workspace';
import { Action, Copy, ErrorText, Heading, Panel } from '../../shared/ui/WorkspaceUI';
import { Choices, QuickForm } from './WorkflowUI';
import { useBranchActions } from './useBranchActions';

function MachineCard({ machine, branch, role, now }: { machine: Machine; branch: Branch; role: WorkspaceRole; now: Date }) {
  const { t } = useLocale();
  const labelDate = useLocalizedDate();
  const { order, run } = useBranchActions(role, branch.id);
  const [error, setError] = useState('');
  const [details, setDetails] = useState(false);
  const remaining = remainingSeconds(machine, now);
  const busy = branch.loads.find((item) => item.machineId === machine.id);
  const canOperate = role === 'owner' || role === 'attendant';
  return <Panel title={machine.name}>
    <Copy>{(machine.kind ?? t("washer")) + (machine.capacity ? ' · ' + machine.capacity + t(" kg") : '') + ' · ' +
      (machine.available ? t("Available") : t("Out of service"))}</Copy>
    {busy && <Copy>{t("Assigned load #") + busy.number}</Copy>}
    {machine.timer && <Copy>{(remaining ? Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0') : t("Timer complete")) +
      (remaining && !machine.timer.startedAt ? t(" · Paused") : '')}</Copy>}
    <ErrorText message={error} />
    {role === 'owner' && <Action secondary label={machine.available ? t("Take out of service") : t("Restore to service")}
      onPress={() => setError(order({ type: 'machine.toggle', id: machine.id }) ?? '')} />}
    {canOperate && machine.available && <Action secondary label={details ? t("Hide machine tools") : t("Machine tools")} onPress={() => setDetails(!details)} />}
    {details && canOperate && <>
      {!machine.timer?.startedAt && !remaining && <QuickForm label={t("Start timer")}
        fields={[{ id: 'minutes', label: t("Minutes"), mode: 'decimal', initial: '30' }]}
        submit={({ minutes }) => order({ type: 'machine.timer', id: machine.id, action: 'start', minutes: Number(minutes) })} />}
      {!!remaining && <Action secondary label={machine.timer?.startedAt ? t("Pause timer") : t("Resume timer")} onPress={() =>
        setError(order({ type: 'machine.timer', id: machine.id, action: machine.timer?.startedAt ? 'pause' : 'start' }) ?? '')} />}
      {machine.timer && <Action secondary label={t("Complete timer")} onPress={() =>
        setError(order({ type: 'machine.timer', id: machine.id, action: 'finish' }) ?? '')} />}
      <QuickForm label={t("Save maintenance report")} fields={[{ id: 'note', label: t("Machine issue or maintenance notes") }]}
        submit={({ note }) => run({ type: 'machine.note', machineId: machine.id, note })} />
      {getOps(branch).machineNotes.filter((item) => item.machineId === machine.id).map((item) =>
        <Copy key={item.id}>{labelDate(item.at)} · {item.note}</Copy>)}
    </>}
  </Panel>;
}

export function MachinesDesk({ branch, role }: { branch: Branch; role: WorkspaceRole }) {
  const { t } = useLocale();
  const { order } = useBranchActions(role, branch.id);
  const [kind, setKind] = useState<'washer' | 'dryer'>('washer');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <>
    <Heading title={t("Machines")} detail={branch.machines.filter((item) => item.available).length + t(" in service at ") + branch.name} />
    {role === 'owner' && <Panel title={t("Add a machine")}>
      <Choices label={t("Machine type")} options={[{ id: 'washer', name: t("Washer") }, { id: 'dryer', name: t("Dryer") }]} value={kind} onChange={setKind} />
      <QuickForm label={t("Add machine")} fields={[{ id: 'name', label: t("Machine name") }, { id: 'capacity', label: t("Capacity (kg)"), mode: 'decimal' }]}
        submit={({ name, capacity }) => order({ type: 'machine.add', name, kind, capacity: capacity ? Number(capacity) : undefined })} />
    </Panel>}
    {!branch.machines.length && <Copy>{t("Machines added at this branch will appear here.")}</Copy>}
    {branch.machines.map((machine) => <MachineCard key={machine.id} {...{ machine, branch, role, now }} />)}
  </>;
}
