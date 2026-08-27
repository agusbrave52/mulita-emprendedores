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

export function fecha(ts) {
  if (!ts) return ''
  const d = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-UY', { day: '2-digit', month: 'short', year: 'numeric' })
}
