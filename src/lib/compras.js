// ============================================================
//  LISTA DE COMPRAS
//
//  "Esta semana hago 30 scones y 24 alfajores. ¿Qué compro?"
//
//  La gracia está en el último paso: la cuenta da 1.750 g de
//  harina, pero en el almacén no venden 1.750 g. Venden paquetes
//  de 1 kg. Una lista que dice "1.750 g" te obliga a hacer la
//  cuenta parada en la góndola; una que dice "2 paquetes de 1 kg"
//  no.
//
//  Por eso acá se redondea SIEMPRE PARA ARRIBA: quedarse corto
//  de harina a mitad de la tanda es mucho peor que que sobre.
// ============================================================

import { aBase, unidadBase } from './unidades.js'
import { precioPorUnidadBase } from './costos.js'

/**
 * @param seleccion [{ receta, veces }]  ← VECES que hacés la receta entera.
 *                  Si la receta rinde 24 scones y ponés 2, son 48 scones:
 *                  dos tandas completas. Se cuenta en tandas y no en
 *                  unidades porque así es como se cocina: nadie hace
 *                  "37 scones", hace la receta una vez y media.
 * @param catalogo  { [ingredienteId]: ingrediente }
 * @param yaTengo   ids de los ingredientes que NO hay que comprar
 *                  porque ya están en la alacena. Siguen apareciendo
 *                  en la lista, tachados: que desaparezcan haría dudar
 *                  de si se marcó bien o si la app se los comió.
 */
export function armarListaCompras(seleccion = [], catalogo = {}, yaTengo = []) {
  const tengo = new Set(yaTengo)
  // Primero juntamos todo en unidades base, sin pensar en paquetes.
  const acumulado = new Map()
  const desconocidos = new Map()

  for (const { receta, veces } of seleccion) {
    if (!receta) continue
    // El factor ES la cantidad de veces: hacer la receta 2 veces lleva
    // el doble de cada ingrediente. Sin conversiones de por medio.
    const factor = Math.max(0, Number(veces) || 0)
    if (factor <= 0) continue

    for (const linea of receta.ingredientes ?? []) {
      const ing = catalogo[linea.ingredienteId]
      const cantidad = (Number(linea.cantidad) || 0) * factor
      if (cantidad <= 0) continue

      if (!ing) {
        // Está en la receta pero no en tu lista de ingredientes.
        // No lo escondemos: si falta, la lista miente.
        const clave = linea.nombre || linea.ingredienteId || 'sin nombre'
        const previo = desconocidos.get(clave) ?? { nombre: clave, lineas: [] }
        previo.lineas.push({ cantidad, unidad: linea.unidad, receta: receta.titulo })
        desconocidos.set(clave, previo)
        continue
      }

      let enBase
      try {
        enBase = aBase(cantidad, linea.unidad)
      } catch {
        continue // unidad rara: se ignora en vez de romper la lista entera
      }

      const previo = acumulado.get(linea.ingredienteId)
      if (previo) {
        previo.cantidadBase += enBase
        if (!previo.recetas.includes(receta.titulo)) previo.recetas.push(receta.titulo)
      } else {
        acumulado.set(linea.ingredienteId, {
          ingredienteId: linea.ingredienteId,
          nombre: ing.nombre ?? linea.nombre,
          cantidadBase: enBase,
          recetas: [receta.titulo],
        })
      }
    }
  }

  // Ahora sí: de cantidad a paquetes.
  const items = [...acumulado.values()].map((it) => {
    const ing = catalogo[it.ingredienteId]
    const unidad = unidadBase(ing.unidad)
    let paqueteBase = 0
    try {
      paqueteBase = aBase(Number(ing.cantidad) || 0, ing.unidad)
    } catch {
      paqueteBase = 0
    }

    const paquetes = paqueteBase > 0 ? Math.ceil(it.cantidadBase / paqueteBase) : 0
    const compraBase = paquetes * paqueteBase
    const sobra = Math.max(0, compraBase - it.cantidadBase)

    return {
      ...it,
      unidad,
      paquete: { cantidad: Number(ing.cantidad) || 0, unidad: ing.unidad, precio: Number(ing.precio) || 0 },
      paquetes,
      compraBase,
      sobra,
      tengo: tengo.has(it.ingredienteId),
      // Lo que gastás de verdad: los paquetes enteros que te llevás.
      costoCompra: paquetes * (Number(ing.precio) || 0),
      // Lo que se va a usar en las recetas.
      costoUsado: precioPorUnidadBase(ing) * it.cantidadBase,
    }
  })

  items.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  // Los totales cuentan SOLO lo que hay que comprar: si ya tenés la
  // harina, sumarla al "vas a gastar" sería mentir sobre la salida
  // de plata de este sábado.
  const aComprar = items.filter((i) => !i.tengo)

  return {
    items,
    aComprar,
    desconocidos: [...desconocidos.values()],
    cuantosTengo: items.length - aComprar.length,
    costoCompra: aComprar.reduce((s, i) => s + i.costoCompra, 0),
    // Este SÍ es sobre todo: es lo que valen los ingredientes que se
    // van a usar, los tengas ya o los compres hoy.
    costoUsado: items.reduce((s, i) => s + i.costoUsado, 0),
  }
}

/** El texto para mandarse la lista por WhatsApp o pegarla en una nota. */
export function listaComoTexto(lista, seleccion = []) {
  const l = ['*Lista de compras*']

  const conQue = seleccion
    .filter((s) => s.receta && Number(s.veces) > 0)
    .map((s) => {
      const veces = Number(s.veces)
      const rinde = Number(s.receta.unidadesProducidas) || 0
      const cuantas = veces === 1 ? '1 vez' : `${veces} veces`
      // El total en unidades va entre paréntesis: es lo que le sirve
      // saber para el pedido, aunque la cuenta se haga por tandas.
      return rinde > 0
        ? `${s.receta.titulo}: ${cuantas} (${veces * rinde} unidades)`
        : `${s.receta.titulo}: ${cuantas}`
    })
  if (conQue.length) {
    l.push('')
    l.push('Para hacer:')
    conQue.forEach((t) => l.push(`· ${t}`))
  }

  // En el texto que se manda por WhatsApp van SOLO los que hay que
  // comprar: es una lista para la góndola, no un inventario.
  l.push('')
  for (const i of lista.aComprar ?? lista.items) {
    const cuanto =
      i.paquetes > 0
        ? `${i.paquetes} × ${i.paquete.cantidad} ${i.paquete.unidad}`
        : `${Math.ceil(i.cantidadBase)} ${i.unidad}`
    l.push(`☐ ${i.nombre} — ${cuanto}`)
  }

  if (lista.desconocidos.length) {
    l.push('')
    l.push('Estos no están en tu lista de ingredientes:')
    lista.desconocidos.forEach((d) => l.push(`☐ ${d.nombre}`))
  }

  return l.join('\n')
}
