# 1 · Cómo funciona la app

Leé esto una vez y después vas a poder tocar cualquier parte sin miedo.

---

## La idea central: separar en capas

El proyecto está dividido en cuatro capas. Cada una solo conoce a la de abajo.

```
paginas/       ← lo que ve el usuario
   ↓
componentes/   ← piezas reutilizables (Layout, ResumenCostos, panel lateral)
   ↓
data/          ← guardar y leer de Firestore
   ↓
lib/           ← cálculos y utilidades (no saben que existe Firebase ni React)
```

**Por qué importa:** si mañana querés cambiar Firebase por otra cosa, solo tocás `data/` y `lib/firebase.js`. Los cálculos y las pantallas ni se enteran.

---

## `src/lib/costos.js` — el corazón

Son **funciones puras**: le pasás datos, te devuelve datos. No tocan la pantalla ni la base.

```js
precioPorUnidadBase({ cantidad: 1000, unidad: 'g', precio: 49 })  // → 0.049
```

La función grande es `calcularReceta(receta, catalogo)`. Devuelve un objeto con **todo**: costo total, costo por unidad, ventas posibles, sobrantes, ganancia por venta, ganancia total, porcentaje sobre el costo y margen sobre la venta.

Que sean puras es lo que permite el archivo `costos.test.js`: 18 tests que verifican los números. Corrélos con `npm test`. **Si tocás la fórmula, corré los tests antes de confiar en el resultado.**

### Las dos formas de ver la ganancia

| | Fórmula | Ejemplo |
|---|---|---|
| **% sobre el costo** (markup) | ganancia ÷ costo | Te sale $18,63 y cobrás $60 → **222%** |
| **Margen sobre la venta** | ganancia ÷ precio | → **69%** |

Las dos son correctas, dicen cosas distintas. El margen nunca puede pasar el 100%; el markup sí. La app muestra las dos porque en un emprendimiento chico conviene mirar las dos.

---

## `src/lib/unidades.js` — por qué existe

Si comprás la harina por kilo y la usás por gramo, hay que convertir. La app trabaja siempre en **unidades base**: gramos, mililitros o unidades sueltas. Todo lo que entra se convierte a base, se hace la cuenta, y listo.

También impide mezclar peras con manzanas: no te deja usar 100 **ml** de un ingrediente que compraste en **gramos**.

---

## `src/data/` — hablar con Firestore

Cada archivo expone funciones simples: `escucharIngredientes`, `crearReceta`, `borrarReceta`…

El patrón que se repite en toda la app:

```js
useEffect(() => {
  if (!uid) return
  return escucharIngredientes(uid, setLista, setError)  // ← devuelve la función de "desuscribirse"
}, [uid])
```

`onSnapshot` de Firestore es una **suscripción en vivo**: cuando algo cambia en la base, tu pantalla se actualiza sola, sin recargar. El `return` del `useEffect` corta la suscripción cuando salís de la pantalla (si no lo hacés, la app pierde memoria).

### El "snapshot" de precios

Cuando agregás un ingrediente a una receta, además del `ingredienteId` se guarda una copia del precio de ese momento:

```js
snapshot: { cantidad: 1000, unidad: 'g', precio: 49 }
```

¿Por qué? Dos motivos:

1. Si borrás el ingrediente de tu lista, la receta no queda rota.
2. Cuando otro usuario ve tu receta en **Explorar**, no tiene tu lista de ingredientes — usa el snapshot.

Para **tus propias** recetas, la app prefiere el precio **actual** de tu lista, así ves el costo de hoy y no el del mes pasado.

---

## Estructura de datos en Firestore

```
users/{uid}                       nombre, creadoEn
users/{uid}/ingredientes/{id}     nombre, marca, cantidad, unidad, precio
users/{uid}/equivalencias/{id}    nombre, medida, gramos

recetas/{id}                      ownerId, titulo, descripcion, imagenUrl,
                                  publica, pasos[], ingredientes[],
                                  unidadesProducidas, cantidadPorVenta,
                                  precioPorVenta, autorNombre
```

**¿Por qué las recetas NO están dentro de `users/`?** Porque necesitás listar "las recetas públicas de todos". Si estuvieran anidadas, cada consulta sería más complicada y más cara. Como están sueltas, `where('publica','==',true)` alcanza. La seguridad la da el campo `ownerId` más las reglas.

**¿Por qué los ingredientes SÍ están dentro de `users/`?** Porque son privados y nunca hay que listarlos de forma cruzada. Anidados, la regla de seguridad es una línea.

---

## Las pantallas

| Archivo | Qué hace |
|---|---|
| `paginas/Login.jsx` | Entrar, registrarse, Google, recuperar contraseña |
| `paginas/Ingredientes.jsx` | ABM de ingredientes. **Es el archivo modelo**: si entendés este, entendés todos |
| `paginas/EditarReceta.jsx` | Crear/editar receta: datos, ingredientes, producción y pasos |
| `paginas/VerReceta.jsx` | Ver una receta y (si es tuya) sus costos |
| `paginas/MisRecetas.jsx` | Tu lista con la ganancia de cada una |
| `paginas/Explorar.jsx` | Recetas públicas de otros |
| `componentes/ResumenCostos.jsx` | Muestra todos los números. Se usa en editar y en ver |
| `componentes/PanelEquivalencias.jsx` | El panel lateral de tazas → gramos |

---

## Cosas que ya están resueltas y quizá no notes

- **PWA**: `vite-plugin-pwa` genera el service worker y el manifest. En el celular, Chrome ofrece "Agregar a pantalla de inicio" y la app abre sin barra de navegador.
- **ErrorBoundary**: si algo revienta, ves un mensaje con el error en vez de una pantalla en blanco.
- **Firebase sin configurar**: la app abre igual y te avisa qué falta, en lugar de morir.
- **Validación en dos lugares**: en `data/*.js` (para darte un mensaje lindo) y en `firestore.rules` (para que sea de verdad). La del navegador se puede saltear; la del servidor no.
- **`env(safe-area-inset-*)`** en el CSS: la barra inferior no queda tapada por la barra de gestos del celular.
