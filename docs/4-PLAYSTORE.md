# 4 · Subir la app a Google Play

Elegimos **Capacitor**: envuelve tu web en una app Android nativa de verdad. Es más trabajo que un simple acceso directo, pero es el único camino que después te deja cobrar suscripciones, poner publicidad y usar cámara o notificaciones.

> ⏱ **Cronograma realista**: 1 día de trabajo técnico + **mínimo 14 días** de prueba cerrada obligatoria + unos días de revisión de Google. Empezá la prueba cerrada lo antes posible: es la parte que no se puede acelerar.

---

## ⚠️ Fecha importante

Desde el **31 de agosto de 2026**, toda app nueva en Google Play debe apuntar a **Android 16 (API 36)** o superior. Capacitor 8 ya usa `targetSdkVersion 36`, así que si usás la versión actual estás en regla. Si en algún momento seguís un tutorial viejo que fija API 34 o 35, Google te va a rechazar el envío.

---

## Parte A — Lo que necesitás instalar

| Herramienta | Versión | Dónde |
|---|---|---|
| Node.js | 22 o superior | ya lo tenés |
| Android Studio | Otter (2025.2.1) o más nuevo | https://developer.android.com/studio |
| JDK 21 | viene con Android Studio | — |

Dentro de Android Studio: **SDK Manager → Android 16 (API 36)** instalado.

---

## Parte B — Agregar Capacitor al proyecto

```bash
npm install @capacitor/core @capacitor/cli
npx cap init "Mulita Emprendedores" "uy.mulita.emprendedores" --web-dir=dist
npm install @capacitor/android
npm run build          # ¡siempre antes de cap add / cap sync!
npx cap add android
```

Sobre el **ID de aplicación** (`uy.mulita.emprendedores`): es tu identidad única en Play para siempre. **No se puede cambiar nunca.** Usá el formato dominio-al-revés y pensalo bien ahora.

Cada vez que cambies el código web:

```bash
npm run build && npx cap sync android
```

Para abrir el proyecto Android:

```bash
npx cap open android
```

### Ajustes recomendados en `capacitor.config.json`

```json
{
  "appId": "uy.mulita.emprendedores",
  "appName": "Mulita Emprendedores",
  "webDir": "dist",
  "android": {
    "backgroundColor": "#faf7f2"
  },
  "plugins": {
    "SplashScreen": {
      "launchShowDuration": 1200,
      "backgroundColor": "#2f6f4e",
      "androidScaleType": "CENTER_CROP"
    }
  }
}
```

### Íconos y pantalla de carga

```bash
npm install -D @capacitor/assets
# poné un PNG de 1024x1024 en assets/icon.png y otro en assets/splash.png (2732x2732)
npx capacitor-assets generate --android
```

### El login con Google dentro de la app

`signInWithPopup` no funciona bien dentro de una WebView. Cuando llegues a esto, instalá:

```bash
npm install @capacitor-firebase/authentication
```

y usá su método nativo cuando `Capacitor.isNativePlatform()` sea `true`. El login con correo y contraseña funciona igual en los dos lados, así que podés publicar la primera versión sin resolver esto.

---

## Parte C — Firmar la app

Google necesita que firmes el paquete. La firma prueba que las actualizaciones vienen de vos.

```bash
keytool -genkey -v -keystore mulita-release.keystore \
  -alias mulita -keyalg RSA -keysize 2048 -validity 10000
```

Te va a pedir una contraseña y tus datos.

> 🔴 **Guardá el archivo `.keystore` y la contraseña en un lugar seguro y con copia de respaldo.** Si los perdés, **no podés volver a actualizar tu app nunca más**. Es el error más caro que se puede cometer. Nunca los subas a git (ya están en `.gitignore`).

Creá `android/keystore.properties` (tampoco va a git):

```properties
storeFile=../../mulita-release.keystore
storePassword=TU_CONTRASEÑA
keyAlias=mulita
keyPassword=TU_CONTRASEÑA
```

Y en `android/app/build.gradle`, antes del bloque `android { ... }`:

```gradle
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
```

Y dentro de `android { ... }`:

```gradle
signingConfigs {
    release {
        storeFile file(keystoreProperties['storeFile'])
        storePassword keystoreProperties['storePassword']
        keyAlias keystoreProperties['keyAlias']
        keyPassword keystoreProperties['keyPassword']
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled true
        shrinkResources true
    }
}
```

Generar el paquete que sube a Play (formato **AAB**, no APK):

