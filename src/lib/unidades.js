// ============================================================
//  Manejo de unidades.
//  Toda la app trabaja internamente en UNIDADES BASE:
//    peso     -> gramos (g)
//    volumen  -> mililitros (ml)
//    conteo   -> unidad
//  Así podés cargar "1 kg de harina" y usar "250 g" en la receta
//  sin que las cuentas se rompan.
// ============================================================

export const UNIDADES = [
  { valor: 'g', etiqueta: 'gramos (g)', tipo: 'peso', aBase: 1 },
  { valor: 'kg', etiqueta: 'kilos (kg)', tipo: 'peso', aBase: 1000 },
  { valor: 'ml', etiqueta: 'mililitros (ml)', tipo: 'volumen', aBase: 1 },
  { valor: 'l', etiqueta: 'litros (l)', tipo: 'volumen', aBase: 1000 },
  { valor: 'unidad', etiqueta: 'unidades', tipo: 'conteo', aBase: 1 },
]

const PORVALOR = Object.fromEntries(UNIDADES.map((u) => [u.valor, u]))

export function infoUnidad(unidad) {
  return PORVALOR[unidad] ?? null
}

export function tipoDeUnidad(unidad) {
  return PORVALOR[unidad]?.tipo ?? null
}

/** Convierte una cantidad a su unidad base (g, ml o unidad). */
export function aBase(cantidad, unidad) {
  const info = PORVALOR[unidad]
  if (!info) throw new Error(`Unidad desconocida: ${unidad}`)
  return Number(cantidad) * info.aBase
}

/** Unidad base correspondiente a una unidad dada. */
export function unidadBase(unidad) {
  const tipo = tipoDeUnidad(unidad)
  if (tipo === 'peso') return 'g'
  if (tipo === 'volumen') return 'ml'
  return 'unidad'
}

/** ¿Se pueden mezclar estas dos unidades? (no se puede pasar de ml a g) */
export function sonCompatibles(a, b) {
  const ta = tipoDeUnidad(a)
  const tb = tipoDeUnidad(b)
  return ta !== null && ta === tb
}

/** Unidades que se pueden elegir para usar un ingrediente comprado en `unidad`. */
export function unidadesCompatibles(unidad) {
  const tipo = tipoDeUnidad(unidad)
  return UNIDADES.filter((u) => u.tipo === tipo)
}
