import {
  BarChart3,
  ClipboardCheck,
  Inbox,
  LayoutGrid,
  ListChecks,
  MapPinned,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  description: string
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Overview', icon: LayoutGrid, description: 'Operational summary across wards' },
  { href: '/reports', label: 'Live Reports', icon: Inbox, description: 'Incoming citizen submissions' },
  { href: '/wards', label: 'Ward Intelligence', icon: MapPinned, description: 'Location and ward distribution' },
  { href: '/issues', label: 'Issue Management', icon: ClipboardCheck, description: 'Review and update complaints' },
  { href: '/resolution', label: 'Resolution Tracking', icon: ListChecks, description: 'Progress toward resolution' },
  { href: '/analytics', label: 'Analytics', icon: BarChart3, description: 'Trends and distribution' },
  { href: '/settings', label: 'Settings', icon: Settings, description: 'Profile and account' },
]

export function activeNavItem(pathname: string): NavItem {
  return (
    NAV_ITEMS.find((item) => (item.href === '/' ? pathname === '/' : pathname.startsWith(item.href))) ?? NAV_ITEMS[0]
  )
}
