import {
  LayoutDashboard,
  TrendingUp,
  HandCoins,
  Receipt,
  Tags,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  /** Shorter label for tight spots (bottom bar). */
  short?: string;
  href: string;
  icon: LucideIcon;
  /** One line on what the place is for, used in the More sheet and tooltips. */
  hint?: string;
}

export const navigation: NavItem[] = [
  { name: 'Dashboard', short: 'Home', href: '/', icon: LayoutDashboard, hint: 'Net worth and this month' },
  { name: 'Spending', short: 'Spend', href: '/spending', icon: Receipt, hint: 'Every expense, by day' },
  { name: 'Assets', href: '/assets', icon: TrendingUp, hint: 'Accounts, investments, CPF' },
  { name: 'Categories', href: '/categories', icon: Tags, hint: 'Budgets per category' },
  { name: 'Subscriptions', href: '/subscriptions', icon: CalendarDays, hint: 'Recurring payments' },
  { name: 'Loans', href: '/loans', icon: HandCoins, hint: 'Money you have lent' },
];

export function isActivePath(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
}

// Bottom tab bar (phones, unfolded Duo portrait): two tabs, Add, one tab,
// More. Everything else lives in the More sheet.
export const mobileCoreNav: NavItem[] = [navigation[0], navigation[1]];
export const mobileCoreNavEnd: NavItem[] = [navigation[2]];
export const mobileMoreNav: NavItem[] = navigation.slice(3);
