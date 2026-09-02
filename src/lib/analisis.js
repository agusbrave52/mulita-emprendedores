// ============================================================
//  ANÁLISIS DEL NEGOCIO
//
//  Tres preguntas que la app puede responder y casi nadie se
//  hace a tiempo:
//
//   1. ¿Mi precio quedó viejo? (el costo subió y yo no me enteré)
//   2. ¿Cuál de mis productos me deja más? (y ojo: no siempre
//      es el de mejor margen — puede llevarte el triple de tiempo)
//   3. ¿Me conviene el paquete grande?
// ============================================================

import { aBase } from './unidades.js'
import { calcularReceta, esCostoDeTuTiempo } from './costos.js'

// ------------------------------------------------------------
//  1. "Tu precio quedó viejo"
// ------------------------------------------------------------
//
//  Cuando se guarda una receta le dejamos una foto: cuánto costaba
//  cada unidad y a cuánto se vendía ESE día. Después alcanza con
//  comparar contra el costo de hoy.
//
//  Se guarda en la receta y no se calcula desde el historial de
//  precios porque así no cuesta ni una lectura extra: el aviso
//  aparece en la misma pantalla, sin esperar nada.

/** La foto que se guarda junto con la receta. */
export function fotoDePrecio(calculo) {
  return {
    costoPorUnidad: Number(calculo?.costoPorUnidad) || 0,
    precioPorVenta: Number(calculo?.precioPorVenta) || 0,
    fecha: new Date().toISOString(),
  }
}

/**
 * ¿Se le corrió el costo desde que fijó el precio?
 *
 * @param umbral  a partir de qué % de suba avisamos. Por debajo de
 *                eso es ruido y molestar de gusto hace que dejen
 *                de mirar los avisos.
 */
export function precioQuedoViejo(receta, calculo, umbral = 4) {
  const foto = receta?.snapshotPrecio
  if (!foto) return null

  const costoViejo = Number(foto.costoPorUnidad) || 0
  const costoHoy = Number(calculo?.costoPorUnidad) || 0
  const precioViejo = Number(foto.precioPorVenta) || 0
  const precioHoy = Number(calculo?.precioPorVenta) || 0

  if (costoViejo <= 0 || costoHoy <= 0) return null
  // Si ya cambió el precio, se dio cuenta sola: no hay nada que avisar.
  if (precioHoy !== precioViejo) return null
  if (precioHoy <= 0) return null

  const subio = ((costoHoy - costoViejo) / costoViejo) * 100
  if (subio < umbral) return null

  const porVenta = Number(calculo?.cantidadPorVenta) || 0
  // Lo que se está perdiendo en cada venta por no haber movido el precio.
  const perdidaPorVenta = (costoHoy - costoViejo) * porVenta

  return {
    subioPct: subio,
    costoViejo,
    costoHoy,
    perdidaPorVenta,
    // A cuánto tendría que vender para volver a ganar lo mismo de antes.
    precioParaEmpatar: precioViejo + perdidaPorVenta,
    desde: foto.fecha ?? null,
  }
}

// ------------------------------------------------------------
//  2. ¿Cuál me deja más?
// ------------------------------------------------------------

// Las pistas para reconocer "tu tiempo" viven en costos.js: el cierre
// del día también las necesita, y dos copias que se separen darían dos
// respuestas distintas a la misma pregunta.

/**
 * Cuántas horas de trabajo tiene una receta.
 *
 * No se lo preguntamos aparte: si cargó "Mi tiempo: $250" en otros
 * costos y su hora vale $126, son ~2 horas. Es una deducción, no un
 * dato, y por eso la pantalla dice "estimado".
 */
export function horasDeReceta(receta, valorHora) {
  const vh = Number(valorHora) || 0
  if (vh <= 0) return 0
  const linea = (receta?.otrosCostos ?? []).find((o) => esCostoDeTuTiempo(o?.concepto))
  if (!linea) return 0
  return Math.max(0, Number(linea.monto) || 0) / vh
}

// El orden importa: el PRIMERO es el que se muestra por defecto.
//
// Va primero "por tanda" —la receta entera— y no "por venta", porque
// es la unidad en la que se trabaja: se hace una tanda, no una bolsita.
// Los dos números son correctos y están los dos, pero el que contesta
// "¿qué me conviene hacer el sábado?" es el de la tanda.
export const ORDENES = [
  { clave: 'gananciaTanda', etiqueta: 'Ganancia por tanda', ayuda: 'la receta entera' },
  { clave: 'gananciaHora', etiqueta: 'Ganancia por hora', ayuda: 'por hora de trabajo' },
  { clave: 'gananciaVenta', etiqueta: 'Ganancia por venta', ayuda: 'cada bolsita' },
  { clave: 'margen', etiqueta: 'Margen %', ayuda: 'qué parte del precio es ganancia' },
  { clave: 'costoUnidad', etiqueta: 'Más barato de hacer', ayuda: 'costo por unidad' },
]

