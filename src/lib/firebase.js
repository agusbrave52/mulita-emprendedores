// ============================================================
//  Conexión única con Firebase.
//  Todo el resto de la app importa desde acá (nunca hace initializeApp).
// ============================================================

import { initializeApp } from 'firebase/app'
import {
  initializeAppCheck,
  getToken as getTokenAppCheck,
  ReCaptchaV3Provider,
  ReCaptchaEnterpriseProvider,
} from 'firebase/app-check'
import {
  getAuth,
  connectAuthEmulator,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth'
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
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

// Storage necesita el plan Blaze y no siempre está activado. Esta bandera
// hace que la app esconda lo que no va a funcionar, en vez de ofrecerlo y
// fallar al guardar. Cuando lo actives, poné VITE_STORAGE_ACTIVO=true.
export const storageActivo = import.meta.env.VITE_STORAGE_ACTIVO === 'true'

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

// La sesión queda abierta hasta que la persona cierre sesión a mano.
// Es lo que hace el navegador por defecto, pero lo dejamos explícito
// para que nadie lo cambie sin querer: que te pida la contraseña cada
// vez que abrís la app es la forma más rápida de que dejen de usarla.
setPersistence(auth, browserLocalPersistence).catch((e) =>
  console.warn('[Mulita] No se pudo fijar la persistencia de la sesión:', e.message)
)
// ---------- Firestore con memoria en el celular ----------
// En una feria o un mercado no hay señal, y ahí es justo cuando
// necesitás mirar un precio. Con la caché persistente, la app
// guarda los datos en el teléfono: seguís viendo tus recetas e
// ingredientes sin conexión, y lo que cargues se manda solo
// cuando vuelve internet.
//
// persistentMultipleTabManager: si tenés la app abierta en dos
// pestañas, no se pelean por la base.
//
// Si el navegador no lo permite (modo incógnito, poco espacio),
// Firestore sigue funcionando solo con memoria: se pierde la
// caché al cerrar, pero nada se rompe.
export const db = (() => {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  } catch (e) {
    console.warn('[Mulita] Sin caché offline, sigo en memoria:', e.message)
    return initializeFirestore(app, {})
  }
})()

export const storage = getStorage(app)

// ---------- App Check ----------
// Impide que alguien use tus claves desde fuera de tu app (bots, scripts).
// Si no configuraste la clave todavía, simplemente no se activa.
//
// Firebase acepta dos tipos de clave de reCAPTCHA y NO son intercambiables:
// cada una necesita su propio proveedor en el código. La consola de Firebase
// hoy ofrece "Enterprise" por defecto, así que ese es el valor por defecto acá.
// Si creaste una clave v3 clásica, poné VITE_RECAPTCHA_TIPO=v3 en el .env.local.
const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY
const recaptchaTipo = (import.meta.env.VITE_RECAPTCHA_TIPO ?? 'enterprise').toLowerCase()

export let appCheck = null

if (recaptchaKey && firebaseConfigurado) {
  try {
    const proveedor =
      recaptchaTipo === 'v3'
        ? new ReCaptchaV3Provider(recaptchaKey)
        : new ReCaptchaEnterpriseProvider(recaptchaKey)

    appCheck = initializeAppCheck(app, {
      provider: proveedor,
      isTokenAutoRefreshEnabled: true,
    })
  } catch (e) {
    // Si la clave no corresponde al tipo elegido, App Check no arranca pero
    // la app sigue funcionando. El aviso queda en la consola del navegador.
    console.warn(
      `[Mulita] No se pudo iniciar App Check (tipo "${recaptchaTipo}"):`,
      e.message
    )
  }
} else if (import.meta.env.DEV && firebaseConfigurado) {
  console.info(
    '%c[App Check] APAGADO — falta VITE_RECAPTCHA_SITE_KEY en el .env.local.',
    'color:#8a6d00'
  )
}

// ---------- ¿App Check está funcionando de verdad? ----------
// Que arranque sin error NO alcanza: la clave puede estar bien escrita y
// aun así el dominio no estar autorizado. La única prueba real es pedir
// un token y ver si Google lo entrega.
//
// Esto corre SOLO en desarrollo (npm run dev). En la app publicada no
// se ejecuta ni aparece en el código final.
if (import.meta.env.DEV && appCheck) {
  getTokenAppCheck(appCheck, false)
    .then(() =>
      console.info(
        '%c[App Check] ✅ FUNCIONANDO — Google entregó un token válido.',
        'color:#007a5c;font-weight:bold'
      )
    )
    .catch((e) => {
      console.error(
        '%c[App Check] ❌ NO funciona. La app anda igual, pero App Check no te protege.',
        'color:#ad4000;font-weight:bold'
      )
      console.error('[App Check] Motivo:', e.message)
      const m = e.message ?? ''
      if (m.includes('appCheck/recaptcha-error') || m.includes('403')) {
        console.warn(
          '[App Check] Causa más probable: "localhost" NO está en los dominios de tu clave\n' +
            'de reCAPTCHA, o pegaste una clave de otro tipo (v3 vs Enterprise).\n' +
            'Revisá VITE_RECAPTCHA_TIPO en el .env.local: ahora dice "' + recaptchaTipo + '".'
        )
      }
    })
}

// ---------- Emuladores locales (desarrollo) ----------
// Te dejan probar sin tocar los datos reales y sin gastar cuota.
if (import.meta.env.VITE_USE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
  console.info('[Mulita] Usando emuladores locales de Firebase.')
}
