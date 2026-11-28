import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Activity, Boxes, PackagePlus, RefreshCw, Warehouse as WarehouseIcon } from 'lucide-react'

import AppLayout from './components/AppLayout'
import PalletDetails from './components/PalletDetails'
import PalletForm from './components/PalletForm'
import ConfirmDialog from './components/ConfirmDialog'
import ProtectedRoute from './components/ProtectedRoute'
import StatCard from './components/StatCard'
import WarehouseMap from './components/WarehouseMap'
import { AuthProvider, homePathFor, useAuth } from './context/AuthContext'
import { ToastProvider, useToast } from './context/ToastContext'
import Login from './pages/Login'
import { usersApi, warehouseApi } from './services/api'
import type { DashboardHistory, DashboardSummary, Pallet, ShuttleStatus, User, WarehouseLocation, WarehouseMapData } from './types'
import { getApiErrorMessage } from './utils/errors'
import { formatDateTime, roleLabel } from './utils/format'

function Loading({ label = 'Loading warehouse data…' }: { label?: string }) {
  return <div className="rounded-2xl border border-white/8 bg-ink-800/70 p-8 text-center text-sm text-slate-400">{label}</div>
}

function ErrorMessage({ message, retry }: { message: string; retry?: () => void }) {
  return <div className="rounded-2xl border border-red-400/20 bg-red-950/30 p-4 text-sm text-red-200" role="alert">{message}{retry ? <button className="ml-3 underline" onClick={retry}>Retry</button> : null}</div>
}

