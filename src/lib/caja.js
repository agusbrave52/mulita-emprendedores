// ============================================================
//  EL CIERRE DEL DÍA
//
//  Contesta la pregunta que se hace todo el mundo a la noche:
//  "vendí $3.600, ¿cuánto de eso es MÍO?"
//
//  ------------------------------------------------------------
//  POR QUÉ NO ALCANZA CON "VENDÍ $3.600"
//  ------------------------------------------------------------
//  Ese número es el que se mira y es el que engaña. De esos
//  $3.600 hay una parte que ni siquiera llegó a ser tuya: es la
//  harina, la manteca y el queso que se fueron, y que hay que
//  volver a comprar el lunes para poder hacer lo mismo. Gastarla
//  es la forma más común de fundir un emprendimiento que
//  aparentemente vende bien.
//
//  Por eso el cierre parte la plata en cuatro, y en este orden:
//
//    1. REPONER      la mercadería que usaste. No es tuya.
//    2. GASTOS       gas, luz, packaging. Se pagan y se van.
//    3. TU TRABAJO   el pago de tus horas. Esto SÍ es tuyo.
//    4. GANANCIA     lo que quedó ADEMÁS de pagarte a vos.
//
//  Separar 3 de 4 es la parte que más incomoda y la que más
//  sirve. Si la ganancia da cero pero el trabajo está pagado, el
//  emprendimiento te está comprando un sueldo y nada más: no es
//  un fracaso, pero tampoco es lo que parecía cuando mirabas los
//  $3.600.
//
//  ------------------------------------------------------------
//  DE DÓNDE SALEN LOS COSTOS
//  ------------------------------------------------------------
//  De la receta de cada producto vendido. Un producto escrito a
//  mano —sin receta— no tiene costo conocido: su venta se cuenta
//  entera y se avisa aparte. Nunca se inventa un costo, y nunca
//  se lo cuenta como si fuera todo ganancia.
//
//  Todo acá adentro son funciones puras: se testean sin Firebase.
// ============================================================

import { calcularReceta } from './costos.js'
import { cuentaDe, itemsDe } from '../data/pedidos.js'

const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100

/** AAAA-MM-DD de hoy, en hora local. */
export function hoyISO(fecha = new Date()) {
  const d = fecha
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

/** El día que corresponde a un pedido: cuándo se entregó (o se anotó). */
export function diaDe(pedido) {
  if (pedido?.fechaEntrega) return String(pedido.fechaEntrega).slice(0, 10)
  const c = pedido?.creadoEn
  const d = typeof c?.toDate === 'function' ? c.toDate() : c ? new Date(c) : null
  return d && !Number.isNaN(d.getTime()) ? hoyISO(d) : ''
}

// ------------------------------------------------------------
//  Períodos
// ------------------------------------------------------------

export const PERIODOS = [
  { clave: 'hoy', etiqueta: 'Hoy' },
  { clave: 'semana', etiqueta: 'Esta semana' },
  { clave: 'mes', etiqueta: 'Este mes' },
  { clave: 'todo', etiqueta: 'Todo' },
]

function sumarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number)
  const fecha = new Date(a, m - 1, d + dias)
  return hoyISO(fecha)
}

/**
 * De qué día a qué día va un período.
 *
 * La semana arranca el LUNES, como se cuenta acá. `getDay()` devuelve
 * 0 para domingo, así que el domingo hay que retroceder 6 días y no 0:
 * ese es el error clásico de esta función.
 */
export function rangoDePeriodo(clave, hoy = hoyISO()) {
  if (clave === 'todo') return { desde: '', hasta: '' }
  if (clave === 'hoy') return { desde: hoy, hasta: hoy }

  const [a, m, d] = hoy.split('-').map(Number)

  if (clave === 'mes') {
    const ultimo = new Date(a, m, 0).getDate()
    return {
      desde: `${a}-${String(m).padStart(2, '0')}-01`,
      hasta: `${a}-${String(m).padStart(2, '0')}-${String(ultimo).padStart(2, '0')}`,
    }
  }

  // Semana
  const diaSemana = new Date(a, m - 1, d).getDay() // 0 = domingo
  const desdeElLunes = diaSemana === 0 ? 6 : diaSemana - 1
  const lunes = sumarDias(hoy, -desdeElLunes)
  return { desde: lunes, hasta: sumarDias(lunes, 6) }
}

export function enRango(dia, { desde, hasta } = {}) {
  if (!dia) return false
  if (desde && dia < desde) return false
  if (hasta && dia > hasta) return false
  return true
}

// ------------------------------------------------------------
//  La cuenta de un pedido
// ------------------------------------------------------------

/**
 * Abre un pedido en las cuatro partes.
 *
 * `sinReceta` es la plata vendida de productos escritos a mano, de los
 * que no sabemos el costo. Se informa aparte, siempre: sin eso, la
 * ganancia de un día con muchos productos sueltos se vería enorme y
 * sería mentira.
 */
