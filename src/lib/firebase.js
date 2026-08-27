// ============================================================
//  Conexión única con Firebase.
//  Todo el resto de la app importa desde acá (nunca hace initializeApp).
// ============================================================

import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Aviso temprano y claro si falta configurar el .env.local
export const firebaseConfigurado = Boolean(config.apiKey && config.projectId)

if (!firebaseConfigurado) {
  console.warn(
    '[Mulita] Falta configurar Firebase. Copiá .env.example como .env.local y completá los valores.'
  )
}

// Si todavía no configuraste el .env.local, arrancamos con valores de relleno
// para que la app abra igual y te muestre el aviso, en vez de una pantalla en blanco.
const configEfectiva = firebaseConfigurado
  ? config
  : {
      apiKey: 'sin-configurar',
      authDomain: 'localhost',
      projectId: 'mulita-sin-configurar',
      appId: '1:0:web:0',
    }

export const app = initializeApp(configEfectiva)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)

// ---------- App Check ----------
// Impide que alguien use tus claves desde fuera de tu app (bots, scripts).
// Si no configuraste la clave todavía, simplemente no se activa.
const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
if (recaptchaKey && firebaseConfigurado) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaKey),
      isTokenAutoRefreshEnabled: true,
    })
  } catch (e) {
    console.warn('[Mulita] No se pudo iniciar App Check:', e.message)
  }
}

// ---------- Emuladores locales (desarrollo) ----------
// Te dejan probar sin tocar los datos reales y sin gastar cuota.
if (import.meta.env.VITE_USE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
  console.info('[Mulita] Usando emuladores locales de Firebase.')
}