function WarehousePage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const [data, setData] = useState<WarehouseMapData | null>(null)
  const [selected, setSelected] = useState<WarehouseLocation | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [destination, setDestination] = useState<string | undefined>()
  const [busy, setBusy] = useState(false)
  const [palletToUnload, setPalletToUnload] = useState<Pallet | null>(null)

  const refresh = useCallback(async () => {
    try {
      const response = await warehouseApi.getMap()
      setData(response.data)
      setSelected((current) => current ? response.data.locations.find((item) => item.location_code === current.location_code) ?? null : null)
      setError(null)
    } catch (err) { setError(getApiErrorMessage(err, 'Unable to load the warehouse map.')) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void refresh(); const timer = window.setInterval(() => void refresh(), 5000); return () => window.clearInterval(timer) }, [refresh])

  async function unload(pallet: Pallet) {
    if (!selected) return
    setBusy(true)
    try { await warehouseApi.unloadPallet(selected.location_code); notify(`Pallet ${pallet.pallet_number} unloaded.`); setPalletToUnload(null); await refresh() }
    catch (err) { notify(getApiErrorMessage(err, 'Unable to unload pallet.'), 'error') }
    finally { setBusy(false) }
  }

  const canOperate = user?.role === 'ADMIN' || user?.role === 'TECHNICIAN'
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-semibold text-white">Warehouse floor</h2><p className="mt-1 text-sm text-slate-400">Live storage occupancy and pallet operations.</p></div><div className="flex gap-2"><button onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5"><RefreshCw size={16}/> Refresh</button>{canOperate ? <button onClick={() => { setDestination(undefined); setFormOpen(true) }} className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-sm font-semibold text-ink-950"><PackagePlus size={16}/> Load pallet</button> : null}</div></div>
    {error ? <ErrorMessage message={error} retry={() => void refresh()}/> : null}
    {loading && !data ? <Loading/> : data ? <><div className="grid gap-4 sm:grid-cols-3"><StatCard label="Storage locations" value={data.storage_locations} icon={WarehouseIcon}/><StatCard label="Occupied" value={data.occupied_count} hint={`${data.occupancy_percentage}% capacity`} icon={Boxes}/><StatCard label="Available" value={data.free_count} hint={`Transfer point ${data.transfer_location}`} icon={Activity}/></div><div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]"><WarehouseMap locations={data.locations} selectedCode={selected?.location_code} onSelect={setSelected}/><PalletDetails location={selected} canOperate={canOperate && !busy} onLoad={() => { setDestination(selected?.location_code); setFormOpen(true) }} onUnload={setPalletToUnload}/></div><PalletForm open={formOpen} locations={data.locations} defaultDestination={destination} onClose={() => setFormOpen(false)} onSuccess={() => { notify('Pallet loaded successfully.'); void refresh() }}/><ConfirmDialog open={Boolean(palletToUnload)} title="Unload pallet?" description={palletToUnload ? `This will remove ${palletToUnload.pallet_number} from ${selected?.location_code} and preserve its history.` : undefined} confirmLabel="Unload pallet" tone="danger" loading={busy} onCancel={() => setPalletToUnload(null)} onConfirm={() => { if (palletToUnload) void unload(palletToUnload) }}/></> : null}
  </div>
}

function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [history, setHistory] = useState<DashboardHistory | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => { try { const [s, h] = await Promise.all([warehouseApi.getDashboardSummary(), warehouseApi.getDashboardHistory()]); setSummary(s.data); setHistory(h.data); setError(null) } catch (err) { setError(getApiErrorMessage(err, 'Unable to load dashboard data.')) } }, [])
  useEffect(() => { void load() }, [load])
  return <div className="space-y-5"><div><h2 className="text-2xl font-semibold text-white">Operations dashboard</h2><p className="mt-1 text-sm text-slate-400">Current warehouse capacity and recent activity.</p></div>{error ? <ErrorMessage message={error} retry={() => void load()}/> : null}{!summary ? <Loading/> : <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Storage bays" value={summary.total_storage_locations} icon={WarehouseIcon}/><StatCard label="Occupied" value={summary.occupied_count} icon={Boxes}/><StatCard label="Free" value={summary.free_count} icon={Activity}/><StatCard label="Occupancy" value={`${summary.occupancy_percentage}%`} icon={Activity}/></div><section className="rounded-2xl border border-white/8 bg-ink-800/70 p-5"><h3 className="text-lg font-semibold text-white">Recent pallets</h3>{summary.pallets.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Pallet</th><th>Product</th><th>Quantity</th><th>Location</th><th>Loaded</th></tr></thead><tbody className="divide-y divide-white/5 text-slate-200">{summary.pallets.map((pallet) => <tr key={pallet.id}><td className="py-3 font-medium">{pallet.pallet_number}</td><td>{pallet.product_name}</td><td>{pallet.quantity}</td><td>{pallet.location_code ?? '—'}</td><td>{formatDateTime(pallet.loaded_at)}</td></tr>)}</tbody></table></div> : <p className="mt-3 text-sm text-slate-400">No active pallets.</p>}</section>{history ? <section className="rounded-2xl border border-white/8 bg-ink-800/70 p-5"><h3 className="font-semibold text-white">Seven-day occupancy</h3><p className="mt-1 text-sm text-slate-400">Recorded daily occupied storage bays, including today’s live snapshot.</p><div className="mt-5 flex h-56 items-end gap-2 sm:gap-4">{history.history.map((point) => { const barHeight = `${Math.max(8, (point.occupied_count / 24) * 100)}%`; return <div key={point.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-xs text-slate-300">{point.occupied_count}</span><div className="w-full max-w-12 rounded-t-lg bg-amber-400/90" style={{ height: barHeight }} title={`${point.occupied_count} of 24 bays occupied`}/><span className="text-[10px] text-slate-400">{point.date.slice(5)}</span></div> })}</div></section> : null}</>}</div>
}

