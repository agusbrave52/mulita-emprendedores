// ============================================================
//  Estado de sesión compartido por toda la app.
//  onAuthStateChanged avisa cada vez que el usuario entra o sale.
// ============================================================

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUsuario(u)
      setCargando(false)
      if (u) await asegurarPerfil(u)
    })
  }, [])

  const valor = useMemo(
    () => ({
      usuario,
      cargando,
      uid: usuario?.uid ?? null,

      async registrar(email, password, nombre) {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        if (nombre) await updateProfile(cred.user, { displayName: nombre })
        await asegurarPerfil(cred.user, nombre)
        // Mandamos el mail de verificación pero no bloqueamos el uso.
        sendEmailVerification(cred.user).catch(() => {})
        return cred.user
      },

      async entrar(email, password) {
        const cred = await signInWithEmailAndPassword(auth, email, password)
        return cred.user
      },

      async entrarConGoogle() {
        const cred = await signInWithPopup(auth, new GoogleAuthProvider())
        await asegurarPerfil(cred.user)
        return cred.user
      },

      async recuperarPassword(email) {
        await sendPasswordResetEmail(auth, email)
      },

      async salir() {
        await signOut(auth)
      },
    }),
    [usuario, cargando]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// Crea users/{uid} la primera vez. Es lo que permite mostrar
// "receta de: Fulano" en la sección de otros usuarios.
async function asegurarPerfil(user, nombreForzado) {
  try {
    const ref = doc(db, 'users', user.uid)
    const snap = await getDoc(ref)
    if (snap.exists()) return
    await setDoc(ref, {
      nombre: nombreForzado || user.displayName || (user.email ?? 'Cocinero').split('@')[0],
      creadoEn: serverTimestamp(),
    })
  } catch (e) {
    console.warn('[Mulita] No se pudo crear el perfil:', e.message)
  }
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}

// Traduce los códigos de error de Firebase a algo legible.
export function mensajeError(error) {
  const code = error?.code ?? ''
  const mapa = {
    'auth/invalid-email': 'El correo no es válido.',
    'auth/user-not-found': 'No existe una cuenta con ese correo.',
    'auth/wrong-password': 'La contraseña no es correcta.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Esperá un momento.',
    'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar.',
    'auth/network-request-failed': 'Sin conexión. Revisá tu internet.',
    'permission-denied': 'No tenés permiso para hacer eso.',
  }
  return mapa[code] ?? error?.message ?? 'Ocurrió un error inesperado.'
}
