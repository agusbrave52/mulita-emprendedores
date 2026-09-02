// ============================================================
//  Acceso a datos de INGREDIENTES  ->  users/{uid}/ingredientes/{id}
//  Son privados: solo los ve su dueño (ver firestore.rules).
//
//  Cada ingrediente guarda además su historial de precios en
//  users/{uid}/ingredientes/{id}/historial/{entrada}
//  Se escribe una entrada al crearlo y cada vez que cambia el
//  precio o la cantidad del paquete. Nunca se edita: es un registro.
// ============================================================

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { aBase } from '../lib/unidades.js'

function coleccion(uid) {
  return collection(db, 'users', uid, 'ingredientes')
}

function coleccionHistorial(uid, id) {
  return collection(db, 'users', uid, 'ingredientes', id, 'historial')
}

/**
 * Escucha en tiempo real la lista de ingredientes del usuario.
 * Devuelve la función para dejar de escuchar (llamala en el cleanup del useEffect).
 */
export function escucharIngredientes(uid, onDatos, onError) {
  const q = query(coleccion(uid), orderBy('nombre'))
  return onSnapshot(
    q,
    (snap) => onDatos(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  )
}

/** Limpia y valida antes de mandar. Las reglas del servidor validan de nuevo. */
function normalizar(datos) {
  const nombre = String(datos.nombre ?? '').trim()
  const marca = String(datos.marca ?? '').trim()
  const cantidad = Number(datos.cantidad)
  const precio = Number(datos.precio)

  if (!nombre) throw new Error('El nombre es obligatorio.')
  if (nombre.length > 80) throw new Error('El nombre es demasiado largo.')
  if (marca.length > 60) throw new Error('La marca es demasiado larga.')
  if (!Number.isFinite(cantidad) || cantidad <= 0) throw new Error('La cantidad debe ser mayor a 0.')
  if (!Number.isFinite(precio) || precio < 0) throw new Error('El precio no puede ser negativo.')
  if (!['g', 'kg', 'ml', 'l', 'unidad'].includes(datos.unidad)) throw new Error('Unidad inválida.')

  return { nombre, marca, cantidad, unidad: datos.unidad, precio }
}

/** Una entrada del historial, con el precio por unidad base ya calculado. */
function entradaHistorial(ing) {
  return {
    precio: ing.precio,
    cantidad: ing.cantidad,
    unidad: ing.unidad,
    precioUnitario: ing.precio / aBase(ing.cantidad, ing.unidad),
    fecha: serverTimestamp(),
  }
}

export async function crearIngrediente(uid, datos) {
  const limpio = normalizar(datos)
  const ref = await addDoc(coleccion(uid), {
    ...limpio,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  })

  // Primer punto del historial: el precio con el que nació.
  //
  // Va aparte y NO puede tumbar la creación. El historial es una
  // comodidad; el ingrediente es el dato. Si esto fallaba, la función
  // tiraba error con el ingrediente YA creado, y quien llamaba creía
  // que no se había guardado nada. Eso mentía en la pantalla y hacía
  // que la gente lo cargara dos veces.
  try {
    await addDoc(coleccionHistorial(uid, ref.id), entradaHistorial(limpio))
  } catch (e) {
    console.warn(
      `[Mulita] "${limpio.nombre}" se guardó, pero no pude anotar su primer precio en el historial:`,
      e.code ?? e.message
    )
  }

  return ref.id
}

/**
 * Guarda los cambios. Si cambió el precio o la cantidad del paquete,
 * suma un punto al historial.
 *
 * @param {Object} anterior  cómo estaba antes, para saber si cambió el precio
 */
export async function actualizarIngrediente(uid, id, datos, anterior = null) {
  const limpio = normalizar(datos)
  await updateDoc(doc(db, 'users', uid, 'ingredientes', id), {
    ...limpio,
    actualizadoEn: serverTimestamp(),
  })

  const cambioElPrecio =
    !anterior ||
    Number(anterior.precio) !== limpio.precio ||
    Number(anterior.cantidad) !== limpio.cantidad ||
    anterior.unidad !== limpio.unidad

  if (cambioElPrecio) {
    await addDoc(coleccionHistorial(uid, id), entradaHistorial(limpio))
  }
}

export async function borrarIngrediente(uid, id) {
  // El historial es una subcolección: Firestore no la borra sola.
  try {
    const snap = await getDocs(coleccionHistorial(uid, id))
    if (!snap.empty) {
      const lote = writeBatch(db)
      snap.docs.forEach((d) => lote.delete(d.ref))
      await lote.commit()
    }
  } catch {
    /* si falla, el ingrediente igual se borra */
  }
  await deleteDoc(doc(db, 'users', uid, 'ingredientes', id))
}

/** Historial de un ingrediente, del más nuevo al más viejo. */
export function escucharHistorial(uid, id, onDatos, onError, tope = 30) {
  const q = query(coleccionHistorial(uid, id), orderBy('fecha', 'desc'), limit(tope))
  return onSnapshot(
    q,
    (snap) => onDatos(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    onError
  )
}

/**
 * Resume el historial: cuánto cambió el precio unitario desde la
 * entrada más vieja que tenemos, y desde cuándo.
 */
export function resumirHistorial(historial) {
  const puntos = (historial ?? []).filter((h) => Number.isFinite(Number(h.precioUnitario)))
  if (puntos.length < 2) return null

  const nuevo = puntos[0]
  const viejo = puntos[puntos.length - 1]
  const desde = Number(viejo.precioUnitario)
  const hasta = Number(nuevo.precioUnitario)
  if (!desde) return null

  const variacion = ((hasta - desde) / desde) * 100
  return {
    variacion,
    desde,
    hasta,
    fechaDesde: viejo.fecha,
    cambios: puntos.length,
  }
}

/** Convierte la lista en un mapa { id: ingrediente } para el motor de costos. */
export function comoCatalogo(lista) {
  return Object.fromEntries((lista ?? []).map((i) => [i.id, i]))
}

/**
 * Cuántas veces se usa cada ingrediente en las recetas del usuario.
 * Sirve para ofrecer primero los que más usa.
 */
export function contarUsos(recetas) {
  const cuenta = {}
  for (const r of recetas ?? []) {
    for (const l of r.ingredientes ?? []) {
      if (l.ingredienteId) cuenta[l.ingredienteId] = (cuenta[l.ingredienteId] ?? 0) + 1
    }
  }
  return cuenta
}

/** Texto comparable: sin acentos, sin mayúsculas, sin signos. */
export function normalizarNombre(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Busca en MIS ingredientes el que más se parece a un nombre suelto.
 * Se usa al copiar la receta de otra persona.
 * Devuelve { ingrediente, confianza } o null.
 */
export function buscarParecido(nombre, misIngredientes) {
  const objetivo = normalizarNombre(nombre)
  if (!objetivo) return null

  const palabras = new Set(objetivo.split(' ').filter((p) => p.length > 2))
  let mejor = null

  for (const ing of misIngredientes ?? []) {
    const candidato = normalizarNombre(ing.nombre)
    let puntos = 0

    if (candidato === objetivo) puntos = 100
    else if (candidato.startsWith(objetivo) || objetivo.startsWith(candidato)) puntos = 80
    else if (candidato.includes(objetivo) || objetivo.includes(candidato)) puntos = 65
    else {
      // Palabras en común: "harina 0000" contra "harina de trigo"
      const suyas = new Set(candidato.split(' ').filter((p) => p.length > 2))
      const comunes = [...palabras].filter((p) => suyas.has(p)).length
      const total = Math.max(palabras.size, suyas.size, 1)
      puntos = Math.round((comunes / total) * 60)
    }

    if (!mejor || puntos > mejor.confianza) mejor = { ingrediente: ing, confianza: puntos }
  }

  // Por debajo de 40 la sugerencia sería más molesta que útil.
  return mejor && mejor.confianza >= 40 ? mejor : null
}