function ShuttlePage() {
  const [status, setStatus] = useState<ShuttleStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => { try { const response = await warehouseApi.getShuttle(); setStatus(response.data); setError(null) } catch (err) { setError(getApiErrorMessage(err, 'Unable to load shuttle status.')) } }, [])
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 10000); return () => window.clearInterval(timer) }, [load])
  return <div className="space-y-5"><div><h2 className="text-2xl font-semibold text-white">Shuttle status</h2><p className="mt-1 text-sm text-slate-400">Live automated shuttle telemetry.</p></div>{error ? <ErrorMessage message={error} retry={() => void load()}/> : null}{!status ? <Loading label="Loading shuttle status…"/> : <section className="max-w-xl rounded-2xl border border-white/8 bg-ink-800/70 p-6"><div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-widest text-slate-400">Shuttle</p><h3 className="mt-1 text-2xl font-semibold text-white">{status.shuttle_identifier}</h3></div><span className="rounded-full bg-emerald-400/15 px-3 py-1 text-sm text-emerald-300">{status.status}</span></div><p className="mt-6 text-sm text-slate-400">Battery</p><p className="mt-1 text-3xl font-semibold text-white">{status.battery_percentage}%</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-ink-950"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.max(0, Math.min(100, status.battery_percentage))}%` }}/></div></section>}</div>
}

function UsersPage() {
  const { notify } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'AUDITOR' | 'TECHNICIAN'>('TECHNICIAN')
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => { try { const response = await usersApi.list(); setUsers(response.data); setError(null) } catch (err) { setError(getApiErrorMessage(err, 'Unable to load users.')) } }, [])
  useEffect(() => { void load() }, [load])
  async function create(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setLoading(true); try { await usersApi.create({ username: username.trim(), password, role }); setUsername(''); setPassword(''); notify('User created.'); await load() } catch (err) { notify(getApiErrorMessage(err, 'Unable to create user.'), 'error') } finally { setLoading(false) } }
  async function toggle(user: User) { try { await usersApi.update(user.id, { is_active: !user.is_active }); notify(user.is_active ? 'User deactivated.' : 'User activated.'); await load() } catch (err) { notify(getApiErrorMessage(err, 'Unable to update user.'), 'error') } }
  return <div className="space-y-5"><div><h2 className="text-2xl font-semibold text-white">User management</h2><p className="mt-1 text-sm text-slate-400">Create and manage warehouse operator access.</p></div>{error ? <ErrorMessage message={error} retry={() => void load()}/> : null}<form onSubmit={(event) => void create(event)} className="grid gap-3 rounded-2xl border border-white/8 bg-ink-800/70 p-5 sm:grid-cols-2 xl:grid-cols-4"><input required minLength={1} placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-white"/><input required minLength={8} type="password" placeholder="Temporary password" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-white"/><select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2 text-white"><option value="TECHNICIAN">Technician</option><option value="AUDITOR">Auditor</option></select><button disabled={loading} className="rounded-xl bg-amber-400 px-4 py-2 font-semibold text-ink-950 disabled:opacity-60">{loading ? 'Creating…' : 'Create user'}</button></form><section className="overflow-x-auto rounded-2xl border border-white/8 bg-ink-800/70 p-5"><h3 className="font-semibold text-white">Team accounts</h3><table className="mt-4 w-full min-w-[32rem] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="pb-3">Username</th><th>Role</th><th>Status</th><th/></tr></thead><tbody className="divide-y divide-white/5">{users.map((user) => <tr key={user.id}><td className="py-3 text-white">{user.username}</td><td className="text-slate-300">{roleLabel(user.role)}</td><td className="text-slate-300">{user.is_active ? 'Active' : 'Inactive'}</td><td className="text-right"><button onClick={() => void toggle(user)} className="text-amber-300 hover:text-amber-200">{user.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table>{users.length === 0 ? <p className="py-4 text-sm text-slate-400">No users found.</p> : null}</section></div>
}

function AppRoutes() {
  const { user } = useAuth()
  return <Routes><Route path="/login" element={<Login/>}/><Route element={<ProtectedRoute><AppLayout/></ProtectedRoute>}><Route index element={<Navigate to={user ? homePathFor(user.role) : '/login'} replace/>}/><Route path="dashboard" element={<ProtectedRoute roles={['ADMIN', 'AUDITOR']}><DashboardPage/></ProtectedRoute>}/><Route path="warehouse" element={<WarehousePage/>}/><Route path="shuttle" element={<ShuttlePage/>}/><Route path="users" element={<ProtectedRoute roles={['ADMIN']}><UsersPage/></ProtectedRoute>}/></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>
}

export default function App() {
  return <AuthProvider><ToastProvider><BrowserRouter><AppRoutes/></BrowserRouter></ToastProvider></AuthProvider>
}

