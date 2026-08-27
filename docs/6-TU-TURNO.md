# 6 · Tu turno

Elegiste trabajo mixto: yo armé el esqueleto, la seguridad y los cálculos. Esta lista es lo que conviene que escribas vos — está ordenada de más fácil a más difícil, y cada una te enseña algo distinto. Pedime ayuda con cualquiera cuando la encares.

---

## 🔴 Obligatorio antes de publicar en Play

### 1. Borrar la cuenta

Google Play **exige** que una app que permite crear cuentas permita borrarlas, desde adentro de la app y desde una URL pública.

**Qué hay que hacer:** una pantalla "Mi cuenta" con un botón de borrado que pida confirmación escribiendo el correo, borre las recetas del usuario, sus ingredientes y equivalencias, y después llame a `deleteUser(auth.currentUser)`.

**Dónde tocar:** `src/paginas/MiCuenta.jsx` (nuevo), ruta en `App.jsx`, link en `Layout.jsx`.

**Lo que vas a aprender:** que borrar en cascada en Firestore no es automático — hay que recorrer las subcolecciones. Y que si el usuario hace mucho que no se loguea, Firebase pide volver a autenticarse (`reauthenticateWithCredential`) antes de dejarte borrar.

### 2. Política de privacidad publicada

Escribila y publicala (Firebase Hosting, GitHub Pages o Google Sites). Ver `docs/3-SEGURIDAD.md` para qué tiene que decir.

---

## 🟡 Mejoras que se notan enseguida

### 3. Duplicar una receta

Un botón "Duplicar" en `VerReceta.jsx`. Sirve para probar variantes: "scones de queso" vs "scones de queso con menos manteca".

Es fácil (copiar el objeto, limpiar el `id`, llamar a `crearReceta`) y te obliga a entender bien cómo viaja la receta por la app.

### 4. Escalar la receta

Un campo "quiero hacer X veces esta receta" que multiplique todas las cantidades y recalcule. Muy útil cuando te hacen un pedido grande.

Empezá haciéndolo solo visual (un `useState` con el multiplicador aplicado a `calcularReceta`), sin guardar nada.

### 5. Sumar costos que no son ingredientes

Hoy la app calcula solo materia prima. En la vida real hay **gas, luz, packaging y tu tiempo**. Sin eso, el "porcentaje de ganancia" es optimista.

Propuesta: un bloque "Otros costos" en la receta con una lista de `{ concepto, monto }`, que se sume al `costoTotal`. Es el cambio que más mejora la utilidad real de la app.

**Ojo:** si tocás `costos.js`, agregá tests en `costos.test.js` **antes** de cambiar la fórmula. Así te das cuenta si rompiste algo.

### 6. Copiar una receta pública a las tuyas

En `Explorar`, un botón "Guardar en mis recetas" que copie la receta e intente enlazar cada ingrediente con uno tuyo por nombre. Es la función que hace que la sección Explorar valga la pena.

### 7. Historial de precios

Cada vez que cambia el precio de un ingrediente, guardar `{ precio, fecha }` en `users/{uid}/ingredientes/{id}/historial`. Después mostrás "la harina subió 12% en 3 meses". Es una de las funciones que la gente pagaría.

---

## 🟢 Para cuando quieras aprender más

### 8. Reducir el tamaño de la app

Hoy el paquete pesa unos 845 KB (250 KB comprimido), casi todo Firebase. Se puede bajar bastante con `React.lazy()` para cargar cada pantalla cuando se usa.

Medí antes y después con `npm run build` para ver el efecto real.

### 9. Modo offline de verdad

Firestore tiene caché offline (`persistentLocalCache`). Con eso podés ver tus recetas sin señal en una feria y que se sincronicen al volver la conexión.

### 10. Tests de las reglas de seguridad

Con `@firebase/rules-unit-testing` podés escribir tests que verifiquen automáticamente que el usuario A no puede leer los datos de B. Es lo que hacen los equipos profesionales, y evita que una edición descuidada abra un agujero.

### 11. Precio estimado con IA

Lo que querías a futuro. La forma correcta: **nunca** llames a la API de IA desde el navegador — expondrías tu clave. Va en una Cloud Function que recibe el nombre del ingrediente y devuelve un estimativo, siempre marcado en pantalla como "estimado, verificalo".

---

## Cómo trabajar sin romper nada

```bash
git init
git add .
git commit -m "Base funcionando"
```

Después, una rama por cada cosa nueva:

```bash
git checkout -b borrar-cuenta
# ... trabajás ...
npm test          # que los cálculos sigan bien
npm run build     # que compile
git commit -am "Agrega borrado de cuenta"
```

Si algo sale mal, `git checkout main` y volvés a lo que funcionaba. Es la red de seguridad más barata que existe.
