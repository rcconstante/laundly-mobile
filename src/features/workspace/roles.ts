import AnalyticsUpIcon from '@hugeicons/core-free-icons/AnalyticsUpIcon';
import Calendar03Icon from '@hugeicons/core-free-icons/Calendar03Icon';
import CheckListIcon from '@hugeicons/core-free-icons/CheckListIcon';
import Home03Icon from '@hugeicons/core-free-icons/Home03Icon';
import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon';
import MapsLocation01Icon from '@hugeicons/core-free-icons/MapsLocation01Icon';
import MoreHorizontalIcon from '@hugeicons/core-free-icons/MoreHorizontalIcon';
import PackageIcon from '@hugeicons/core-free-icons/PackageIcon';
import UserCircleIcon from '@hugeicons/core-free-icons/UserCircleIcon';
import Wallet01Icon from '@hugeicons/core-free-icons/Wallet01Icon';
import WashingMachineIcon from '@hugeicons/core-free-icons/WashingMachineIcon';

export const tabs = {
  home: { label: 'Home', icon: Home03Icon },
  orders: { label: 'Orders', icon: PackageIcon },
  machines: { label: 'Machines', icon: WashingMachineIcon },
  reports: { label: 'Reports', icon: AnalyticsUpIcon },
  more: { label: 'More', icon: MoreHorizontalIcon },
  book: { label: 'Book', icon: Calendar03Icon },
  inbox: { label: 'Inbox', icon: Mail01Icon },
  profile: { label: 'Profile', icon: UserCircleIcon },
  tasks: { label: 'Tasks', icon: CheckListIcon },
  map: { label: 'Map', icon: MapsLocation01Icon },
  cash: { label: 'Cash', icon: Wallet01Icon },
  scan: { label: 'Scan', icon: PackageIcon },
  history: { label: 'History', icon: Calendar03Icon },
};

export type Tab = keyof typeof tabs;
const extra = {
  owner: ['branches', 'new-load', 'customers', 'pricing', 'profile', 'shops', 'book', 'inbox', 'inventory', 'staff', 'finances', 'settings', 'billing', 'help'],
  client: ['shops', 'help'],
  rider: ['shops', 'help'],
  staff: ['shops', 'new-load', 'customers', 'inbox', 'finances', 'profile', 'help'],
  attendant: ['shops', 'help'],
} as const;

export type Destination = Tab | typeof extra[Role][number];
type RoleDefinition = { label: string; tabs: readonly Tab[] };
export const roles = {
  owner: { label: 'Owner', tabs: ['home', 'orders', 'machines', 'reports', 'more'] },
  client: { label: 'Client', tabs: ['home', 'orders', 'book', 'inbox', 'profile'] },
  rider: { label: 'Rider', tabs: ['home', 'tasks', 'map', 'cash', 'profile'] },
  staff: { label: 'Staff', tabs: ['home', 'orders', 'scan', 'machines', 'more'] },
  attendant: { label: 'Attendant', tabs: ['tasks', 'machines', 'scan', 'history', 'profile'] },
} satisfies Record<string, RoleDefinition>;
export type Role = keyof typeof roles;
export const roleOptions: Role[] = ['owner', 'client', 'rider', 'staff', 'attendant'];

export function isRole(value: string): value is Role {
  return Object.hasOwn(roles, value);
}

export function isRoleTab(role: Role, value: string): value is Destination {
  return roles[role].tabs.some((tab) => tab === value) || extra[role].some((destination) => destination === value);
}

export function activeTab(role: Role, destination?: string) {
  if (destination === 'new-load') return 'orders';
  if (destination && extra[role].some((item) => item === destination) && !roles[role].tabs.some((item) => item === destination)) {
    return role === 'owner' || role === 'staff' ? 'more' : 'profile';
  }
  return destination;
}

export function workspaceHref(role: Role, tab: Destination = roles[role].tabs[0]) {
  return { pathname: '/workspace/[role]/[tab]' as const, params: { role, tab } };
}
