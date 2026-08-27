# 2 · Conectar Firebase (la base de datos)

Tiempo: unos 20 minutos. No necesitás tarjeta de crédito para el plan gratuito.

---

## Paso 1 — Crear el proyecto

1. Entrá a **https://console.firebase.google.com** con tu cuenta de Google.
2. **Crear un proyecto** → nombre: `mulita-emprendedores`.
3. Google Analytics: podés decir que no por ahora (lo agregás después si querés).

---

## Paso 2 — Registrar la app web

1. En la pantalla del proyecto, tocá el ícono **`</>`** (Web).
2. Apodo: `Mulita Web`. **No** marques Firebase Hosting todavía.
3. Te va a mostrar un bloque como este:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "mulita-emprendedores.firebaseapp.com",
  projectId: "mulita-emprendedores",
  storageBucket: "mulita-emprendedores.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123"
};
```

4. Copiá esos valores a tu archivo **`.env.local`** (creálo copiando `.env.example`):

```
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=mulita-emprendedores.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=mulita-emprendedores
VITE_FIREBASE_STORAGE_BUCKET=mulita-emprendedores.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abc123
VITE_USE_EMULATORS=false
```

> **¿Estas claves son secretas?** No. Firebase las expone en el navegador a propósito: sirven para saber a qué proyecto te conectás, no para dar permisos. Lo que protege tus datos son las **reglas** (paso 5). Igual `.env.local` está en `.gitignore` porque es buena costumbre no versionar configuración.

---

## Paso 3 — Activar Authentication

1. Menú lateral → **Compilación → Authentication → Comenzar**.
2. Pestaña **Sign-in method**:
   - Habilitá **Correo electrónico/contraseña**.
   - Habilitá **Google** (elegí tu mail como "correo de asistencia").
3. Pestaña **Settings → Authorized domains**: agregá el dominio donde vas a publicar. `localhost` ya viene.

---

## Paso 4 — Crear Firestore y Storage

**Firestore:**

1. **Compilación → Firestore Database → Crear base de datos**.
2. Modo: **producción** (las reglas las subimos nosotros en el paso 5).
3. Ubicación: `southamerica-east1` (São Paulo) — es la más cercana a Uruguay, así la app responde más rápido.
   > La ubicación **no se puede cambiar después**. Elegila con cuidado.

**Storage:**

1. **Compilación → Storage → Comenzar**.
2. Misma ubicación que Firestore.

---

## Paso 5 — Subir las reglas de seguridad ⚠️ IMPORTANTE

Este es **el paso que no podés saltear**. Sin esto, cualquiera puede leer y borrar los datos de todos.

Instalá las herramientas de Firebase (una sola vez, en cualquier carpeta):

```bash
npm install -g firebase-tools
firebase login
```

Después, parado en la carpeta del proyecto:

```bash
firebase use --add        # elegí tu proyecto y ponele el alias "default"
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Deberías ver `✔ Deploy complete!`. Andá a la consola de Firebase → Firestore → pestaña **Reglas** y verificá que aparezcan las reglas de `firestore.rules`.

---

## Paso 6 — Probar

```bash
npm run dev
```

Abrí http://localhost:5173, creá una cuenta y cargá un ingrediente. Si aparece en la lista, está todo conectado.

### Si algo falla

| Mensaje | Qué pasa |
|---|---|
| `Falta configurar Firebase` | El `.env.local` no existe o está vacío. **Reiniciá `npm run dev`** después de crearlo: Vite lee las variables solo al arrancar. |
| `Missing or insufficient permissions` | No subiste las reglas (paso 5), o estás intentando algo que las reglas prohíben. |
| `auth/operation-not-allowed` | No habilitaste ese método de login en Authentication. |
| `The query requires an index` | Firestore te da un link en la consola del navegador: hacé clic y creá el índice. También podés correr `firebase deploy --only firestore:indexes`. |

---

## Paso 7 — App Check (antes de publicar)

App Check impide que alguien use tus claves desde fuera de tu app (bots, scripts que te vacían la cuota gratuita).

1. Consola de Firebase → **Compilación → App Check**.
2. Registrá tu app web con **reCAPTCHA v3**. Te da una **clave de sitio**.
3. Ponela en `.env.local`:
   ```
   VITE_RECAPTCHA_SITE_KEY=6Lc...
   ```
4. Dejalo en modo "no forzado" unos días mirando las métricas. Cuando veas que casi todo el tráfico es verificado, activá **Enforce** para Firestore, Storage y Authentication.

El código ya está listo en `src/lib/firebase.js`: si la variable existe, App Check se activa solo.

---

## Emuladores (opcional pero muy recomendable)

Los emuladores son un Firebase falso que corre en tu PC. Te dejan probar sin ensuciar los datos reales, sin gastar cuota y **sin internet**.

```bash
firebase emulators:start
```

Y en `.env.local`: `VITE_USE_EMULATORS=true`.

Bonus grande: te permiten **probar tus reglas de seguridad** antes de subirlas. Panel en http://localhost:4000.

---

## ¿Cuánto cuesta?

El plan gratuito **Spark** da por día: 50.000 lecturas, 20.000 escrituras, 1 GiB de base y 5 GB de Storage. Para arrancar y para las primeras cientos de personas, sobra.

Si en algún momento pasás a plan de pago (**Blaze**), lo primero que tenés que hacer es configurar un **presupuesto con alerta** en Google Cloud, para que no te sorprenda una factura.
