import { LayoutDashboard, LogOut, Truck, Users, Warehouse } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'
import { roleLabel } from '../utils/format'

type Props = {
  open: boolean
  onClose: () => void
}

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'AUDITOR'] as const },
  { to: '/warehouse', label: 'Warehouse', icon: Warehouse, roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] as const },
  { to: '/shuttle', label: 'Shuttle', icon: Truck, roles: ['ADMIN', 'AUDITOR', 'TECHNICIAN'] as const },
  { to: '/users', label: 'User management', icon: Users, roles: ['ADMIN'] as const },
]

export default function Sidebar({ open, onClose }: Props) {
  const { user, hasRole, logout } = useAuth()
  const visibleLinks = links.filter((link) => hasRole(...link.roles))

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-label="Close navigation"
          onClick={onClose}
        />
      ) : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/8 bg-ink-900/95 p-5 backdrop-blur-md transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.24em] text-amber-300 uppercase">Northbay WMS</p>
          <h1 className="mt-1 text-xl font-semibold text-white">Warehouse Control</h1>
        </div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Primary">
          {visibleLinks.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-400 text-ink-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon size={18} aria-hidden="true" />
                {link.label}
              </NavLink>
            )
          })}
        </nav>
        <div className="rounded-2xl border border-white/8 bg-ink-800 p-4">
          <p className="text-sm font-medium text-white">{user?.username}</p>
          <p className="mt-1 text-xs text-amber-300">{user ? roleLabel(user.role) : ''}</p>
          <button
            type="button"
            className="mt-4 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white"
            onClick={logout}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
