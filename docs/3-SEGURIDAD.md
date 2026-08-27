# 3 · Seguridad

La regla de oro: **todo lo que corre en el navegador es público**. Cualquiera puede abrir las herramientas de desarrollador, ver tu código, cambiarlo y llamar a Firebase directamente. Por eso la seguridad real vive en un solo lugar: **las reglas de Firestore y Storage**, que corren en los servidores de Google.

---

## Qué protege qué

| Capa | Dónde | Se puede saltear | Para qué sirve |
|---|---|---|---|
| Validación en formularios | `src/paginas/*.jsx` | Sí, fácil | Que el usuario entienda qué está mal |
| Validación en `data/*.js` | Navegador | Sí | Mensajes claros, menos escrituras basura |
| **Reglas de Firestore/Storage** | **Servidor de Google** | **No** | **La seguridad de verdad** |
| App Check | Servidor + navegador | Difícil | Que solo TU app pueda usar tus claves |

---

## Qué dicen las reglas de este proyecto

Están en `firestore.rules` y `storage.rules`, comentadas línea por línea. En resumen:

**Ingredientes** (`users/{uid}/ingredientes`)
- Solo el dueño lee, escribe y borra. Nadie más los ve nunca.
- Se valida en el servidor: nombre no vacío y ≤ 80 caracteres, cantidad > 0, precio ≥ 0, unidad dentro de la lista permitida.
- `keys().hasOnly([...])` impide que alguien inyecte campos extra en tus documentos.

**Recetas** (`recetas/{id}`)
- **Leer**: si `publica == true`, o si sos el dueño.
- **Crear**: solo con tu propio `uid` como `ownerId`. Esto es clave: sin esta línea, cualquiera podría crear recetas a nombre tuyo.
- **Editar**: solo el dueño, y no puede cambiar quién es el dueño.
- **Borrar**: solo el dueño.
- Límites: 60 pasos, 80 ingredientes, título ≤ 120 caracteres. Impide que alguien te llene la base con documentos gigantes.

**Imágenes** (`recetas/{uid}/{archivo}`)
- Ver: cualquiera logueado (para Explorar).
- Subir: solo el dueño, máximo 3 MB, y solo JPG/PNG/WEBP.

**Todo lo demás**: prohibido. La última regla `allow read, write: if false` es la red de contención — si mañana agregás una colección y te olvidás de escribirle reglas, queda cerrada en lugar de abierta.

---

## Probá que tus reglas funcionan

No alcanza con leerlas. Con los emuladores podés atacarlas vos mismo:

```bash
firebase emulators:start
```

En el panel (http://localhost:4000) → Firestore → pestaña **Requests**, vas viendo cada lectura y escritura con un ✅ o ❌ y **qué línea de la regla decidió**. Es la mejor forma de entenderlas.

Prueba manual rápida: creá dos usuarios en el emulador, hacé que el usuario A intente leer `users/{uid-de-B}/ingredientes`. Tiene que fallar.

---

## Checklist antes de publicar

- [ ] `firebase deploy --only firestore:rules,storage` ejecutado, y las reglas se ven en la consola
- [ ] `.env.local` **no** está en git (`git status` no lo debe mostrar)
- [ ] Nunca subiste a git un archivo `*-service-account.json` ni `google-services.json`
- [ ] App Check activado y en modo **Enforce**
- [ ] En Authentication → Settings → **Authorized domains** solo están tus dominios reales
- [ ] Contraseñas mínimas de 8 caracteres (ya está en `Login.jsx`)
- [ ] Presupuesto con alerta configurado si pasaste al plan Blaze
- [ ] Probaste con dos cuentas distintas que una no ve los datos de la otra

---

## Datos personales y privacidad

Google Play te va a exigir una **política de privacidad** publicada en una URL. En tu caso tenés que declarar honestamente:

- **Qué recolectás**: correo electrónico y nombre (Firebase Authentication); las recetas, ingredientes y precios que carga el usuario; imágenes que sube.
- **Para qué**: para que pueda ver sus datos en cualquier dispositivo.
- **Con quién lo compartís**: con Google (Firebase) como proveedor de infraestructura. Con nadie más.
- **Qué es público**: solo las recetas que el usuario marca como públicas. Nunca sus precios de costo.
- **Cómo se borra**: tenés que ofrecer un modo de eliminar la cuenta. **Google Play lo exige** si tu app permite crear cuentas — y hoy la app todavía no lo tiene. Está anotado en `docs/6-TU-TURNO.md` como tarea obligatoria antes de publicar.

Podés escribirla vos y publicarla como una página estática (GitHub Pages, Firebase Hosting o Google Sites). No hace falta un abogado para una app así, pero sí que sea verdad.

---

## Errores comunes que hay que evitar

| No hagas esto | Por qué |
|---|---|
| Dejar Firestore en "modo de prueba" | Ese modo abre todo por 30 días y después rompe la app |
| Confiar en que la pantalla oculta un botón | El que sabe llama a la API directo |
| Guardar el precio de costo en una receta pública | Tus márgenes son tuyos. Por eso `Explorar` no muestra costos |
| Usar la misma cuenta de Firebase para probar y para producción | Un borrado accidental se lleva los datos reales. Creá `mulita-dev` aparte cuando crezca |
| Subir la app sin App Check | Alguien puede consumirte la cuota gratis en un día |
