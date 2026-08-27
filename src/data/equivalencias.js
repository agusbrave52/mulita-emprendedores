// ============================================================
//  Equivalencias de medidas caseras (1 taza de harina -> gramos)
//  Hay una tabla base que viene con la app, y cada usuario puede
//  agregar las suyas en users/{uid}/equivalencias.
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

// Valores aproximados de referencia (taza estándar de 240 ml).
// Son estimativos de cocina, no mediciones exactas.
export const EQUIVALENCIAS_BASE = [
  { nombre: 'Harina 0000', medida: '1 taza', gramos: 120 },
  { nombre: 'Harina integral', medida: '1 taza', gramos: 130 },
  { nombre: 'Azúcar común', medida: '1 taza', gramos: 200 },
  { nombre: 'Azúcar impalpable', medida: '1 taza', gramos: 120 },
  { nombre: 'Azúcar rubia', medida: '1 taza (compacta)', gramos: 220 },
  { nombre: 'Aceite', medida: '1 taza', gramos: 218 },
  { nombre: 'Leche', medida: '1 taza', gramos: 245 },
  { nombre: 'Agua', medida: '1 taza', gramos: 240 },
  { nombre: 'Manteca', medida: '1 taza', gramos: 227 },
  { nombre: 'Manteca', medida: '1 cucharada', gramos: 14 },
  { nombre: 'Cacao amargo', medida: '1 taza', gramos: 100 },
  { nombre: 'Avena arrollada', medida: '1 taza', gramos: 90 },
  { nombre: 'Arroz crudo', medida: '1 taza', gramos: 185 },
  { nombre: 'Sal fina', medida: '1 cucharadita', gramos: 6 },
  { nombre: 'Polvo de hornear', medida: '1 cucharadita', gramos: 4 },
  { nombre: 'Levadura seca', medida: '1 cucharadita', gramos: 3 },
  { nombre: 'Miel', medida: '1 cucharada', gramos: 21 },
  { nombre: 'Huevo mediano', medida: '1 unidad', gramos: 55 },
  { nombre: 'Queso rallado', medida: '1 taza', gramos: 100 },
  { nombre: 'Nueces picadas', medida: '1 taza', gramos: 120 },
]

function coleccion(uid) {
  return collection(db, 'users', uid, 'equivalencias')
}

export function escucharEquivalencias(uid, onDatos, onError) {
  const q = query(coleccion(uid), orderBy('nombre'))
  return onSnapshot(q, (s) => onDatos(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}

export async function crearEquivalencia(uid, datos) {
  const nombre = String(datos.nombre ?? '').trim()
  const gramos = Number(datos.gramos)
  if (!nombre) throw new Error('Poné un nombre.')
  if (!Number.isFinite(gramos) || gramos <= 0) throw new Error('Los gramos deben ser mayor a 0.')
  await addDoc(coleccion(uid), {
    nombre,
    medida: String(datos.medida ?? '1 taza').slice(0, 40),
    gramos,
    creadoEn: serverTimestamp(),
  })
}

export async function actualizarEquivalencia(uid, id, datos) {
  const gramos = Number(datos.gramos)
  if (!Number.isFinite(gramos) || gramos <= 0) throw new Error('Los gramos deben ser mayor a 0.')
  await updateDoc(doc(db, 'users', uid, 'equivalencias', id), {
    nombre: String(datos.nombre ?? '').trim(),
    medida: String(datos.medida ?? '1 taza').slice(0, 40),
    gramos,
  })
}

export async function borrarEquivalencia(uid, id) {
  await deleteDoc(doc(db, 'users', uid, 'equivalencias', id))
}
