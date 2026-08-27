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

  const costoTotal = lineas.reduce((suma, l) => suma + l.costo, 0)

  const unidadesProducidas = Math.max(0, Number(receta?.unidadesProducidas) || 0)
  const cantidadPorVenta = Math.max(0, Number(receta?.cantidadPorVenta) || 0)
  const precioPorVenta = Math.max(0, Number(receta?.precioPorVenta) || 0)

  const costoPorUnidad = unidadesProducidas > 0 ? costoTotal / unidadesProducidas : 0

  const ventasPosibles =
    cantidadPorVenta > 0 ? Math.floor(unidadesProducidas / cantidadPorVenta) : 0
  const sobrantes = cantidadPorVenta > 0 ? unidadesProducidas % cantidadPorVenta : unidadesProducidas

  const costoPorVenta = costoPorUnidad * cantidadPorVenta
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
    costoTotal,
    costoPorUnidad,
    unidadesProducidas,
    cantidadPorVenta,
    precioPorVenta,
    ventasPosibles,
    sobrantes,
    costoPorVenta,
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
 */
export function precioParaGanancia(costoPorVenta, porcentaje) {
  return costoPorVenta * (1 + Number(porcentaje) / 100)
}
