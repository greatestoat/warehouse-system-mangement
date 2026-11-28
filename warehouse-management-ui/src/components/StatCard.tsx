import type { LucideIcon } from 'lucide-react'

type Props = {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
}

export default function StatCard({ label, value, hint, icon: Icon }: Props) {
  return (
    <article className="rounded-2xl border border-white/8 bg-ink-800/80 p-5 shadow-lg shadow-black/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] text-slate-400 uppercase">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-white">{value}</p>
          {hint ? <p className="mt-2 text-sm text-slate-400">{hint}</p> : null}
        </div>
        <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
          <Icon size={22} aria-hidden="true" />
        </div>
      </div>
    </article>
  )
}
