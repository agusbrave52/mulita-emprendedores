// ============================================================
//  PERFIL
//
//  Un solo documento por persona: users/{uid}
//
//  ------------------------------------------------------------
//  POR QUÉ YA NO HAY @USUARIO
//  ------------------------------------------------------------
//  El @usuario existía por una sola razón: firmar las recetas que
//  se publicaban en Explorar y armar la URL /u/nombre. Sacado
//  Explorar, no cumplía ninguna función —para entrar se usa el
//  correo, no el usuario— y encima obligaba a:
//
//    · una colección `usernames` aparte, legible sin login
//    · chequear disponibilidad mientras alguien se registra
//    · un paso más en el alta, justo donde más gente abandona
//    · un lote de tres escrituras para cambiarlo
//
//  Todo eso para un dato que ya no se muestra en ningún lado.
//
//  El perfil quedó en tres campos, los tres opcionales, y ninguno
//  sale de la cuenta: nombre, apellido y desde cuándo emprende.
//  Se usan para saludar y nada más.
// ============================================================

import { doc, deleteField, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../lib/firebase.js'

const CAMPOS = ['nombre', 'apellido', 'emprendiendoDesde']

// Campos que el perfil tenía antes y ya no existen.
const CAMPOS_VIEJOS = ['usuario', 'lugar', 'bio', 'fotoUrl']

function limpiar(datos) {
  return {
    nombre: String(datos.nombre ?? '').trim().slice(0, 40),
    apellido: String(datos.apellido ?? '').trim().slice(0, 40),
    emprendiendoDesde: String(datos.emprendiendoDesde ?? '').trim().slice(0, 20),
  }
}

/** Crea el perfil. Ahora es una sola escritura, sin lote ni reservas. */
export async function crearPerfil(uid, { nombre = '' } = {}) {
  await setDoc(doc(db, 'users', uid), {
    nombre: String(nombre ?? '').trim().slice(0, 40),
    apellido: '',
    emprendiendoDesde: '',
    creadoEn: serverTimestamp(),
  })
}

export async function obtenerPerfil(uid) {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? { uid, ...snap.data() } : null
}

export async function guardarPerfil(uid, datos) {
  await updateDoc(doc(db, 'users', uid), limpiar(datos))
}

/**
 * Limpia los campos viejos de un perfil creado antes de este cambio.
 *
 * ⚠️ Esto NO es cosmético, es necesario. Las reglas nuevas usan
 * `hasOnly([...])`, que mira el documento ENTERO como queda después de
 * la escritura, no solo los campos que mandás. Un perfil viejo que
 * todavía tenga `usuario` o `bio` guardados haría fallar CUALQUIER
 * cambio posterior —hasta prender los pedidos— con el temible
 * "Missing or insufficient permissions".
 *
 * deleteField() los borra de verdad, así el documento queda con la
 * forma nueva y las reglas lo aceptan.
 *
 * Corre una sola vez por cuenta: la segunda vez ya no hay nada viejo.
 */
export async function limpiarPerfilViejo(uid, perfil) {
  const sobrantes = CAMPOS_VIEJOS.filter((c) => c in (perfil ?? {}))
  if (sobrantes.length === 0) return perfil

  const borrar = Object.fromEntries(sobrantes.map((c) => [c, deleteField()]))
  await updateDoc(doc(db, 'users', uid), borrar)

  const limpio = { ...perfil }
  for (const c of sobrantes) delete limpio[c]
  return limpio
}

// ------------------------------------------------------------
//  Funciones que se prenden y se apagan
//
//  Van en el PERFIL y no en el celular a propósito: si las
//  guardáramos en el aparato, prenderías los pedidos en el
//  teléfono y no los verías en la computadora.
//  Y el día que haya una versión paga, la bandera ya está donde
//  tiene que estar.
// ------------------------------------------------------------

export const FUNCION_PEDIDOS = 'pedidos'
export const FUNCION_CALCULADORA = 'calculadora'

/** ¿Tiene prendida esta función? Apagadas por defecto. */
export function funcionActiva(perfil, clave) {
  return perfil?.funciones?.[clave] === true
}

export async function cambiarFuncion(uid, clave, activa) {
  // Ruta con punto: toca solo esa llave y deja el resto del mapa igual.
  await updateDoc(doc(db, 'users', uid), { [`funciones.${clave}`]: Boolean(activa) })
}

export const CAMPOS_PERFIL = CAMPOS
