export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

export function roleLabel(role: string): string {
  switch (role) {
    case 'ADMIN':
      return 'Admin'
    case 'AUDITOR':
      return 'Auditor'
    case 'TECHNICIAN':
      return 'Technician'
    default:
      return role
  }
}
