// ============================================================
//  PEDIDOS Y VENTAS  →  users/{uid}/pedidos/{id}
//
//  Es la única parte de la app que se activa a mano, desde Mi
//  cuenta. La razón: la mayoría entra para sacar una cuenta
//  rápida, y una agenda de pedidos en el medio le estorbaría.
//  Quien la necesita la prende; a quien no, no le aparece.
//
//  (Y si algún día hay una versión paga, esta bandera ya está
//  en el perfil, que es donde tiene que estar: sincronizada
//  entre el celular y la computadora, no en un solo aparato.)
//
//  Un pedido pasa por tres estados y nunca vuelve para atrás
//  solo:  pendiente → entregado → cobrado
// ============================================================

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../lib/firebase.js'

// ------------------------------------------------------------
//  Dos cosas distintas en la misma colección
//
//  PEDIDO: alguien encarga algo para una fecha. Tiene cliente, se
//  le sigue el rastro, y su saldo entra en la ficha del cliente.
//
//  VENTA suelta: la feria, el mostrador, alguien que pasa y
//  compra. No hay a quién seguirle el rastro: se cobra y listo.
//
//  Van juntas porque las dos son plata que entró y mercadería que
//  salió, y el cierre del día tiene que sumar las dos o no sirve.
//  Se separan por `tipo` para que la agenda de pedidos no se llene
//  de ventas ya cerradas y la ficha de clientes no invente un
//  cliente llamado "Mostrador".
// ------------------------------------------------------------
export const TIPO_PEDIDO = 'pedido'
export const TIPO_VENTA = 'venta'
export const TIPOS = [TIPO_PEDIDO, TIPO_VENTA]

/** Los pedidos viejos no tienen `tipo`: todos eran pedidos. */
export function tipoDe(pedido) {
  return pedido?.tipo === TIPO_VENTA ? TIPO_VENTA : TIPO_PEDIDO
}

export function esVentaSuelta(pedido) {
  return tipoDe(pedido) === TIPO_VENTA
}

export const PENDIENTE = 'pendiente'
export const ENTREGADO = 'entregado'
export const COBRADO = 'cobrado'
export const ESTADOS = [PENDIENTE, ENTREGADO, COBRADO]

// ---------- Cómo paga ----------
export const EFECTIVO = 'efectivo'
export const TARJETA = 'tarjeta'
export const MERCADOPAGO = 'mercadopago'
export const MEDIOS_PAGO = ['', EFECTIVO, TARJETA, MERCADOPAGO]

export const ETIQUETA_PAGO = {
  '': 'Sin definir',
  [EFECTIVO]: 'Efectivo',
  [TARJETA]: 'Tarjeta',
  [MERCADOPAGO]: 'Mercado Pago',
}

// ------------------------------------------------------------
//  Los productos del pedido
//
//  Un pedido casi nunca es una sola cosa: "3 scones y 4 brownies".
//  Por eso `items` es una lista. Los pedidos viejos tenían los datos
//  sueltos en la raíz; `itemsDe()` los hace ver como una lista de uno
//  para que nada de lo ya anotado se rompa.
// ------------------------------------------------------------

export const itemVacio = () => ({ producto: '', recetaId: '', cantidad: 1, precioUnitario: '' })

export function itemsDe(pedido) {
  if (Array.isArray(pedido?.items) && pedido.items.length > 0) return pedido.items
  if (pedido?.producto) {
    return [
      {
        producto: pedido.producto,
        recetaId: pedido.recetaId ?? '',
        cantidad: Number(pedido.cantidad) || 0,
        precioUnitario: Number(pedido.precioUnitario) || 0,
      },
    ]
  }
  return []
}

const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100

export function totalDeItems(items = []) {
  return redondear(
    items.reduce(
      (s, i) => s + (Number(i?.cantidad) || 0) * (Number(i?.precioUnitario) || 0),
      0
    )
  )
}

/** "3 × Scones · 4 × Brownies" — para la lista, sin abrir el pedido. */
export function resumenItems(items = []) {
  return items
    .filter((i) => i?.producto)
    .map((i) => `${Number(i.cantidad) || 0} × ${i.producto}`)
    .join(' · ')
}

// ------------------------------------------------------------
//  Cómo quedó la cuenta
// ------------------------------------------------------------

