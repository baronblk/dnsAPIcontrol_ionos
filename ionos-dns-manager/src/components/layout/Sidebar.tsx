import { NavLink, useNavigate } from 'react-router-dom'
import { Globe, Globe2, Radio, Settings, ChevronLeft, ChevronRight, Menu, X, ShieldCheck, UserCircle, LogOut, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

interface NavItem {
  to: string
  label: string
  icon: React.ElementType
  end?: boolean
}

interface NavSection {
  label: string
  items: NavItem[]
}

function buildNavSections(isAdmin: boolean): NavSection[] {
  return [
    {
      label: 'DNS',
      items: [
        { to: '/', label: 'DNS Zones', icon: Globe, end: true },
        { to: '/dyndns', label: 'Dynamic DNS', icon: Radio },
      ],
    },
    {
      label: 'Verwaltung',
      items: [
        { to: '/domains', label: 'Domains', icon: Globe2 },
        { to: '/certificates', label: 'SSL Certificates', icon: ShieldCheck },
        ...(isAdmin ? [{ to: '/users', label: 'Users', icon: Users }] : []),
      ],
    },
  ]
}

const settingsItem: NavItem = { to: '/settings', label: 'Settings', icon: Settings }
const profileItem: NavItem = { to: '/profile', label: 'Profile', icon: UserCircle }

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

function NavLinkItem({ item, collapsed, onClick }: { item: NavItem; collapsed: boolean; onClick?: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
          'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
          isActive && 'bg-sidebar-accent text-sidebar-accent-foreground font-semibold',
          collapsed && 'justify-center px-2',
        )
      }
      onClick={onClick}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  )
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: SidebarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleNavClick = () => { if (mobileOpen) onMobileClose() }
  const navSections = buildNavSections(user?.role === 'admin')

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onMobileClose} />
      )}

      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300',
          'md:static md:z-auto',
          collapsed ? 'w-16' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        <div className={cn('flex items-center h-14 px-3 border-b border-sidebar-border', collapsed ? 'justify-center' : 'justify-between')}>
          {!collapsed && (
            <span className="font-semibold text-sidebar-foreground text-sm truncate">
              IONOS DNS Manager
            </span>
          )}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden text-sidebar-foreground hover:bg-sidebar-accent" onClick={onMobileClose}>
              <X className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 hidden md:flex text-sidebar-foreground hover:bg-sidebar-accent" onClick={onToggle}>
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <nav className="flex-1 p-2 space-y-4">
          {navSections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <span className="px-3 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                  {section.label}
                </span>
              )}
              <div className={cn('space-y-0.5', !collapsed && 'mt-1')}>
                {section.items.map((item) => (
                  <NavLinkItem key={item.to} item={item} collapsed={collapsed} onClick={handleNavClick} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-sidebar-border space-y-0.5">
          <NavLinkItem item={profileItem} collapsed={collapsed} onClick={handleNavClick} />
          <NavLinkItem item={settingsItem} collapsed={collapsed} onClick={handleNavClick} />

          {!collapsed && user && (
            <div className="flex items-center justify-between px-3 py-1.5 mt-0.5">
              <span className="text-xs text-sidebar-foreground/60 truncate">{user.username}</span>
              <button
                type="button"
                onClick={() => { void handleLogout() }}
                className="text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {collapsed && (
            <button
              type="button"
              onClick={() => { void handleLogout() }}
              className="flex w-full items-center justify-center px-2 py-2 rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>
    </>
  )
}

export function SidebarToggleButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden" onClick={onClick}>
      <Menu className="h-4 w-4" />
    </Button>
  )
}
