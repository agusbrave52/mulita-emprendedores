// ============================================================
//  ¿A CUÁNTO LO VENDO?
//
//  El camino inverso al de siempre. En vez de "pongo un precio y
//  me dice cuánto gano", es "quiero ganar tanto, ¿cuánto cobro?".
//
//  ------------------------------------------------------------
//  LA TRAMPA DEL "50%"
//  ------------------------------------------------------------
//  "Le quiero sacar un 50%" significa dos cosas distintas, y la
//  diferencia es plata de verdad:
//
//    Cuesta $100.
//    · 50% SOBRE EL COSTO   → cobro $150. Gano $50.
//    · 50% DE LO QUE COBRO  → cobro $200. Gano $100.
//
//  El mismo número, el doble de ganancia. Quien vende comida casi
//  siempre piensa en el primero ("le pongo la mitad encima"); los
//  libros de negocio usan el segundo, que es el que llaman margen.
//
//  Este archivo hace los DOS y los muestra juntos, porque la única
//  forma de que alguien no se equivoque es que vea los dos números
//  al lado. No hay una respuesta "correcta" que podamos elegir por
//  ella.
//
//  Un dato que conviene tener a mano: el margen sobre la venta
//  nunca puede llegar al 100%. Sería vender con costo cero.
// ============================================================

/** Los dos sentidos de "sacarle un X%". */
export const SOBRE_COSTO = 'costo'
export const SOBRE_VENTA = 'venta'

export const BASES = [
  {
    clave: SOBRE_COSTO,
    etiqueta: 'sobre el costo',
    ayuda: 'Le agrego ese % a lo que me salió',
    ejemplo: 'Cuesta $100, le sumo 50% → cobro $150',
  },
  {
    clave: SOBRE_VENTA,
    etiqueta: 'de lo que cobro',
    ayuda: 'Ese % del precio final es mi ganancia',
    ejemplo: 'Cuesta $100 y quiero que 50% sea ganancia → cobro $200',
  },
]

const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100

/**
 * El precio que hay que cobrar para lograr ese porcentaje.
 *
 * Devuelve null cuando la cuenta no existe:
 *  · sobre la venta con 100% o más → habría que dividir por cero o por
 *    un número negativo. No hay precio que cumpla "el 100% de lo que
 *    cobro es ganancia" salvo que el producto salga gratis.
 */
export function precioParaMargen(costo, porcentaje, base = SOBRE_COSTO) {
  const c = Math.max(0, Number(costo) || 0)

  // OJO: Number('') es 0, no NaN. Sin este guardia, el campo vacío del
  // formulario daría "0%" y la pantalla diría, muy convencida, que hay
  // que vender al costo. Ya nos pasó en la calculadora culinaria.
  if (porcentaje === '' || porcentaje === null || porcentaje === undefined) return null

  const p = Number(porcentaje)
  if (!Number.isFinite(p)) return null
  if (c <= 0) return null

  if (base === SOBRE_VENTA) {
    if (p >= 100) return null
    if (p <= -100) return null
    return redondear(c / (1 - p / 100))
  }
  if (p <= -100) return null
  return redondear(c * (1 + p / 100))
}

/** Los dos porcentajes y la ganancia de un precio ya elegido. */
export function margenesDe(costo, precio) {
  const c = Math.max(0, Number(costo) || 0)
  const v = Math.max(0, Number(precio) || 0)
  const ganancia = redondear(v - c)
  return {
    ganancia,
    sobreCosto: c > 0 ? redondear((ganancia / c) * 100) : 0,
    sobreVenta: v > 0 ? redondear((ganancia / v) * 100) : 0,
  }
}

/**
 * El precio "de cartel", redondeado para arriba.
 *
 * Nadie cobra $383,33: se cobra $390 o $400. Siempre para ARRIBA,
 * nunca para abajo, porque redondear hacia abajo se come justamente
 * la ganancia que se acaba de calcular.
 *
 * El paso crece con el precio: en $80 redondear de a $50 sería
 * absurdo, y en $3.800 redondear de a $5 no cambia nada.
 */
export function pasoDeRedondeo(precio) {
  const v = Math.abs(Number(precio) || 0)
  if (v < 100) return 5
  if (v < 500) return 10
  if (v < 2000) return 50
  return 100
}

export function redondearPrecio(precio, paso = null) {
  const v = Number(precio) || 0
  if (v <= 0) return 0
  const p = paso ?? pasoDeRedondeo(v)
  return Math.ceil(v / p) * p
}

/**
 * Todo lo que necesita la pantalla, de una.
 *
 * Devuelve el precio exacto y el redondeado, y para CADA uno los dos
 * porcentajes que quedan y la ganancia. Así se ve de una que redondear
 * $383 a $390 no es un detalle: son $6,67 más por venta.
 */
export function sugerirPrecio(costo, porcentaje, base = SOBRE_COSTO) {
  const exacto = precioParaMargen(costo, porcentaje, base)
  if (exacto === null) {
    return {
      posible: false,
      motivo:
        base === SOBRE_VENTA
          ? 'Del precio no puede ser ganancia el 100% (ni más): eso sería que el producto te salga gratis.'
          : 'Necesito el costo del producto para poder calcular el precio.',
      exacto: null,
      redondeado: null,
    }
  }

  const redondeado = redondearPrecio(exacto)

  return {
    posible: true,
    motivo: '',
    exacto,
    redondeado,
    paso: pasoDeRedondeo(exacto),
    conExacto: margenesDe(costo, exacto),
    conRedondeado: margenesDe(costo, redondeado),
  }
}

/**
 * Los porcentajes de los atajos.
 *
 * Arrancan en 40 y no en 10: por debajo de eso, una vez descontados el
 * gas y el packaging que casi nadie carga completos, no queda nada.
 */
export const ATAJOS_PORCENTAJE = [40, 50, 70, 100, 150]

/**
 * De un precio total de venta, cuánto sale cada unidad suelta.
 * Sirve para contestar "la bolsita de 3 a $390, ¿cuánto es cada scone?".
 */
export function precioPorUnidad(precioPorVenta, cantidadPorVenta) {
  const c = Math.max(0, Number(cantidadPorVenta) || 0)
  if (c <= 0) return 0
  return redondear((Number(precioPorVenta) || 0) / c)
}