/**
 * Qué pasó con la plata de este pedido.
 *
 * Tres situaciones distintas que no hay que mezclar:
 *   · pagó de menos          → QUEDA DEBIENDO
 *   · pagó de más y devolvés → VUELTO
 *   · pagó de más y no devolvés → LE QUEDA A FAVOR para la próxima
 *
 * La diferencia entre las dos últimas no la puede adivinar la app:
 * la decide ella en el momento, por eso es una casilla.
 *
 * `saldoUsado` es plata que el cliente YA tenía a favor de un pedido
 * anterior y se aplica a este. No la pone de su bolsillo hoy: sale de
 * lo que había dejado antes. Por eso baja lo que tiene que pagar, y no
 * cuenta como pago nuevo.
 */
export function estadoDePago({ total, pagado, dejarAFavor = false, saldoUsado = 0 } = {}) {
  const bruto = Math.max(0, Number(total) || 0)
  // No se puede usar más saldo que lo que sale el pedido: si tiene $500
  // a favor y el pedido es de $300, se aplican $300 y le quedan $200.
  const usado = redondear(Math.min(bruto, Math.max(0, Number(saldoUsado) || 0)))

  const debia = redondear(bruto - usado)
  const puso = Math.max(0, Number(pagado) || 0)

  const debe = redondear(Math.max(0, debia - puso))
  const sobra = redondear(Math.max(0, puso - debia))

  return {
    pagado: puso,
    saldoUsado: usado,
    // Lo que tiene que poner hoy de su bolsillo, ya descontado el saldo.
    aPagar: debia,
    debe,
    sobra,
    aFavor: dejarAFavor ? sobra : 0,
    vuelto: dejarAFavor ? 0 : sobra,
    // Pagó todo (o de más). Sirve para no gritar "debe plata" en un
    // pedido recién anotado, donde todavía no pagó nada y es normal.
    saldado: debe === 0,
    // Solo hay algo que avisar si YA puso plata y no alcanzó, o si
    // sobró algo. Un pedido en cero recién anotado no es una alerta.
    hayAlgoQueAvisar: (puso > 0 && debe > 0) || sobra > 0,
  }
}

/**
 * La cuenta de un pedido tal como está guardado.
 *
 * Existe para no repetir en cada pantalla el `p.pagado ?? p.abonaCon`
 * —`abonaCon` es el nombre viejo del campo— ni olvidarse de pasar el
 * saldo usado. Si un día se agrega otro campo a la cuenta, se toca acá
 * y las tres pantallas se enteran solas.
 */
export function cuentaDe(pedido) {
  return estadoDePago({
    total: pedido?.total,
    pagado: pedido?.pagado ?? pedido?.abonaCon,
    dejarAFavor: pedido?.dejarAFavor,
    saldoUsado: pedido?.saldoUsado,
  })
}

/**
 * ¿Este pedido cuenta como DEUDA del cliente?
 *
 * La regla no es "total − pagado" a secas, y la diferencia importa
 * muchísimo para que la ficha del cliente sea creíble:
 *
 *   · COBRADO   → no debe nada, punto. El botón de un toque marca
 *                 cobrado sin preguntar el monto, y mucha gente lo usa
 *                 así y nunca escribe cuánto le pagaron. Si acá
 *                 hiciéramos la resta, TODOS los clientes aparecerían
 *                 debiendo todo. Sería un registro que no sirve.
 *   · ENTREGADO → debe lo que falte. Se lo llevó y no lo pagó: esa es
 *                 exactamente la plata tuya que anda dando vueltas.
 *   · PENDIENTE → solo si ya puso algo y no alcanzó (una seña). Un
 *                 pedido anotado y sin pagar no es una deuda: todavía
 *                 ni lo hiciste.
 *
 * Es la misma regla que usa el filtro "Me deben", y lo es a propósito:
 * si los dos números no coincidieran, no se le podría creer a ninguno.
 */
export function deudaDePedido(pedido) {
  const pago = cuentaDe(pedido)
  if (pago.debe <= 0) return 0
  if (pedido?.estado === COBRADO) return 0
  if (pedido?.estado === ENTREGADO) return pago.debe
  return pago.pagado > 0 ? pago.debe : 0
}

export const ETIQUETA_ESTADO = {
  [PENDIENTE]: 'Pendiente',
  [ENTREGADO]: 'Entregado',
  [COBRADO]: 'Cobrado',
}

