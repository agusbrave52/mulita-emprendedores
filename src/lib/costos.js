// ============================================================
//  MOTOR DE CÁLCULO DE COSTOS
// ============================================================
//  Son funciones PURAS: entra un objeto, sale un objeto. No tocan
//  Firebase ni React. Por eso se pueden testear solas (costos.test.js)
//  y por eso podés confiar en los números.
//
//  Vocabulario que usamos:
//    - unidadesProducidas : cuántas piezas salen de la receta (ej. 24 scones)
//    - cantidadPorVenta   : cuántas piezas van juntas en cada venta (ej. bolsita de 3)
//    - precioPorVenta     : a cuánto vendés cada bolsita
// ============================================================

import { aBase, sonCompatibles } from './unidades.js'

// ------------------------------------------------------------
//  Tu trabajo no es un gasto como los otros
//
//  Gas, luz y packaging son plata que se va: la pagás y no vuelve.
//  Tu tiempo no: esa plata te la quedás vos. Son las dos cosas
//  que más se confunden, y separarlas es lo que permite decir
//  "esto te pagó las horas, y ADEMÁS te quedaron $870".
//
//  No se lo preguntamos aparte: si escribió "Mi tiempo: $1.200"
//  en otros costos, con eso alcanza. Es una deducción por el
//  nombre, así que puede fallar —alguien que escriba "sueldo" o
//  "yo" queda afuera—; por eso la pantalla nunca lo presenta
//  como un dato exacto.
// ------------------------------------------------------------
export const PISTAS_TIEMPO = ['tiempo', 'hora', 'mano de obra', 'trabajo', 'mi trabajo']

const sinTildes = (t) =>
  String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function esCostoDeTuTiempo(concepto) {
  const limpio = sinTildes(concepto)
  return PISTAS_TIEMPO.some((p) => limpio.includes(p))
}

/**
 * Precio por unidad base de un ingrediente comprado.
 * Ej: 1000 g de harina a $49  ->  0.049 $/g
 */
export function precioPorUnidadBase(ingrediente) {
  const cantidad = Number(ingrediente?.cantidad)
  const precio = Number(ingrediente?.precio)
  if (!Number.isFinite(cantidad) || cantidad <= 0) return 0
  if (!Number.isFinite(precio) || precio < 0) return 0
  return precio / aBase(cantidad, ingrediente.unidad)
}

/**
 * Costo de una línea de la receta.
 * @param linea       { cantidad, unidad }        -> lo que USÁS en la receta
 * @param ingrediente { cantidad, unidad, precio } -> lo que COMPRÁS
 */
export function costoDeLinea(linea, ingrediente) {
  if (!linea || !ingrediente) return 0
  if (!sonCompatibles(linea.unidad, ingrediente.unidad)) return 0
  const usado = aBase(Number(linea.cantidad) || 0, linea.unidad)
  return precioPorUnidadBase(ingrediente) * usado
}

/**
 * Cálculo completo de una receta.
 *
 * @param {Object} receta
 * @param {Array}  receta.ingredientes  [{ ingredienteId, nombre, cantidad, unidad }]
 * @param {number} receta.unidadesProducidas
 * @param {number} receta.cantidadPorVenta
 * @param {number} receta.precioPorVenta
 * @param {Object} catalogo  mapa { ingredienteId: ingrediente }
 *
 * @returns {Object} todos los números que muestra la pantalla
 */
