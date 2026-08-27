// ============================================================
//  Acceso a datos de RECETAS  ->  recetas/{id}  (colección global)
//
//  ¿Por qué global y no dentro de users/{uid}? Porque necesitás
//  listar "las recetas públicas de TODOS". Con una subcolección eso
//  requiere consultas de grupo; así es más simple y más barato.
//  La seguridad la da el campo ownerId + las reglas de Firestore.
// ============================================================

import {
  collection,
  doc,
  addDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore'
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, storage } from '../lib/firebase.js'

const RECETAS = collection(db, 'recetas')

export const recetaVacia = () => ({
  titulo: '',
  descripcion: '',
  imagenUrl: '',
  publica: false,
  pasos: [],
  ingredientes: [], // [{ ingredienteId, nombre, cantidad, unidad, snapshot }]
  unidadesProducidas: 0,
  cantidadPorVenta: 1,
  precioPorVenta: 0,
})

/** Mis recetas, en tiempo real. */
export function escucharMisRecetas(uid, onDatos, onError) {
  const q = query(RECETAS, where('ownerId', '==', uid), orderBy('actualizadoEn', 'desc'))
  return onSnapshot(q, (s) => onDatos(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}

/** Recetas públicas de todos los usuarios. */
export function escucharRecetasPublicas(onDatos, onError, tope = 50) {
  const q = query(
    RECETAS,
    where('publica', '==', true),
    orderBy('actualizadoEn', 'desc'),
    limit(tope)
  )
  return onSnapshot(q, (s) => onDatos(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}

export async function obtenerReceta(id) {
  const snap = await getDoc(doc(db, 'recetas', id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

function normalizar(receta, uid) {
  const titulo = String(receta.titulo ?? '').trim()
  if (!titulo) throw new Error('La receta necesita un título.')
  if (titulo.length > 120) throw new Error('El título es demasiado largo.')

  const pasos = (receta.pasos ?? [])
    .map((p) => String(p ?? '').trim())
    .filter(Boolean)
    .slice(0, 60)

  const ingredientes = (receta.ingredientes ?? []).slice(0, 80).map((l) => ({
    ingredienteId: String(l.ingredienteId ?? ''),
    nombre: String(l.nombre ?? '').slice(0, 80),
    cantidad: Number(l.cantidad) || 0,
    unidad: l.unidad ?? 'g',
    // Guardamos una foto del precio del ingrediente en el momento.
    // Si después borrás el ingrediente, la receta sigue costeando.
    snapshot: l.snapshot
      ? {
          cantidad: Number(l.snapshot.cantidad) || 0,
          unidad: l.snapshot.unidad ?? 'g',
          precio: Number(l.snapshot.precio) || 0,
        }
      : null,
  }))

  return {
    ownerId: uid,
    titulo,
    descripcion: String(receta.descripcion ?? '').slice(0, 2000),
    imagenUrl: String(receta.imagenUrl ?? ''),
    publica: Boolean(receta.publica),
    pasos,
    ingredientes,
    unidadesProducidas: Math.max(0, Number(receta.unidadesProducidas) || 0),
    cantidadPorVenta: Math.max(0, Number(receta.cantidadPorVenta) || 0),
    precioPorVenta: Math.max(0, Number(receta.precioPorVenta) || 0),
  }
}

export async function crearReceta(uid, receta, nombreAutor) {
  const limpia = normalizar(receta, uid)
  const ref = await addDoc(RECETAS, {
    ...limpia,
    autorNombre: String(nombreAutor ?? '').slice(0, 60),
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  })
  return ref.id
}

export async function actualizarReceta(uid, id, receta, nombreAutor) {
  const limpia = normalizar(receta, uid)
  await updateDoc(doc(db, 'recetas', id), {
    ...limpia,
    autorNombre: String(nombreAutor ?? '').slice(0, 60),
    actualizadoEn: serverTimestamp(),
  })
}

export async function borrarReceta(uid, receta) {
  if (receta.imagenUrl) {
    try {
      await deleteObject(storageRef(storage, `recetas/${uid}/${receta.id}`))
    } catch {
      /* la imagen puede no existir; no es un error grave */
    }
  }
  await deleteDoc(doc(db, 'recetas', receta.id))
}

/** Sube la imagen y devuelve la URL pública. Valida tipo y tamaño antes. */
export async function subirImagen(uid, recetaId, archivo) {
  if (!archivo) return ''
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
    throw new Error('La imagen debe ser JPG, PNG o WEBP.')
  }
  if (archivo.size > 3 * 1024 * 1024) {
    throw new Error('La imagen no puede pesar más de 3 MB.')
  }
  let ref
  try {
    ref = storageRef(storage, `recetas/${uid}/${recetaId}`)
  } catch {
    // Pasa cuando todavía no activaste Storage en la consola de Firebase.
    throw new Error(
      'Todavía no está activado el almacenamiento de imágenes. ' +
        'Activá Storage en la consola de Firebase y agregá VITE_FIREBASE_STORAGE_BUCKET al .env.local. ' +
        'Mientras tanto podés guardar la receta sin imagen.'
    )
  }
  await uploadBytes(ref, archivo, { contentType: archivo.type })
  return await getDownloadURL(ref)
}