/** El siguiente paso natural, para el botón de un toque. */
export const SIGUIENTE_ESTADO = {
  [PENDIENTE]: ENTREGADO,
  [ENTREGADO]: COBRADO,
  [COBRADO]: null,
}

function coleccion(uid) {
  return collection(db, 'users', uid, 'pedidos')
}

/** Limpia y valida antes de mandar. Las reglas validan de nuevo del lado del servidor. */
export const MAX_ITEMS = 20

function normalizar(datos) {
  const tipo = TIPOS.includes(datos.tipo) ? datos.tipo : TIPO_PEDIDO
  const cliente = String(datos.cliente ?? '').trim().slice(0, 60)

  const items = (Array.isArray(datos.items) ? datos.items : [])
    .slice(0, MAX_ITEMS)
    .map((i) => ({
      producto: String(i?.producto ?? '').trim().slice(0, 80),
      // De qué receta salió, para poder calcular la ganancia. Puede no
      // haber ninguna: un producto suelto también vale.
      recetaId: i?.recetaId ? String(i.recetaId).slice(0, 40) : '',
      cantidad: Math.max(0, Number(i?.cantidad) || 0),
      precioUnitario: Math.max(0, Number(i?.precioUnitario) || 0),
    }))
    .filter((i) => i.producto && i.cantidad > 0)

  // Una venta de mostrador no tiene a quién ponerle nombre, y pedirlo
  // sería justamente el paso que hace que no se anote.
  if (!cliente && tipo === TIPO_PEDIDO) throw new Error('Poné para quién es el pedido.')
  if (items.length === 0) throw new Error('Agregá al menos un producto con su cantidad.')

  const estado = ESTADOS.includes(datos.estado) ? datos.estado : PENDIENTE

  return {
    tipo,
    cliente,
    items,
    // El total se guarda calculado: así el resumen del mes suma un
    // campo en vez de recorrer los productos de cada pedido.
    total: totalDeItems(items),
    estado,
    // Fecha simple 'AAAA-MM-DD': no necesitamos hora y así se ordena solo.
    fechaEntrega: String(datos.fechaEntrega ?? '').slice(0, 10),
    // Cómo paga. Vacío es una respuesta válida: al anotar el pedido
    // muchas veces todavía no se sabe.
    medioPago: MEDIOS_PAGO.includes(datos.medioPago) ? datos.medioPago : '',
    // Cuánta plata entregó. Sirve para las tres cosas: el vuelto del
    // efectivo, lo que queda debiendo y lo que le queda a favor.
    pagado: Math.max(0, Number(datos.pagado) || 0),
    // Si sobró plata: ¿se la devolvés o se la dejás anotada para la
    // próxima? Eso lo decide ella, la app no lo puede adivinar.
    dejarAFavor: Boolean(datos.dejarAFavor),
    // Cuánto del saldo a favor que el cliente traía de antes se aplicó
    // a este pedido. Es lo que hace que un saldo a favor se pueda
    // gastar: sin este número, la plata quedaría anotada para siempre.
    saldoUsado: Math.max(0, Number(datos.saldoUsado) || 0),
    nota: String(datos.nota ?? '').trim().slice(0, 300),
  }
}

