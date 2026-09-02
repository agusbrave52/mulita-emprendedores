// ============================================================
//  FICHA DE CLIENTE
//
//  No hay una colección "clientes" en la base, y es a propósito.
//  Un cliente es, simplemente, un nombre que aparece en pedidos.
//  Todo lo que se sabe de él se deduce de sus pedidos: cuántos te
//  hizo, cuánto te compró, y —lo que importa— si quedó debiendo o
//  con plata a favor.
//
//  Por qué NO una colección aparte:
//   · habría que mantener dos cosas sincronizadas, y el día que
//     se desincronicen (borraste un pedido y no la ficha) el saldo
//     miente, que es la única cosa que este archivo no puede hacer;
//   · un saldo guardado se puede editar a mano y deja de tener
//     respaldo; uno calculado siempre se puede explicar señalando
//     los pedidos que lo forman;
//   · no hay dato de cliente que no esté ya en el pedido.
//
//  Todo acá adentro son funciones puras: se testean sin Firebase.
// ============================================================

import { cuentaDe, deudaDePedido, esVentaSuelta, hoyISO } from './pedidos.js'

const sinTildes = (t) =>
  String(t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()

/**
 * La clave con la que dos nombres son "el mismo cliente".
 *
 * "Luisina", "luisina" y "LUISINA " tienen que ser una sola persona:
 * si no, cada vez que se escribe distinto aparece un cliente nuevo y
 * la deuda se parte en dos fichas que nadie va a juntar nunca.
 * También se aplastan los espacios de más ("Ana  María" → "ana maría").
 */
export function claveCliente(nombre) {
  return sinTildes(nombre).replace(/\s+/g, ' ')
}

/**
 * Devuelve el nombre TAL COMO YA ESTÁ ESCRITO en los pedidos viejos.
 *
 * Sirve para que escribir "luisina" en el pedido nuevo no cree una
 * segunda Luisina. Si no coincide con nadie, se respeta lo que escribió
 * —es un cliente nuevo y el nombre es suyo—.
 */
export function nombreCanonico(nombre, conocidos = []) {
  const clave = claveCliente(nombre)
  if (!clave) return String(nombre ?? '').trim()
  const igual = conocidos.find((n) => claveCliente(n) === clave)
  return igual ?? String(nombre ?? '').trim()
}

// ------------------------------------------------------------
//  El saldo
// ------------------------------------------------------------

/**
 * Qué aporta un pedido al saldo del cliente.
 *
 *   deuda      → plata que te debe                     (resta)
 *   aFavor     → plata suya que quedó en tu poder      (suma)
 *   saldoUsado → saldo viejo que gastó en este pedido  (resta)
 *
 * El `saldoUsado` es el que cierra el círculo: sin él, la plata que
 * alguien deja a favor quedaría anotada para siempre, aunque ya la
 * hubiera gastado en el pedido siguiente.
 */
export function aporteAlSaldo(pedido) {
  const pago = cuentaDe(pedido)
  return {
    deuda: deudaDePedido(pedido),
    aFavor: pago.aFavor,
    saldoUsado: pago.saldoUsado,
  }
}

const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100

/** Fecha para "última vez": la de entrega, y si no hay, cuándo se anotó. */
function fechaDe(pedido) {
  if (pedido?.fechaEntrega) return String(pedido.fechaEntrega)
  const c = pedido?.creadoEn
  const d = typeof c?.toDate === 'function' ? c.toDate() : c ? new Date(c) : null
  return d && !Number.isNaN(d.getTime()) ? hoyISO(d) : ''
}

/**
 * La ficha de un cliente, a partir de sus pedidos.
 *
 * `saldo` es UN número con signo, y esa es la decisión de diseño más
 * importante del archivo:
 *
 *    saldo > 0  →  tiene plata a favor
 *    saldo < 0  →  te debe
 *    saldo = 0  →  están a mano
 *
 * Un solo número porque una persona no puede deberte $300 y tener
 * $120 a favor al mismo tiempo: te debe $180. Mostrar las dos cosas
 * por separado obliga a restar mentalmente, y eso es exactamente el
 * trabajo que la app tendría que estar haciendo.
 */
export function fichaDeCliente(nombre, pedidos = []) {
  let debe = 0
  let aFavor = 0
  let usado = 0
  let comprado = 0
  let ultima = ''

  for (const p of pedidos) {
    const a = aporteAlSaldo(p)
    debe += a.deuda
    aFavor += a.aFavor
    usado += a.saldoUsado
    comprado += Number(p?.total) || 0
    const f = fechaDe(p)
    if (f > ultima) ultima = f
  }

  const saldo = redondear(aFavor - usado - debe)

  return {
    nombre,
    clave: claveCliente(nombre),
    cantidad: pedidos.length,
    comprado: redondear(comprado),
    debe: redondear(debe),
    aFavor: redondear(aFavor - usado),
    saldo,
    // Positivos los dos, para no tener que pensar en signos al dibujar.
    leDebe: saldo < 0 ? Math.abs(saldo) : 0,
    tieneAFavor: saldo > 0 ? saldo : 0,
    alDia: saldo === 0,
    ultima,
  }
}

/**
 * Todos los clientes con su ficha.
 *
 * El orden: primero los que te deben (es lo accionable), después los
 * que tienen saldo a favor, y al final los que están a mano, por
 * nombre. Quien abre esta lista casi siempre viene con la pregunta
 * "¿quién me debe?", y esa respuesta tiene que estar arriba.
 */
export function resumirClientes(pedidos = []) {
  const porClave = new Map()

  for (const p of pedidos) {
    // Las ventas sueltas no tienen a quién seguirle el rastro. Aunque
    // alguna traiga un nombre escrito, no arma ficha: si no, la feria
    // del sábado aparecería como una clienta con saldo.
    if (esVentaSuelta(p)) continue
    const nombre = String(p?.cliente ?? '').trim()
    if (!nombre) continue
    const clave = claveCliente(nombre)
    if (!porClave.has(clave)) porClave.set(clave, { nombre, lista: [] })
    porClave.get(clave).lista.push(p)
  }

  const fichas = [...porClave.values()].map(({ nombre, lista }) => fichaDeCliente(nombre, lista))

  return fichas.sort((a, b) => {
    const rango = (f) => (f.leDebe > 0 ? 0 : f.tieneAFavor > 0 ? 1 : 2)
    if (rango(a) !== rango(b)) return rango(a) - rango(b)
    // Dentro de cada grupo, el saldo más grande primero: la deuda de
    // $3.000 importa más que la de $80.
    const monto = (f) => f.leDebe + f.tieneAFavor
    if (monto(a) !== monto(b)) return monto(b) - monto(a)
    return a.nombre.localeCompare(b.nombre, 'es')
  })
}

/** La ficha de un cliente puntual, o null si nunca le vendiste. */
export function buscarFicha(fichas = [], nombre) {
  const clave = claveCliente(nombre)
  if (!clave) return null
  return fichas.find((f) => f.clave === clave) ?? null
}

/** Solo los nombres, como los escribió ella, para el desplegable. */
export function nombresDeClientes(fichas = []) {
  return fichas.map((f) => f.nombre)
}

/**
 * Los últimos clientes, para los atajos de un toque.
 *
 * Van los más recientes y no los que más te compraron: al anotar un
 * pedido, el que va a aparecer de nuevo es casi siempre alguien de
 * esta semana.
 */
export function clientesRecientes(pedidos = [], tope = 6) {
  const fichas = resumirClientes(pedidos)
  return [...fichas]
    .sort((a, b) => String(b.ultima).localeCompare(String(a.ultima)))
    .slice(0, tope)
}

/**
 * Cuánto saldo puede aplicarse a un pedido de este monto.
 *
 * Nunca más que lo que sale el pedido: aplicar $500 de saldo a un
 * pedido de $300 dejaría al cliente pagando de menos y con el saldo
 * en negativo, que no significa nada.
 */
export function saldoAplicable(saldoDisponible, totalDelPedido) {
  const disponible = Math.max(0, Number(saldoDisponible) || 0)
  const total = Math.max(0, Number(totalDelPedido) || 0)
  return redondear(Math.min(disponible, total))
}

/**
 * El saldo del cliente SIN contar un pedido.
 *
 * Hace falta al editar: si Luisina tiene $120 a favor que salieron de
 * este mismo pedido, mostrarle "tiene $120 a favor" mientras lo edita
 * es contarle su propia plata dos veces.
 */
export function fichaSinPedido(pedidos = [], nombre, pedidoId) {
  const clave = claveCliente(nombre)
  const suyos = pedidos.filter(
    (p) => !esVentaSuelta(p) && claveCliente(p?.cliente) === clave && p?.id !== pedidoId
  )
  return fichaDeCliente(String(nombre ?? '').trim(), suyos)
}
