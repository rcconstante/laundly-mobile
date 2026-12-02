import { useState } from 'react';
import { Action, Copy, ErrorText, Field, Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { WorkspaceModal } from '../../shared/ui/WorkspaceModal';
import { useOwner } from './OwnerProvider';
import { useLocale } from '../../shared/i18n/LocaleProvider';

function BranchDetails({ first, onClose, onDone }: { first: boolean; onClose: () => void; onDone: () => void }) {
  const { preferences, t } = useLocale();
  const { commit } = useOwner();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  function save() {
    const problem = commit({ type: 'branch.add', name, address, region: preferences });
    if (problem) setError(problem);
    else onDone();
  }

  return <WorkspaceModal title={t(first ? 'Create your first branch' : 'Add a branch')} onClose={onClose}>
    <Panel title={t('Branch details')}>
      <Field label={t('Branch name')} placeholder={t('e.g. Quezon City Main')} value={name}
        onChangeText={(value) => { setName(value); setError(''); }} maxLength={80} />
      <Field label={t('Address (optional)')} placeholder={t('Street, city')} value={address} onChangeText={setAddress} maxLength={180} />
      <ErrorText message={error} />
      <Action label={t('Create branch')} onPress={save} />
      <Copy>{t('Branch records are saved on this device.')}</Copy>
    </Panel>
  </WorkspaceModal>;
}

export function BranchScreen({ automatic, onDone, onBusinesses }: {
  automatic?: boolean; onDone: () => void; onBusinesses: () => void;
}) {
  const { t } = useLocale();
  const { state, commit } = useOwner();
  const branches = state.branches.filter((branch) => branch.businessId === state.workspace?.activeBusinessId);
  const first = branches.length === 0;
  const [adding, setAdding] = useState(!!automatic && first);
  const [error, setError] = useState('');

  return <>
    <Heading title={t('Branches')} detail={t(first ? 'Set up a laundry location to open your owner workspace.' : 'Switch between your laundry locations.')} />
    <Action label={t('Add a branch')} onPress={() => setAdding(true)} />
    <Action secondary label={t('Business workspaces')} onPress={onBusinesses} />
    {!first && <Panel title={t('Your branches')}>
      {branches.map((branch) => <ItemRow key={branch.id} title={branch.name} detail={branch.address}
        value={t(state.activeBranchId === branch.id ? 'Current' : 'Switch')}
        action={() => {
          const problem = commit({ type: 'branch.select', id: branch.id });
          if (problem) setError(problem); else onDone();
        }} />)}
      <ErrorText message={error} />
    </Panel>}
    {adding && <BranchDetails first={first} onClose={() => setAdding(false)} onDone={() => { setAdding(false); onDone(); }} />}
  </>;
}
