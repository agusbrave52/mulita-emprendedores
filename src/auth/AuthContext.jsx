// ============================================================
//  Estado de sesión y perfil, compartido por toda la app.
// ============================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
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
import { auth } from '../lib/firebase.js'
import { crearPerfil, limpiarPerfilViejo, obtenerPerfil } from '../data/perfil.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)

  // createUserWithEmailAndPassword dispara onAuthStateChanged al toque,
  // antes de que hayamos podido crear el perfil con el nombre que la
  // persona escribió. Sin esta bandera, el oyente creaba un perfil vacío
  // primero y el nombre se perdía.
  const registrando = useRef(false)

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setUsuario(u)
      setCargando(false)
      if (!u) return setPerfil(null)
      if (registrando.current) return // del perfil se encarga registrar()
      setPerfil(await asegurarPerfil(u))
    })
  }, [])

  const refrescarPerfil = useCallback(async () => {
    if (!auth.currentUser) return null
    const p = await obtenerPerfil(auth.currentUser.uid)
    setPerfil(p)
    return p
  }, [])

  const valor = useMemo(
    () => ({
      usuario,
      perfil,
      cargando,
      uid: usuario?.uid ?? null,
      refrescarPerfil,
      setPerfil,

      async registrar({ email, password, nombre }) {
        registrando.current = true
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, password)
          if (nombre) await updateProfile(cred.user, { displayName: nombre })
          await crearPerfil(cred.user.uid, { nombre })
          setPerfil(await obtenerPerfil(cred.user.uid))
          sendEmailVerification(cred.user).catch(() => {})
          return cred.user
        } finally {
          registrando.current = false
        }
      },

      async entrar(email, password) {
        const cred = await signInWithEmailAndPassword(auth, email, password)
        return cred.user
      },

      async entrarConGoogle() {
        const cred = await signInWithPopup(auth, new GoogleAuthProvider())
        setPerfil(await asegurarPerfil(cred.user))
        return cred.user
      },

      async recuperarPassword(email) {
        await sendPasswordResetEmail(auth, email)
      },

      async salir() {
        await signOut(auth)
        setPerfil(null)
      },

      // ---------- Verificación de correo ----------
      correoVerificado: usuario ? usuario.emailVerified === true : false,

      async reenviarVerificacion() {
        if (!auth.currentUser) throw new Error('No hay una sesión activa.')
        await sendEmailVerification(auth.currentUser)
      },

      async revisarVerificacion() {
        if (!auth.currentUser) return false
        await auth.currentUser.reload()
        const verificado = auth.currentUser.emailVerified === true

        // ⚠️ ACÁ HABÍA UN BUG FEO, y vale la pena entenderlo.
        //
        // reload() actualiza el objeto `currentUser` —o sea, la app se
        // entera de que verificaste y te deja pasar—, pero NO vuelve a
        // pedir el token de identidad.
        //
        // Y las reglas de Firestore no miran el objeto: miran el TOKEN
        // (`request.auth.token.email_verified`). Ese token se emitió
        // ANTES de verificar, así que sigue diciendo `false`.
        //
        // Resultado: entrabas a la app, todo parecía normal, podías
        // navegar... y NADA se guardaba, con un "Missing or insufficient
        // permissions" incomprensible. Se arreglaba solo cuando el token
        // se renovaba (hasta una hora después) o al volver a entrar.
        //
        // getIdToken(true) fuerza un token nuevo con el dato al día.
        if (verificado) {
          try {
            await auth.currentUser.getIdToken(true)
          } catch (e) {
            console.warn('[Mulita] No pude renovar el token tras verificar:', e.message)
          }
        }

        // reload() no cambia la referencia del objeto, así que React no
        // se entera solo. Este contador fuerza el redibujo.
        setVersion((v) => v + 1)
        return verificado
      },
    }),
    [usuario, perfil, cargando, version, refrescarPerfil]
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

/**
 * Devuelve el perfil, creándolo si no existe.
 * Hace falta para las cuentas de Google, que no pasan por el registro,
 * y para las cuentas viejas creadas antes de que el perfil se simplificara.
 */
// Una sola creación de perfil a la vez: el oyente de sesión y el login
// con Google pueden pedirla al mismo tiempo y crearían dos.
let enCurso = null

async function asegurarPerfil(user) {
  if (enCurso) return enCurso
  enCurso = crearOLeerPerfil(user)
  try {
    return await enCurso
  } finally {
    enCurso = null
  }
}

async function crearOLeerPerfil(user) {
  try {
    const existente = await obtenerPerfil(user.uid)
    // Las cuentas creadas antes tienen campos que ya no existen
    // (usuario, lugar, bio). Hay que sacarlos o las reglas nuevas
    // rechazan cualquier cambio posterior al perfil.
    if (existente) return await limpiarPerfilViejo(user.uid, existente)

    await crearPerfil(user.uid, { nombre: user.displayName || '' })
    return await obtenerPerfil(user.uid)
  } catch (e) {
    console.warn('[Mulita] No se pudo preparar el perfil:', e.message)
    return null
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
    'auth/weak-password': 'La contraseña es demasiado débil.',
    'auth/too-many-requests': 'Demasiados intentos. Esperá un momento.',
    'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar.',
    'auth/network-request-failed': 'Sin conexión. Revisá tu internet.',
    'auth/requires-recent-login': 'Por seguridad, volvé a entrar antes de hacer esto.',
    'permission-denied': 'No tenés permiso para hacer eso.',
  }
  return mapa[code] ?? error?.message ?? 'Ocurrió un error inesperado.'
}
