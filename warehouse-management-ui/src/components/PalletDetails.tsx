import { Package } from 'lucide-react'

import type { Pallet, WarehouseLocation } from '../types'
import { formatDateTime } from '../utils/format'

type Props = {
  location: WarehouseLocation | null
  canOperate?: boolean
  onLoad?: () => void
  onUnload?: (pallet: Pallet) => void
}

export default function PalletDetails({ location, canOperate = false, onLoad, onUnload }: Props) {
  if (!location) {
    return (
      <aside className="rounded-2xl border border-white/8 bg-ink-800/70 p-5 text-slate-400">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-slate-300 uppercase">
          Location details
        </h2>
        <p className="mt-3 text-sm">Select a cell on the warehouse map to inspect it.</p>
      </aside>
    )
  }

  const pallet = location.pallet
  const isTransfer = location.location_type === 'TRANSFER' || location.location_code === 'A1'
  const statusLabel = isTransfer
    ? 'Transfer point'
    : location.is_occupied
      ? 'Occupied storage'
      : 'Empty storage'

  return (
    <aside className="rounded-2xl border border-white/8 bg-ink-800/70 p-5">
      <p className="text-xs font-medium tracking-[0.16em] text-slate-400 uppercase">Location</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold text-white">{location.location_code}</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isTransfer
              ? 'bg-amber-400/15 text-amber-300'
              : location.is_occupied
                ? 'bg-red-400/15 text-red-300'
                : 'bg-emerald-400/15 text-emerald-300'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {!pallet ? (
        <p className="mt-4 text-sm text-slate-400">
          {isTransfer
            ? 'A1 is a transient transfer point and is never used as a storage destination.'
            : 'This location is empty. No active pallet is assigned.'}
        </p>
      ) : (
        <dl className="mt-5 grid grid-cols-1 gap-3 text-sm">
          <Detail label="Pallet number" value={pallet.pallet_number} />
          <Detail label="Barcode" value={pallet.barcode} />
          <Detail label="Product" value={pallet.product_name} />
          <Detail label="Quantity" value={String(pallet.quantity)} />
          <Detail label="Location" value={location.location_code} />
          <Detail label="Loaded" value={formatDateTime(pallet.loaded_at)} />
        </dl>
      )}

      {canOperate && !isTransfer ? (
        <div className="mt-5">
          {pallet ? (
            <button
              type="button"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-400 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-red-300"
              onClick={() => onUnload?.(pallet)}
            >
              <Package size={16} aria-hidden="true" />
              Unload pallet
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-ink-950 hover:bg-amber-300"
              onClick={onLoad}
            >
              Load pallet here
            </button>
          )}
        </div>
      ) : null}
    </aside>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-ink-900/80 px-3 py-2">
      <dt className="text-xs tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-1 font-medium text-slate-100">{value}</dd>
    </div>
  )
}
