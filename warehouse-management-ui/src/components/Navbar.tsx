import { Menu } from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { roleLabel } from '../utils/format'

type Props = {
  title: string
  onMenu: () => void
}

export default function Navbar({ title, onMenu }: Props) {
  const { user, logout } = useAuth()

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/8 bg-ink-950/80 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded-lg border border-white/10 p-2 text-slate-200 lg:hidden"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div>
          <p className="text-xs tracking-[0.18em] text-slate-500 uppercase">Operations</p>
          <h1 className="text-lg font-semibold text-white">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
          {user ? roleLabel(user.role) : 'Guest'}
        </span>
        <button
          type="button"
          className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-slate-200 hover:bg-white/5"
          onClick={logout}
        >
          Logout
        </button>
      </div>
    </header>
  )
}