export function calcularReceta(receta, catalogo = {}) {
  const lineas = (receta?.ingredientes ?? []).map((linea) => {
    const ingrediente = catalogo[linea.ingredienteId] ?? linea.snapshot ?? null
    const costo = ingrediente ? costoDeLinea(linea, ingrediente) : 0
    return {
      ...linea,
      encontrado: Boolean(ingrediente),
      compatible: ingrediente ? sonCompatibles(linea.unidad, ingrediente.unidad) : false,
      costo,
    }
  })

  // Costos que no son ingredientes: gas, luz, packaging, tu tiempo…
  // Son por TANDA, igual que la receta: si la receta rinde 24 scones,
  // el gas que gastaste es el de esos 24.
  const otrosCostos = (receta?.otrosCostos ?? [])
    .map((o) => ({
      concepto: String(o?.concepto ?? '').trim(),
      monto: Math.max(0, Number(o?.monto) || 0),
    }))
    .filter((o) => o.concepto || o.monto > 0)

  const costoIngredientes = lineas.reduce((suma, l) => suma + l.costo, 0)
  const costoOtros = otrosCostos.reduce((suma, o) => suma + o.monto, 0)
  const costoTotal = costoIngredientes + costoOtros

  // El mismo `costoOtros`, partido en dos: lo que se paga y se va, y
  // lo que es el pago de tus horas. Sumados dan costoOtros exacto.
  const costoTiempo = otrosCostos
    .filter((o) => esCostoDeTuTiempo(o.concepto))
    .reduce((suma, o) => suma + o.monto, 0)
  const costoGastos = costoOtros - costoTiempo

  const unidadesProducidas = Math.max(0, Number(receta?.unidadesProducidas) || 0)
  const cantidadPorVenta = Math.max(0, Number(receta?.cantidadPorVenta) || 0)
  const precioPorVenta = Math.max(0, Number(receta?.precioPorVenta) || 0)

  const costoPorUnidad = unidadesProducidas > 0 ? costoTotal / unidadesProducidas : 0

  const ventasPosibles =
    cantidadPorVenta > 0 ? Math.floor(unidadesProducidas / cantidadPorVenta) : 0
  const sobrantes = cantidadPorVenta > 0 ? unidadesProducidas % cantidadPorVenta : unidadesProducidas

  const costoPorVenta = costoPorUnidad * cantidadPorVenta

  // El costo de una venta, abierto en las tres partes que necesita el
  // cierre del día. Las tres suman costoPorVenta (hay un test).
  const porVenta = (montoPorTanda) =>
    unidadesProducidas > 0 ? (montoPorTanda / unidadesProducidas) * cantidadPorVenta : 0
  const ingredientesPorVenta = porVenta(costoIngredientes)
  const gastosPorVenta = porVenta(costoGastos)
  const tiempoPorVenta = porVenta(costoTiempo)

  const gananciaPorVenta = precioPorVenta - costoPorVenta
  const gananciaTotal = gananciaPorVenta * ventasPosibles

  // Ingreso solo de lo que efectivamente se puede vender (los sobrantes no se venden).
  const ingresoTotal = precioPorVenta * ventasPosibles
  const costoVendido = costoPorVenta * ventasPosibles

  // Dos formas de mirar la ganancia, porque significan cosas distintas:
  //  - markup: cuánto le agregás encima del costo  (ganancia / costo)
  //  - margen: qué parte del precio de venta es ganancia (ganancia / precio)
  const porcentajeSobreCosto = costoPorVenta > 0 ? (gananciaPorVenta / costoPorVenta) * 100 : 0
  const margenSobreVenta = precioPorVenta > 0 ? (gananciaPorVenta / precioPorVenta) * 100 : 0

  // Precio mínimo sugerido para no perder plata.
  const precioSugerido60 = costoPorVenta * 1.6

  return {
    lineas,
    otrosCostos,
    costoIngredientes,
    costoOtros,
    costoTiempo,
    costoGastos,
    costoTotal,
    costoPorUnidad,
    unidadesProducidas,
    cantidadPorVenta,
    precioPorVenta,
    ventasPosibles,
    sobrantes,
    costoPorVenta,
    ingredientesPorVenta,
    gastosPorVenta,
    tiempoPorVenta,
    gananciaPorVenta,
    gananciaTotal,
    ingresoTotal,
    costoVendido,
    porcentajeSobreCosto,
    margenSobreVenta,
    precioSugerido60,
    // Señales para avisar en pantalla
    faltanDatos: unidadesProducidas === 0 || cantidadPorVenta === 0,
    hayIngredientesRotos: lineas.some((l) => !l.encontrado || !l.compatible),
    pierdePlata: precioPorVenta > 0 && gananciaPorVenta < 0,
  }
}

/**
 * ¿Qué precio de venta necesito para lograr X% de ganancia sobre el costo?
 * Se mantiene por compatibilidad; lo bueno está en src/lib/precio.js,
 * que además maneja el margen sobre la venta y el redondeo.
 */
export function precioParaGanancia(costoPorVenta, porcentaje) {
  return costoPorVenta * (1 + Number(porcentaje) / 100)
}