```bash
cd android && ./gradlew bundleRelease
# queda en android/app/build/outputs/bundle/release/app-release.aab
```

Activá también **Play App Signing** en la consola: Google guarda una copia de la clave de firma final. Es una red de seguridad extra.

---

## Parte D — Cuenta de desarrollador

1. **https://play.google.com/console** → registrarte.
2. Pago único de **US$ 25** (no se renueva).
3. **Verificación de identidad**: Google te va a pedir documento y dirección. Puede demorar días. Hacelo primero.
4. Elegí tipo de cuenta:
   - **Personal**: más simple, pero sujeta a la regla de las pruebas cerradas (abajo).
   - **Organización**: requiere un número D-U-N-S. Más trámite, sin la regla de los 12 testers.

---

## Parte E — La regla de los 12 testers ⏳

Si creaste una cuenta **personal** después del 13 de noviembre de 2023 —tu caso— Google exige, antes de dejarte publicar:

- una **prueba cerrada** con **mínimo 12 testers**
- que hayan estado **inscritos de forma continua durante 14 días**
- si alguien se desinscribe y vuelve, **el contador vuelve a cero**

Recién después podés pedir **acceso a producción**.

**Consejo práctico:** conseguí 15 o 16 personas en vez de 12, para tener colchón. Familia, amigos, gente del rubro. Cada uno necesita una cuenta de Gmail y aceptar la invitación desde el link de la prueba. Aprovechá esos 14 días para escuchar qué les cuesta usar.

---

## Parte F — Preparar la ficha de la tienda

| Recurso | Requisito |
|---|---|
| Nombre | máx. 30 caracteres — *Mulita Emprendedores* |
| Descripción corta | máx. 80 caracteres |
| Descripción larga | máx. 4000 caracteres |
| Ícono | 512×512 PNG |
| Gráfico destacado | 1024×500 |
| Capturas de teléfono | mínimo 2, hasta 8 |
| Política de privacidad | una URL pública (ver `docs/3-SEGURIDAD.md`) |

Además tenés que completar en la consola:

- **Data safety**: qué datos recolectás. Sé honesto — decí correo, nombre y contenido del usuario. Una declaración falsa acá es motivo de suspensión.
- **Clasificación de contenido**: un cuestionario. Tu app es apta para todo público.
- **Público objetivo**: mayores de 13. Si decís que apuntás a niños se activan reglas mucho más estrictas.
- **Anuncios**: declarar si la app contiene publicidad.

### Borrador de descripción corta

> Calculá el costo real de tus recetas y cuánto ganás en cada venta.

### Ideas para la descripción larga

Abrí con el problema: "¿Sabés cuánto te sale realmente cada bolsita de scones?". Después listá qué hace: cargar precios por peso, armar recetas, ver el costo por unidad, saber cuántas ventas salen y cuánto ganás. Cerrá con a quién le sirve: quien vende comida casera, ferias, pedidos.

---

## Parte G — Publicar

1. Play Console → **Crear app**.
2. Subí el `.aab` a **Prueba cerrada**.
3. Sumá tus 12+ testers y esperá los 14 días.
4. Completá ficha, data safety y clasificación mientras esperás.
5. **Solicitar acceso a producción** → contestá el cuestionario sobre cómo probaste.
6. Google revisa. La primera revisión suele tardar más (de días a un par de semanas).

### Motivos frecuentes de rechazo

| Motivo | Cómo evitarlo |
|---|---|
| Falta borrar cuenta | Agregá esa función (ver `docs/6-TU-TURNO.md`) |
| Política de privacidad inaccesible o genérica | Que la URL abra y diga la verdad sobre tu app |
| Data safety no coincide con lo que hace la app | Declará el correo y el contenido del usuario |
| App que "es solo un sitio web" | Que se sienta app: funcione offline, íconos propios, splash |
| Target API viejo | Usá API 36 |

---

## Después de publicar

Cada nueva versión necesita subir el `versionCode` en `android/app/build.gradle`:

```gradle
versionCode 2          // entero, siempre creciente
versionName "1.0.1"    // el que ve el usuario
```

Y siempre: `npm run build && npx cap sync android && ./gradlew bundleRelease`.

---

## Fuentes

- [Target API level requirements — Play Console Help](https://support.google.com/googleplay/android-developer/answer/11926878)
- [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Updating to Capacitor 8](https://capacitorjs.com/docs/updating/8-0)
- [Setting Android Target SDK — Capacitor](https://capacitorjs.com/docs/android/setting-target-sdk)