export function cuentaDelPedido(pedido, recetas = [], catalogo = {}) {
  let reponer = 0
  let gastos = 0
  let trabajo = 0
  let conCosto = 0
  let sinReceta = 0

  for (const it of itemsDe(pedido)) {
    const cantidad = Math.max(0, Number(it?.cantidad) || 0)
    const monto = cantidad * (Math.max(0, Number(it?.precioUnitario) || 0))

    const receta = recetas.find((r) => r.id === it?.recetaId)
    const c = receta ? calcularReceta(receta, catalogo) : null

    // Sin receta, o con una receta a la que le falta el rinde: no hay
    // costo que descontar. No lo inventamos.
    if (!c || !(c.costoPorVenta > 0)) {
      sinReceta += monto
      continue
    }

    conCosto += monto
    reponer += c.ingredientesPorVenta * cantidad
    gastos += c.gastosPorVenta * cantidad
    trabajo += c.tiempoPorVenta * cantidad
  }

  const pago = cuentaDe(pedido)
  const vendido = redondear(conCosto + sinReceta)

  return {
    vendido,
    // Lo que de esa venta ya está cobrado, y lo que falta. `debe` sale
    // de la misma regla que usa la ficha del cliente.
    cobrado: redondear(pago.aPagar - pago.debe),
    deben: pago.debe,
    reponer: redondear(reponer),
    gastos: redondear(gastos),
    trabajo: redondear(trabajo),
    ganancia: redondear(conCosto - reponer - gastos - trabajo),
    conCosto: redondear(conCosto),
    sinReceta: redondear(sinReceta),
  }
}

// ------------------------------------------------------------
//  El cierre
// ------------------------------------------------------------

const VACIO = {
  cantidad: 0,
  vendido: 0,
  cobrado: 0,
  deben: 0,
  reponer: 0,
  gastos: 0,
  trabajo: 0,
  ganancia: 0,
  conCosto: 0,
  sinReceta: 0,
}

function sumar(a, b) {
  return {
    cantidad: a.cantidad + 1,
    vendido: redondear(a.vendido + b.vendido),
    cobrado: redondear(a.cobrado + b.cobrado),
    deben: redondear(a.deben + b.deben),
    reponer: redondear(a.reponer + b.reponer),
    gastos: redondear(a.gastos + b.gastos),
    trabajo: redondear(a.trabajo + b.trabajo),
    ganancia: redondear(a.ganancia + b.ganancia),
    conCosto: redondear(a.conCosto + b.conCosto),
    sinReceta: redondear(a.sinReceta + b.sinReceta),
  }
}

/**
 * El cierre de un período.
 *
 * OJO con qué se cuenta: los pedidos PENDIENTES no entran. Un pedido
 * que todavía no entregaste no es una venta —no gastaste la harina ni
 * cobraste nada—, y meterlo inflaría el día con plata que no existe.
 * Entra lo entregado y lo cobrado.
 */
export function cerrarCaja(pedidos = [], recetas = [], catalogo = {}, rango = {}) {
  const cuenta = []

  for (const p of pedidos) {
    if (p?.estado === 'pendiente') continue
    if (!enRango(diaDe(p), rango)) continue
    cuenta.push({ pedido: p, ...cuentaDelPedido(p, recetas, catalogo) })
  }

  const total = cuenta.reduce((acc, c) => sumar(acc, c), VACIO)

  return {
    ...total,
    lineas: cuenta,
    // Qué parte de lo vendido tiene costo conocido. Por debajo de eso,
    // la ganancia es una estimación floja y la pantalla lo dice.
    cobertura: total.vendido > 0 ? (total.conCosto / total.vendido) * 100 : 100,
    hayProductosSinReceta: total.sinReceta > 0,
  }
}

/**
 * El registro completo, día por día, del más nuevo al más viejo.
 * Es "el total" del que hablábamos: la película, no la foto de hoy.
 */
export function porDia(pedidos = [], recetas = [], catalogo = {}, rango = {}) {
  const dias = new Map()

  for (const p of pedidos) {
    if (p?.estado === 'pendiente') continue
    const dia = diaDe(p)
    if (!dia || !enRango(dia, rango)) continue
    if (!dias.has(dia)) dias.set(dia, [])
    dias.get(dia).push(p)
  }

  return [...dias.entries()]
    .map(([dia, lista]) => ({ dia, ...cerrarCaja(lista, recetas, catalogo) }))
    .sort((a, b) => b.dia.localeCompare(a.dia))
}

/**
 * El día más flojo y el mejor, para el registro largo.
 * Devuelve null con menos de dos días: comparar uno consigo mismo no
 * dice nada.
 */
export function mejorYPeorDia(dias = []) {
  if (dias.length < 2) return null
  const orden = [...dias].sort((a, b) => b.ganancia - a.ganancia)
  return { mejor: orden[0], peor: orden[orden.length - 1] }
}
