// ============================================================
//  Acceso a datos de INGREDIENTES  ->  users/{uid}/ingredientes/{id}
//  Son privados: solo los ve su dueño (ver firestore.rules).
// ============================================================

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../lib/firebase.js'

function coleccion(uid) {
  return collection(db, 'users', uid, 'ingredientes')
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

export async function crearIngrediente(uid, datos) {
  const limpio = normalizar(datos)
  const ref = await addDoc(coleccion(uid), {
    ...limpio,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  })
  return ref.id
}

export async function actualizarIngrediente(uid, id, datos) {
  const limpio = normalizar(datos)
  await updateDoc(doc(db, 'users', uid, 'ingredientes', id), {
    ...limpio,
    actualizadoEn: serverTimestamp(),
  })
}

export async function borrarIngrediente(uid, id) {
  await deleteDoc(doc(db, 'users', uid, 'ingredientes', id))
}

/** Convierte la lista en un mapa { id: ingrediente } para el motor de costos. */
export function comoCatalogo(lista) {
  return Object.fromEntries((lista ?? []).map((i) => [i.id, i]))
}
