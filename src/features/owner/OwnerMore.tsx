import { useState } from 'react';
import type { Branch } from '../../entities/owner/model';
import { useLocale } from '../../shared/i18n/LocaleProvider';
import { Heading, ItemRow, Panel } from '../../shared/ui/WorkspaceUI';
import { AboutApp, ProfileScreen } from '../profile/ProfileScreen';
import { tabs, type Destination } from '../workspace/roles';
import { BranchSettings, HelpDesk } from './BusinessDesk';

export function OwnerMore({ branch, open }: { branch?: Branch; open: (destination: Destination) => void }) {
  const { t } = useLocale();
  const [expanded, setExpanded] = useState<'profile' | 'settings' | 'help'>();
  const toggle = (section: typeof expanded) => setExpanded(expanded === section ? undefined : section);

  return <>
    <Heading title={t('More')} />
    <Panel title={t('Account')}>
      <ItemRow title={t('Profile and settings')} icon={tabs.profile.icon} expanded={expanded === 'profile'} action={() => toggle('profile')} />
    </Panel>
    {expanded === 'profile' && <ProfileScreen role="owner" embedded />}
    <Panel title={t('Workspace')}>
      <ItemRow title={t('Branches')} detail={t('Create or switch laundry locations')} action={() => open('branches')} />
      <ItemRow title={t('Business workspaces')} action={() => open('shops')} />
      {branch && <ItemRow title={t('Business settings')} expanded={expanded === 'settings'} action={() => toggle('settings')} />}
      <ItemRow title={t('Plans and billing')} action={() => open('billing')} />
    </Panel>
    {branch && expanded === 'settings' && <BranchSettings branch={branch} />}
    {branch && <Panel title={t('Operations')}>
      <ItemRow title={t('Customers')} action={() => open('customers')} />
      <ItemRow title={t('Pricing')} action={() => open('pricing')} />
      <ItemRow title={t('Bookings and deliveries')} action={() => open('book')} />
      <ItemRow title={t('Customer inbox')} action={() => open('inbox')} />
      <ItemRow title={t('Staff and riders')} action={() => open('staff')} />
      <ItemRow title={t('Finance and shifts')} action={() => open('finances')} />
      <ItemRow title={t('Inventory')} action={() => open('inventory')} />
    </Panel>}
    <Panel title={t('Support')}>
      <ItemRow title={t('Help and support')} expanded={expanded === 'help'} action={() => toggle('help')} />
    </Panel>
    {expanded === 'help' && <HelpDesk />}
    <AboutApp />
  </>;
}
