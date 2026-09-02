// ============================================================
//  Acceso a datos de RECETAS  ->  recetas/{id}  (colección global)
//
//  Quedó global por historia: cuando existía Explorar hacía falta
//  listar "las recetas públicas de todos". Hoy nadie ve las recetas
//  de nadie —las reglas exigen ser el dueño para leerlas— y mover
//  todo a users/{uid}/recetas obligaría a migrar los datos de quien
//  ya está usando la app, sin ganar nada. La seguridad la da el
//  campo ownerId + las reglas de Firestore, no la ruta.
// ============================================================

import {
  collection,
  deleteField,
  doc,
  addDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore'
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, storage } from '../lib/firebase.js'

const RECETAS = collection(db, 'recetas')

export const recetaVacia = () => ({
  titulo: '',
  icono: 'torta',
  descripcion: '',
  imagenUrl: '',
  // Si la receta es copia de otra, guardamos de cuál: el título de una
  // copia queda congelado para que siga diciendo de quién era.
  copiadaDe: null,
  pasos: [],
  ingredientes: [], // [{ ingredienteId, nombre, cantidad, unidad, snapshot }]
  otrosCostos: [], // [{ concepto, monto }] — gas, luz, packaging, tu tiempo…
  unidadesProducidas: 0,
  cantidadPorVenta: 1,
  precioPorVenta: 0,
})

/** Mis recetas, en tiempo real. */
export function escucharMisRecetas(uid, onDatos, onError) {
  const q = query(RECETAS, where('ownerId', '==', uid), orderBy('actualizadoEn', 'desc'))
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

  // Costos que no son ingredientes. Se guardan tal cual: son montos
  // fijos por tanda, no dependen de ningún catálogo.
  const otrosCostos = (receta.otrosCostos ?? [])
    .slice(0, 20)
    .map((o) => ({
      concepto: String(o?.concepto ?? '').trim().slice(0, 60),
      monto: Math.max(0, Number(o?.monto) || 0),
    }))
    .filter((o) => o.concepto !== '' || o.monto > 0)

  const copiadaDe = receta.copiadaDe ? String(receta.copiadaDe).slice(0, 40) : null

  return {
    ownerId: uid,
    copiadaDe,
    titulo,
    // Un emoji ocupa a lo sumo un par de caracteres; recortamos por las dudas.
    icono: String(receta.icono ?? 'torta').slice(0, 24),
    descripcion: String(receta.descripcion ?? '').slice(0, 2000),
    imagenUrl: String(receta.imagenUrl ?? ''),
    pasos,
    ingredientes,
    otrosCostos,
    unidadesProducidas: Math.max(0, Number(receta.unidadesProducidas) || 0),
    cantidadPorVenta: Math.max(0, Number(receta.cantidadPorVenta) || 0),
    precioPorVenta: Math.max(0, Number(receta.precioPorVenta) || 0),
    // Foto del costo y el precio al momento de guardar. Es lo que
    // después deja decir "el costo subió 14% y tu precio sigue igual".
    // Sin esto habría que reconstruir el costo viejo leyendo el
    // historial de cada ingrediente: muchas lecturas para un aviso.
    snapshotPrecio: receta.snapshotPrecio ?? null,
  }
}

// Antes acá se copiaba el nombre y el @usuario del autor dentro de
// cada receta, para firmarlas en Explorar sin leer el perfil aparte.
// Sin Explorar, la única persona que ve la receta es su dueño: no
// hace falta decirle quién la escribió.

export async function crearReceta(uid, receta) {
  const limpia = normalizar(receta, uid)
  const ref = await addDoc(RECETAS, {
    ...limpia,
    creadoEn: serverTimestamp(),
    actualizadoEn: serverTimestamp(),
  })
  return ref.id
}

// deleteField() sobre un campo que no existe no hace nada, así que
// esto es inofensivo en las recetas nuevas.
const SOBRANTES_VIEJOS = {
  publica: deleteField(),
  autorNombre: deleteField(),
  autorUsuario: deleteField(),
}

export async function actualizarReceta(uid, id, receta) {
  const limpia = normalizar(receta, uid)
  await updateDoc(doc(db, 'recetas', id), {
    ...limpia,
    // Las recetas guardadas antes de sacar Explorar todavía tienen
    // `publica` y la firma del autor. Las reglas ya no las miran, pero
    // dejar un `publica: true` colgado en la base es basura confusa:
    // la primera vez que la receta se edita, se van.
    ...SOBRANTES_VIEJOS,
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
