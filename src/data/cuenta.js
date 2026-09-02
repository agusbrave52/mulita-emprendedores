// ============================================================
//  BORRADO DE CUENTA
//  Google Play exige que una app que permite crear cuentas
//  permita borrarlas. Este archivo hace el trabajo sucio.
//
//  ORDEN OBLIGATORIO (no lo cambies):
//    1. Borrar los datos de Firestore  ← necesita estar logueado
//    2. Borrar las imágenes de Storage ← necesita estar logueado
//    3. Borrar el usuario de Auth      ← esto te desloguea
//
//  Si borrás el usuario primero, las reglas de seguridad te
//  rechazan todo lo demás y los datos quedan huérfanos para siempre.
// ============================================================

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'
import {
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  EmailAuthProvider,
  GoogleAuthProvider,
} from 'firebase/auth'
import { ref as storageRef, deleteObject } from 'firebase/storage'
import { auth, db, storage } from '../lib/firebase.js'

// Firestore acepta como máximo 500 operaciones por lote.
// Usamos 400 para tener margen.
const TAMANO_LOTE = 400

/**
 * Borra todos los documentos que devuelva una consulta, de a lotes.
 * Devuelve cuántos borró.
 */
async function borrarEnLotes(consulta) {
  const snap = await getDocs(consulta)
  if (snap.empty) return 0

  let borrados = 0
  for (let i = 0; i < snap.docs.length; i += TAMANO_LOTE) {
    const lote = writeBatch(db)
    for (const d of snap.docs.slice(i, i + TAMANO_LOTE)) {
      lote.delete(d.ref)
    }
    await lote.commit()
    borrados += Math.min(TAMANO_LOTE, snap.docs.length - i)
  }
  return borrados
}

/**
 * Borra TODOS los datos del usuario, sin tocar la cuenta de Auth.
 *
 * @param {string}   uid
 * @param {Function} onPaso  se llama con un texto para mostrar en pantalla
 */
export async function borrarDatosDelUsuario(uid, onPaso = () => {}) {
  // --- 1. Recetas (colección global, filtrada por dueño) ---
  onPaso('Borrando recetas…')
  const misRecetas = await getDocs(
    query(collection(db, 'recetas'), where('ownerId', '==', uid))
  )

  // Las imágenes se borran una por una: Storage no tiene borrado masivo.
  // Si todavía no activaste Storage, esto falla en silencio y no pasa nada.
  for (const d of misRecetas.docs) {
    if (!d.data().imagenUrl) continue
    try {
      await deleteObject(storageRef(storage, `recetas/${uid}/${d.id}`))
    } catch {
      /* la imagen puede no existir o Storage puede no estar activado */
    }
  }

  await borrarEnLotes(query(collection(db, 'recetas'), where('ownerId', '==', uid)))

  // --- 2. Subcolecciones del usuario ---
  //
  // ⚠️ Firestore NO borra en cascada. Borrar el documento padre deja
  // sus subcolecciones vivas para siempre, invisibles en la consola
  // pero presentes en la base. Por eso hay que ir una por una.
  //
  // Y ojo con el HISTORIAL DE PRECIOS: cuelga de cada ingrediente,
  // así que borrar la colección de ingredientes no alcanza. Hay que
  // vaciar el historial de cada uno ANTES. Es la parte más fácil de
  // olvidar y justo la que guarda cuánto pagó por cada cosa.
  onPaso('Borrando ingredientes…')
  const misIngredientes = await getDocs(collection(db, 'users', uid, 'ingredientes'))
  for (const ing of misIngredientes.docs) {
    await borrarEnLotes(collection(db, 'users', uid, 'ingredientes', ing.id, 'historial'))
  }
  await borrarEnLotes(collection(db, 'users', uid, 'ingredientes'))

  onPaso('Borrando equivalencias…')
  await borrarEnLotes(collection(db, 'users', uid, 'equivalencias'))

  onPaso('Borrando pedidos…')
  await borrarEnLotes(collection(db, 'users', uid, 'pedidos'))

  // Explorar y Guardadas ya no existen en la app, pero las cuentas
  // viejas pueden tener favoritos anotados: se borran igual.
  onPaso('Borrando guardadas…')
  await borrarEnLotes(collection(db, 'users', uid, 'favoritos'))

  // --- 3. El perfil, al final ---
  onPaso('Borrando el perfil…')
  await deleteDoc(doc(db, 'users', uid))
}

/**
 * Firebase exige un login reciente para operaciones peligrosas.
 * Si el usuario entró hace rato, hay que pedirle la clave de nuevo.
 *
 * @param {string} password  solo para cuentas de correo/contraseña
 */
export async function reautenticar(password) {
  const user = auth.currentUser
  if (!user) throw new Error('No hay una sesión activa.')

  const entroConGoogle = user.providerData.some((p) => p.providerId === 'google.com')

  if (entroConGoogle) {
    await reauthenticateWithPopup(user, new GoogleAuthProvider())
    return
  }

  if (!password) throw new Error('Necesitamos tu contraseña para confirmar.')
  const credencial = EmailAuthProvider.credential(user.email, password)
  await reauthenticateWithCredential(user, credencial)
}

/** ¿Esta cuenta entró con Google? Sirve para decidir si pedir contraseña. */
export function entroConGoogle() {
  return Boolean(
    auth.currentUser?.providerData.some((p) => p.providerId === 'google.com')
  )
}

/**
 * Borra los datos y después la cuenta.
 *
 * @param {string}   uid
 * @param {string}   password  vacío si entró con Google
 * @param {Function} onPaso    para mostrar el progreso
 */
export async function borrarCuenta(uid, password, onPaso = () => {}) {
  onPaso('Confirmando tu identidad…')
  await reautenticar(password)

  await borrarDatosDelUsuario(uid, onPaso)

  onPaso('Cerrando la cuenta…')
  await deleteUser(auth.currentUser)
  // A partir de acá el usuario queda deslogueado automáticamente
  // y onAuthStateChanged manda la app al login.
}
