import type { WarehouseLocation } from '../types'

const COLUMNS = ['A', 'B', 'C', 'D', 'E'] as const
const ROWS = [1, 2, 3, 4, 5] as const

type Props = {
  locations: WarehouseLocation[]
  selectedCode?: string | null
  onSelect: (location: WarehouseLocation) => void
}

export default function WarehouseMap({ locations, selectedCode, onSelect }: Props) {
  const byCode = new Map(locations.map((location) => [location.location_code, location]))

  return (
    <section className="min-w-0 rounded-2xl border border-white/8 bg-ink-800/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Warehouse map</h2>
          <p className="text-sm text-slate-400">Live occupancy across A1–E5. Refreshes every 5 seconds.</p>
        </div>
        <ul className="flex flex-wrap gap-3 text-xs text-slate-300" aria-label="Map legend">
          <Legend swatch="bg-emerald-500" label="Free storage" />
          <Legend swatch="bg-red-500" label="Occupied storage" />
          <Legend swatch="bg-amber-400" label="A1 transfer" />
        </ul>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[34rem]">
          <div className="mb-2 grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] gap-2 text-center text-xs font-semibold tracking-[0.2em] text-slate-500">
            <span />
            {COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>
          {ROWS.map((row) => (
            <div key={row} className="mb-2 grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] gap-2">
              <div className="flex items-center justify-center text-xs font-semibold tracking-[0.2em] text-slate-500">
                {row}
              </div>
              {COLUMNS.map((column) => {
                const code = `${column}${row}`
                const location = byCode.get(code)
                if (!location) {
                  return (
                    <div
                      key={code}
                      className="flex min-h-20 items-center justify-center rounded-xl border border-dashed border-white/10 text-xs text-slate-500"
                    >
                      {code}
                    </div>
                  )
                }
                const isTransfer = location.location_type === 'TRANSFER' || location.location_code === 'A1'
                const selected = selectedCode === location.location_code
                const statusText = isTransfer
                  ? 'transfer point'
                  : location.is_occupied
                    ? `occupied${location.pallet ? `, pallet ${location.pallet.pallet_number}` : ''}`
                    : 'free'
                return (
                  <button
                    key={code}
                    type="button"
                    className={`grid-cell min-h-20 rounded-xl border p-2 text-left transition ${
                      isTransfer
                        ? 'border-amber-400/40 bg-amber-400/15'
                        : location.is_occupied
                          ? 'border-red-400/30 bg-red-500/20'
                          : 'border-emerald-400/25 bg-emerald-500/15'
                    } ${selected ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-ink-900' : 'hover:brightness-110'}`}
                    onClick={() => onSelect(location)}
                    aria-label={`Location ${location.location_code}, ${statusText}`}
                    aria-pressed={selected}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-sm font-semibold text-white">{location.location_code}</span>
                      <span className="text-[10px] font-semibold tracking-wide text-slate-200 uppercase">
                        {isTransfer ? 'Transfer' : location.is_occupied ? 'Occupied' : 'Free'}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-slate-200">
                      {isTransfer
                        ? 'Inbound / outbound bay'
                        : location.pallet
                          ? location.pallet.product_name
                          : 'Available storage'}
                    </p>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${swatch}`} aria-hidden="true" />
      {label}
    </li>
  )
}
