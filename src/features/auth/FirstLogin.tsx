
import { useState } from 'react';
import { router } from 'expo-router';
import { demoTeamCode } from '../../entities/owner/workspace';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { PreferencesFields } from '../../shared/i18n/PreferencesFields';
import { Action, Copy, ErrorText, Field, Panel } from '../../shared/ui/WorkspaceUI';
import { WorkspaceModal } from '../../shared/ui/WorkspaceModal';
import { useOwner } from '../owner/OwnerProvider';
import { workspaceHref, type Role } from '../workspace/roles';

export function FirstLogin({ role, onBack }: { role: Role; onBack: () => void }) {
  const { preferences, t } = useLocale();
  const { commit } = useOwner();
  const [draft, setDraft] = useState(preferences);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  function finish(teamCode: string, requireCode = false) {
    const entered = teamCode.trim();
    if (requireCode && !entered) {
      setError('Enter a team code or choose to continue without one.');
      return;
    }
    const problem = commit({ type: 'workspace.onboard', role, code: entered, preferences: draft });
    if (problem) setError(problem);
    else router.replace(workspaceHref(role));
  }

  return <WorkspaceModal title={t(role === 'owner' ? 'Set up your workspace' : 'Join your laundry team')} onClose={onBack}>
    <Panel title={t('Team code')}>
      <Copy>{t(role === 'owner' ? 'Use a demo code to open a sample workspace.' : 'Enter the team code from your laundry business.')}</Copy>
      <Field label={t('Team code')} value={code} onChangeText={(value) => { setCode(value); setError(''); }}
        autoCapitalize="characters" autoCorrect={false} maxLength={150} />
      <Copy>{t('Demo team code')} · {demoTeamCode}</Copy>
      <Action label={t('Try the demo code')} secondary onPress={() => { setCode(demoTeamCode); setError(''); }} />
      <ErrorText message={error} />
    </Panel>
    <PreferencesFields value={draft} onChange={setDraft} />
    <Action label={t('Continue with team code')} onPress={() => finish(code, true)} />
    <Action secondary label={t(role === 'owner' ? 'Set up my own workspace' : 'Join later')} onPress={() => finish('')} />
  </WorkspaceModal>;
}
