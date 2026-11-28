import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import Navbar from './Navbar'
import Sidebar from './Sidebar'

const titles: Record<string, string> = {
  '/dashboard': 'Auditor dashboard',
  '/warehouse': 'Warehouse floor',
  '/shuttle': 'Shuttle status',
  '/users': 'User management',
}

export default function AppLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const title = titles[location.pathname] ?? 'Warehouse Management'

  return (
    <div className="min-h-screen bg-ink-950 lg:flex">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="min-w-0 flex-1">
        <Navbar title={title} onMenu={() => setOpen(true)} />
        <main className="px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
