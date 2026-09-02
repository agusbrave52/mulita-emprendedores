// Formateo de números para Uruguay (separador de miles ".", decimal ",")

const pesos = new Intl.NumberFormat('es-UY', {
  style: 'currency',
  currency: 'UYU',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const numero = new Intl.NumberFormat('es-UY', { maximumFractionDigits: 2 })

export function money(n) {
  const v = Number(n)
  return pesos.format(Number.isFinite(v) ? v : 0)
}

/**
 * Igual que money() pero con más decimales cuando el valor es chiquito.
 * Sirve para precios por gramo: $0,049 es más útil que $0,05.
 */
export function moneyFino(n) {
  const v = Number(n)
  if (!Number.isFinite(v)) return pesos.format(0)
  if (v !== 0 && Math.abs(v) < 1) {
    return new Intl.NumberFormat('es-UY', {
      style: 'currency',
      currency: 'UYU',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(v)
  }
  return pesos.format(v)
}

export function num(n, decimales = 2) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '0'
  return new Intl.NumberFormat('es-UY', { maximumFractionDigits: decimales }).format(v)
}

export function pct(n) {
  const v = Number(n)
  return `${numero.format(Number.isFinite(v) ? v : 0)}%`
}

/**
 * Fecha de solo día, guardada como 'AAAA-MM-DD'.
 *
 * OJO con hacer new Date('2026-09-12'): JavaScript lo interpreta en UTC,
 * y en Uruguay (UTC−3) eso muestra el día ANTERIOR. Por eso se parte
 * el texto a mano y se arma la fecha en hora local.
 */
export function fechaCorta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').trim())
  if (!m) return String(iso ?? '')
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('es-UY', { day: '2-digit', month: 'short' })
}

export function fecha(ts) {
  if (!ts) return ''
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-UY', { day: '2-digit', month: 'short', year: 'numeric' })
}
