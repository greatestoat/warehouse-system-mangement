import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { warehouseApi } from '../services/api'
import type { LoadPalletPayload, WarehouseLocation } from '../types'
import { getApiErrorMessage, getFieldErrors } from '../utils/errors'

type Props = {
  open: boolean
  locations: WarehouseLocation[]
  defaultDestination?: string
  onClose: () => void
  onSuccess: () => void
}

const emptyForm = {
  pallet_number: '',
  barcode: '',
  product_name: '',
  quantity: '',
  destination: '',
}

export default function PalletForm({ open, locations, defaultDestination, onClose, onSuccess }: Props) {
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initializedWhileOpen = useRef(false)

  const destinations = useMemo(
    () =>
      locations.filter(
        (location) =>
          location.location_type === 'STORAGE' &&
          location.location_code !== 'A1' &&
          !location.is_occupied,
      ),
    [locations],
  )

  useEffect(() => {
    if (!open) {
      initializedWhileOpen.current = false
      return
    }
    // The warehouse map polls every few seconds, which changes `destinations`.
    // Initialize once per opening so that a poll does not erase in-progress input.
    if (initializedWhileOpen.current) return
    initializedWhileOpen.current = true
    setForm({
      ...emptyForm,
      destination: defaultDestination && destinations.some((item) => item.location_code === defaultDestination)
        ? defaultDestination
        : '',
    })
    setFormError(null)
    setFieldErrors({})
  }, [open, defaultDestination, destinations])

  if (!open) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const quantity = Number(form.quantity)
    const nextErrors: Record<string, string> = {}
    if (!form.pallet_number.trim()) nextErrors.pallet_number = 'Pallet number is required.'
    if (!form.barcode.trim()) nextErrors.barcode = 'Barcode is required.'
    if (!form.product_name.trim()) nextErrors.product_name = 'Product name is required.'
    if (!Number.isInteger(quantity) || quantity < 1) nextErrors.quantity = 'Quantity must be a positive integer.'
    if (!form.destination) nextErrors.destination = 'Choose an empty storage location.'
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    const payload: LoadPalletPayload = {
      pallet_number: form.pallet_number.trim(),
      barcode: form.barcode.trim(),
      product_name: form.product_name.trim(),
      quantity,
      destination: form.destination,
    }

    setSubmitting(true)
    setFormError(null)
    try {
      await warehouseApi.loadPallet(payload)
      onSuccess()
      onClose()
    } catch (error) {
      setFieldErrors(getFieldErrors(error))
      setFormError(getApiErrorMessage(error, 'Unable to load pallet.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close load form" onClick={onClose} />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-ink-900 p-6 shadow-2xl"
      >
        <h2 className="text-xl font-semibold text-white">Load pallet</h2>
        <p className="mt-1 text-sm text-slate-400">
          Destination must be an empty storage bay. A1 cannot be used as storage.
        </p>

        <div className="mt-5 grid gap-4">
          <Field
            label="Pallet number"
            value={form.pallet_number}
            error={fieldErrors.pallet_number}
            onChange={(value) => setForm((current) => ({ ...current, pallet_number: value }))}
          />
          <Field
            label="Barcode"
            value={form.barcode}
            error={fieldErrors.barcode}
            onChange={(value) => setForm((current) => ({ ...current, barcode: value }))}
          />
          <Field
            label="Product name"
            value={form.product_name}
            error={fieldErrors.product_name}
            onChange={(value) => setForm((current) => ({ ...current, product_name: value }))}
          />
          <Field
            label="Quantity"
            type="number"
            value={form.quantity}
            error={fieldErrors.quantity}
            onChange={(value) => setForm((current) => ({ ...current, quantity: value }))}
          />
          <label className="block">
            <span className="mb-1.5 block text-sm text-slate-300">Destination location</span>
            <select
              className="w-full rounded-xl border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
              value={form.destination}
              onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
            >
              <option value="">Select empty storage</option>
              {destinations.map((location) => (
                <option key={location.location_code} value={location.location_code}>
                  {location.location_code}
                </option>
              ))}
            </select>
            {fieldErrors.destination ? (
              <span className="mt-1 block text-xs text-red-300">{fieldErrors.destination}</span>
            ) : null}
          </label>
        </div>

        {formError ? (
          <p className="mt-4 rounded-xl border border-red-400/20 bg-red-950/50 px-3 py-2 text-sm text-red-200">
            {formError}
          </p>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-200 hover:bg-white/5"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-ink-950 hover:bg-amber-300 disabled:opacity-60"
            disabled={submitting}
          >
            {submitting ? 'Loading pallet…' : 'Load pallet'}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  error,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  type?: string
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-slate-300">{label}</span>
      <input
        type={type}
        min={type === 'number' ? 1 : undefined}
        className="w-full rounded-xl border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : null}
    </label>
  )
}