/**
 * Arma la tabla comparativa de todas las recetas propias.
 * Las que no tienen precio cargado quedan aparte: no se pueden comparar.
 */
export function rankingRecetas(recetas = [], catalogo = {}, opciones = {}) {
  const valorHora = Number(opciones.valorHora) || 0

  const filas = recetas.map((receta) => {
    const c = calcularReceta(receta, catalogo)
    const horas = horasDeReceta(receta, valorHora)
    return {
      receta,
      calculo: c,
      horas,
      gananciaVenta: c.gananciaPorVenta,
      margen: c.margenSobreVenta,
      gananciaTanda: c.gananciaTotal,
      gananciaHora: horas > 0 ? c.gananciaTotal / horas : null,
      costoUnidad: c.costoPorUnidad,
      comparable: c.precioPorVenta > 0 && c.unidadesProducidas > 0,
    }
  })

  return {
    comparables: filas.filter((f) => f.comparable),
    sinPrecio: filas.filter((f) => !f.comparable),
    // Si nadie cargó su tiempo, ordenar por hora no tiene sentido:
    // la pantalla usa esto para no ofrecer un orden que daría vacío.
    hayHoras: filas.some((f) => f.horas > 0),
  }
}

export function ordenarRanking(filas = [], clave = 'gananciaVenta') {
  const copia = [...filas]
  // "Más barato de hacer" es el único donde menos es mejor.
  const menosEsMejor = clave === 'costoUnidad'
  copia.sort((a, b) => {
    const va = a[clave]
    const vb = b[clave]
    // Las que no tienen el dato (ej. sin horas cargadas) van al final.
    if (va == null && vb == null) return 0
    if (va == null) return 1
    if (vb == null) return -1
    return menosEsMejor ? va - vb : vb - va
  })
  return copia
}

// ------------------------------------------------------------
//  3. ¿Me conviene el paquete grande?
// ------------------------------------------------------------

/**
 * Compara presentaciones del mismo producto por precio por unidad base.
 *
 * @param opciones [{ etiqueta, cantidad, unidad, precio }]
 */
export function compararPresentaciones(opciones = []) {
  const validas = opciones
    .map((o, i) => {
      const cantidad = Number(o.cantidad) || 0
      const precio = Number(o.precio) || 0
      if (cantidad <= 0 || precio < 0) return null
      let base
      try {
        base = aBase(cantidad, o.unidad)
      } catch {
        return null
      }
      if (base <= 0) return null
      return { ...o, indice: i, cantidad, precio, base, porUnidad: precio / base }
    })
    .filter(Boolean)

  if (validas.length === 0) return { opciones: [], mejor: null, hayEmpate: false, ahorroPct: 0 }

  const ordenadas = [...validas].sort((a, b) => a.porUnidad - b.porUnidad)
  const mejor = ordenadas[0]
  const peor = ordenadas[ordenadas.length - 1]

  // Con UNA sola opción no hay nada que comparar. Decir "conviene esta"
  // y "ahorrás 0%" es una respuesta vacía disfrazada de conclusión: se
  // devuelve el precio por unidad y nada más.
  if (ordenadas.length < 2) {
    return {
      opciones: ordenadas.map((o) => ({ ...o, esMejor: false, sobreprecioPct: 0 })),
      mejor: null,
      hayEmpate: false,
      ahorroPct: 0,
    }
  }

  // Empate real (diferencia menor al 0,5%): decir "gana esta" por
  // dos centésimas sería inventar una diferencia que no existe.
  const hayEmpate = (peor.porUnidad - mejor.porUnidad) / mejor.porUnidad < 0.005

  const conDatos = ordenadas.map((o) => ({
    ...o,
    esMejor: !hayEmpate && o === mejor,
    // Cuánto de más pagás por unidad si elegís esta.
    sobreprecioPct: mejor.porUnidad > 0 ? ((o.porUnidad - mejor.porUnidad) / mejor.porUnidad) * 100 : 0,
  }))

  return {
    opciones: conDatos,
    mejor: hayEmpate ? null : mejor,
    hayEmpate,
    ahorroPct: mejor.porUnidad > 0 ? ((peor.porUnidad - mejor.porUnidad) / peor.porUnidad) * 100 : 0,
  }
}