export function escucharPedidos(uid, onDatos, onError, tope = 200) {
  const q = query(coleccion(uid), orderBy('creadoEn', 'desc'), limit(tope))
  return onSnapshot(
    q,
    (snap) => onDatos(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  )
}

export async function crearPedido(uid, datos) {
  const limpio = normalizar(datos)
  const ref = await addDoc(coleccion(uid), {
    ...limpio,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  })
  return ref.id
}

export async function actualizarPedido(uid, id, datos) {
  const limpio = normalizar(datos)
  await updateDoc(doc(db, 'users', uid, 'pedidos', id), {
    ...limpio,
    actualizadoEn: serverTimestamp(),
  })
}

/** Avanzar de estado con un toque, sin abrir el formulario. */
export async function avanzarEstado(uid, pedido) {
  const siguiente = SIGUIENTE_ESTADO[pedido.estado] ?? null
  if (!siguiente) return

  const cambios = { estado: siguiente, actualizadoEn: serverTimestamp() }

  // Pasar a COBRADO es decir "ya me pagó todo". Si el monto quedó corto
  // —o nunca se escribió, que es lo normal cuando se usa este botón—,
  // lo completamos acá.
  //
  // Sin esto el pedido diría "cobrado" y "pagado $0" al mismo tiempo, y
  // la ficha del cliente tendría que elegir a cuál de los dos creerle.
  // Además deja el número anotado: dentro de tres meses, "cobrado
  // $1.020" se entiende y "cobrado, pagado 0" no.
  if (siguiente === COBRADO) {
    const pago = cuentaDe(pedido)
    if (pago.pagado < pago.aPagar) cambios.pagado = pago.aPagar
  }

  await updateDoc(doc(db, 'users', uid, 'pedidos', pedido.id), cambios)
}

export async function borrarPedido(uid, id) {
  await deleteDoc(doc(db, 'users', uid, 'pedidos', id))
}

// ------------------------------------------------------------
//  Resúmenes (funciones puras: se testean solas)
// ------------------------------------------------------------

/** AAAA-MM del pedido, para agrupar por mes. */
function mesDe(pedido) {
  if (pedido?.fechaEntrega) return String(pedido.fechaEntrega).slice(0, 7)
  const c = pedido?.creadoEn
  const d = typeof c?.toDate === 'function' ? c.toDate() : c ? new Date(c) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Lo que se muestra arriba de la lista.
 *
 * `cobrado` es plata que YA está. `porCobrar` es plata entregada que
 * todavía no te pagaron: verla separada es medio punto del asunto de
 * llevar los pedidos anotados.
 */
export function resumirPedidos(pedidos = [], mes = null) {
  const delMes = mes ? pedidos.filter((p) => mesDe(p) === mes) : pedidos

  const suma = (lista) => lista.reduce((s, p) => s + (Number(p.total) || 0), 0)
  const pendientes = delMes.filter((p) => p.estado === PENDIENTE)
  const entregados = delMes.filter((p) => p.estado === ENTREGADO)
  const cobrados = delMes.filter((p) => p.estado === COBRADO)

  return {
    cantidad: delMes.length,
    pendientes: pendientes.length,
    porHacer: suma(pendientes),
    porCobrar: suma(entregados),
    cobrado: suma(cobrados),
    total: suma(delMes),
  }
}

// ------------------------------------------------------------
//  Buscar, filtrar y ordenar
// ------------------------------------------------------------

const sinTildes = (t) =>
  String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** AAAA-MM-DD de hoy, en hora local (no UTC: en Uruguay daría otro día). */
export function hoyISO(fecha = new Date()) {
  const d = fecha
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`
}

/**
 * Tenía que estar entregado y no lo está.
 *
 * Solo cuentan los PENDIENTES: uno entregado pero sin cobrar no está
 * atrasado en la cocina, está atrasado en el bolsillo, y eso ya lo
 * muestra "te deben".
 */
export function estaAtrasado(pedido, hoy = hoyISO()) {
  if (pedido?.estado !== PENDIENTE) return false
  const f = String(pedido?.fechaEntrega ?? '')
  return f !== '' && f < hoy
}

/** Todos los productos que aparecen en los pedidos, para el filtro. */
export function productosDePedidos(pedidos = []) {
  const vistos = new Map()
  for (const p of pedidos) {
    for (const i of itemsDe(p)) {
      const nombre = String(i?.producto ?? '').trim()
      if (!nombre) continue
      const clave = sinTildes(nombre)
      if (!vistos.has(clave)) vistos.set(clave, nombre)
    }
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'es'))
}

/** Todos los clientes que aparecen, para el filtro. */
export function clientesDePedidos(pedidos = []) {
  const vistos = new Map()
  for (const p of pedidos) {
    const nombre = String(p?.cliente ?? '').trim()
    if (!nombre) continue
    const clave = sinTildes(nombre)
    if (!vistos.has(clave)) vistos.set(clave, nombre)
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'es'))
}

/**
 * @param filtros.tipo       'pedido' | 'venta'
 * @param filtros.texto      busca en cliente, productos y nota
 * @param filtros.mes        'AAAA-MM'
 * @param filtros.desde/hasta  'AAAA-MM-DD'
 * @param filtros.cliente    nombre exacto
 * @param filtros.producto   nombre exacto de un producto del pedido
 * @param filtros.estado     'pendiente' | 'entregado' | 'cobrado'
 * @param filtros.soloDeben     los que pagaron de menos
 * @param filtros.soloAtrasados los pendientes con la fecha vencida
 * @param filtros.soloHoy       los que se entregan hoy
 */
export function filtrarPedidos(pedidos = [], filtros = {}) {
  const texto = sinTildes(filtros.texto).trim()
  const hoy = filtros.hoy ?? hoyISO()

  return pedidos.filter((p) => {
    if (filtros.tipo && tipoDe(p) !== filtros.tipo) return false
    if (filtros.estado && p.estado !== filtros.estado) return false

    const fecha = String(p.fechaEntrega ?? '')
    if (filtros.mes && fecha.slice(0, 7) !== filtros.mes) return false
    if (filtros.desde && (fecha === '' || fecha < filtros.desde)) return false
    if (filtros.hasta && (fecha === '' || fecha > filtros.hasta)) return false

    if (filtros.cliente && sinTildes(p.cliente) !== sinTildes(filtros.cliente)) return false

    const items = itemsDe(p)
    if (
      filtros.producto &&
      !items.some((i) => sinTildes(i.producto) === sinTildes(filtros.producto))
    ) {
      return false
    }

    // "De hoy" es lo que hay que tener pronto para hoy, sin importar
    // el estado: si ya lo entregaste sigue siendo de hoy.
    if (filtros.soloHoy && fecha !== hoy) return false

    if (filtros.soloAtrasados && !estaAtrasado(p, hoy)) return false

    // Misma regla que la ficha del cliente, para que los dos números
    // digan lo mismo. Está explicada en deudaDePedido().
    if (filtros.soloDeben && deudaDePedido(p) <= 0) return false

    if (texto) {
      const enTodo = sinTildes(
        [p.cliente, p.nota, ...items.map((i) => i.producto)].join(' ')
      )
      if (!enTodo.includes(texto)) return false
    }

    return true
  })
}

// El primero es el que se usa por defecto: lo último anotado arriba.
export const ORDENES_PEDIDOS = [
  { clave: 'recientes', etiqueta: 'Más recientes' },
  { clave: 'entrega', etiqueta: 'Entrega más próxima' },
  { clave: 'caros', etiqueta: 'Más caro' },
  { clave: 'baratos', etiqueta: 'Más barato' },
  { clave: 'cliente', etiqueta: 'Cliente (A-Z)' },
]

/** Fecha para ordenar: la de entrega, y si no hay, cuándo se anotó. */
function fechaDeOrden(p) {
  if (p?.fechaEntrega) return String(p.fechaEntrega)
  const c = p?.creadoEn
  const d = typeof c?.toDate === 'function' ? c.toDate() : c ? new Date(c) : null
  return d && !Number.isNaN(d.getTime()) ? hoyISO(d) : ''
}

export function ordenarPedidos(pedidos = [], clave = 'recientes') {
  const copia = [...pedidos]
  const porFecha = (a, b) => fechaDeOrden(a).localeCompare(fechaDeOrden(b))

  switch (clave) {
    case 'entrega':
      // Lo que hay que entregar antes, primero. Los que no tienen fecha
      // van al final: no se pueden ordenar y no deberían encabezar nada.
      return copia.sort((a, b) => {
        const fa = fechaDeOrden(a)
        const fb = fechaDeOrden(b)
        if (!fa && !fb) return 0
        if (!fa) return 1
        if (!fb) return -1
        return fa.localeCompare(fb)
      })
    case 'caros':
      return copia.sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0))
    case 'baratos':
      return copia.sort((a, b) => (Number(a.total) || 0) - (Number(b.total) || 0))
    case 'cliente':
      return copia.sort((a, b) =>
        String(a.cliente ?? '').localeCompare(String(b.cliente ?? ''), 'es')
      )
    default:
      return copia.sort((a, b) => porFecha(b, a))
  }
}

/** Los meses que tienen pedidos, del más nuevo al más viejo. */
export function mesesConPedidos(pedidos = []) {
  return [...new Set(pedidos.map(mesDe).filter(Boolean))].sort().reverse()
}

/** "2026-09" → "septiembre de 2026" */
export function nombreDeMes(mes) {
  if (!mes) return ''
  const [a, m] = mes.split('-')
  const d = new Date(Number(a), Number(m) - 1, 1)
  if (Number.isNaN(d.getTime())) return mes
  return d.toLocaleDateString('es-UY', { month: 'long', year: 'numeric' })
}
