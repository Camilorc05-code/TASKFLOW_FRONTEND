export const getGreeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

// Las fechas del backend llegan como "YYYY-MM-DD". `new Date("2026-12-01")`
// las interpreta como UTC y en zonas horarias negativas (Colombia, UTC-5)
// muestra el día anterior. Parseamos las fechas sin hora como locales.
export const parseDate = (value) => {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof value === 'string') {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (dateOnly) {
      return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    }
  }
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export const formatDate = (d) => {
  const date = parseDate(d)
  if (!date) return '—'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const isOverdue = (d, status) => {
  if (!d || status === 'done') return false
  const date = parseDate(d)
  if (!date) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

export const initial = (name = '') => String(name).trim().charAt(0).toUpperCase() || '?'

export const avatarGradient = (name = '') => {
  const gradients = [
    'linear-gradient(135deg,#7c6dfa,#00e5b3)',
    'linear-gradient(135deg,#ff5470,#ffb547)',
    'linear-gradient(135deg,#5b8fff,#7c6dfa)',
    'linear-gradient(135deg,#00e5b3,#5b8fff)',
    'linear-gradient(135deg,#ffb547,#ff5470)',
  ]
  const code = String(name).trim().charCodeAt(0)
  return gradients[(Number.isNaN(code) ? 0 : code) % gradients.length]
}

export const sameEmail = (a, b) =>
  (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase()

const INTERNAL_PATHS = [
  '/dashboard', '/board', '/tasks', '/teams', '/backlog',
  '/calendar', '/settings', '/invite/accept',
]

/** Solo permite rutas internas conocidas como destino de un redirect. */
export const safeRedirectPath = (value, fallback = '/dashboard') => {
  if (typeof value !== 'string') return fallback
  const pathname = value.split('?')[0]
  return INTERNAL_PATHS.includes(pathname) ? value : fallback
}
