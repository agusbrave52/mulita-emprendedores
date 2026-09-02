// ============================================================
//  TÍTULOS DE LAS COPIAS
//
//  Una copia lleva el crédito en el nombre: "Scones de queso
//  (copia de Ana)". Se ve en la lista, en la pantalla y en el
//  buscador, sin que haya que abrir nada.
//
//  Y como el título de una copia queda congelado por las reglas
//  de Firestore, este texto se escribe UNA sola vez y no se
//  puede corregir después. Por eso vale la pena que salga bien:
//  que entre en el límite, que no corte a la mitad, y que si no
//  sabemos quién es el autor no quede un "(copia de )" vacío.
// ============================================================

const MAX_TITULO = 120 // el mismo tope que valida firestore.rules
const MAX_AUTOR = 40

/** Cómo nombramos al autor: su nombre, y si no tiene, su @usuario. */
export function nombreDeAutor(autor) {
  const nombre = String(autor?.nombre ?? '').trim()
  if (nombre) return nombre.slice(0, MAX_AUTOR)
  const usuario = String(autor?.usuario ?? '').trim()
  return usuario ? `@${usuario.slice(0, MAX_AUTOR - 1)}` : ''
}

/**
 * El título que lleva una copia.
 * Recorta el título original —no el crédito— si no entra.
 */
export function tituloDeCopia(titulo, autor) {
  const base = String(titulo ?? '').trim() || 'Receta'
  const quien = nombreDeAutor(autor)
  const sufijo = quien ? ` (copia de ${quien})` : ' (copia)'

  const espacio = MAX_TITULO - sufijo.length
  if (base.length <= espacio) return base + sufijo

  // Se recorta el original, nunca el crédito: si algo se pierde,
  // que no sea de quién es la receta.
  return base.slice(0, Math.max(1, espacio - 1)).trimEnd() + '…' + sufijo
}

/**
 * El título sin la marca de copia.
 *
 * Sirve para el presupuesto: al cliente le mandás "Scones de queso",
 * no "Scones de queso (copia de Ana)". De quién es la receta es
 * información tuya, no del cliente.
 */
export function tituloSinMarcaDeCopia(titulo) {
  return String(titulo ?? '')
    .replace(/\s*\(copia(?:\s+de\s+[^)]*)?\)\s*$/i, '')
    .replace(/…$/, '')
    .trim()
}
