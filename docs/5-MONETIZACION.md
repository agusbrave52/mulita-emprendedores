# 5 · Cómo ganar plata con la app

Tres caminos posibles. Se pueden combinar, pero **no arranques con los tres**.

---

## Comparación rápida

| | Publicidad (AdMob) | Suscripción (Play Billing) | Pago único |
|---|---|---|---|
| Cuánto deja | poco por usuario, escala con volumen | mucho más por usuario | intermedio |
| Cuánto se queda Google | ~32% del ingreso | 15% el primer año de cada suscriptor, 30% después* | 15% hasta US$1M/año* |
| Trabajo técnico | bajo | medio-alto | medio |
| Molesta al usuario | bastante | poco si el gratis ya sirve | poco |
| Cuándo conviene | miles de usuarios | cientos de usuarios fieles | app muy específica |

\* Las condiciones exactas las fija Google y cambian. Verificalas en la Play Console antes de decidir precios.

---

## Mi recomendación para Mulita

**No monetices en la versión 1.0.** Publicá gratis, conseguí 100-200 usuarios reales y escuchá qué usan. Vender antes de saber qué valoran es la forma más rápida de elegir mal el modelo.

Cuando tengas eso, el modelo que mejor le calza a esta app es **freemium con suscripción**, porque tu usuario es alguien que gana plata con la herramienta. A quien le hacés ganar $3.000 por mes, pagarte $150 le cierra.

### Un corte gratis/pago razonable

**Gratis**
- Hasta 15 ingredientes y 5 recetas
- Todos los cálculos de costo y ganancia
- Panel de equivalencias
- Explorar recetas de otros

**Mulita Pro** (~US$2–3 por mes, o el equivalente en pesos)
- Ingredientes y recetas ilimitados
- Historial de precios: ver cómo subió la harina en los últimos meses
- Exportar a PDF o Excel la lista de costos
- Simulador: "si la harina sube 20%, ¿cuánto tengo que cobrar?"
- Precio estimado de ingredientes con IA (lo que querías a futuro)
- Múltiples listas de precios (por proveedor)
- Sin publicidad

El principio: **el gratis tiene que servir de verdad**. Si el gratis es inútil, nadie llega a querer el pago.

---

## Camino A — Publicidad con AdMob

El más rápido de implementar.

```bash
npm install @capacitor-community/admob
npx cap sync android
```

1. Creá cuenta en https://admob.google.com y registrá la app.
2. Poné el App ID en `android/app/src/main/AndroidManifest.xml`.
3. Usá **banner** al pie de las listas, y como mucho un **intersticial** cada varias acciones.

**Reglas que no conviene romper:**
- Nunca un anuncio que tape un botón o un número de costo.
- Nunca un intersticial mientras el usuario está cargando datos.
- Declarar "contiene anuncios" en la ficha de Play. Si no, te suspenden.
- Nunca hagas clic en tus propios anuncios: Google cierra la cuenta.

**Expectativa realista:** con 1.000 usuarios activos por mes, hablás de unos pocos dólares mensuales. La publicidad recién tiene sentido con volumen grande.

---

## Camino B — Suscripción con Google Play Billing

Para vender contenido digital dentro de una app en Play **estás obligado** a usar el sistema de facturación de Google. No podés cobrar con Mercado Pago o Stripe adentro de la app: es motivo de suspensión.

### Fecha importante

Desde el **31 de agosto de 2026**, las apps nuevas y las actualizaciones deben usar **Play Billing Library 8 o superior**. Si seguís un tutorial que usa la v6 o v7, no te van a aceptar el envío.

### La forma difícil

```bash
npm install cordova-plugin-purchase
```

Vos manejás la compra, la validación del recibo, las renovaciones, los reembolsos y la sincronización con Firebase. Es bastante trabajo y fácil de hacer mal.

### La forma recomendada: RevenueCat

```bash
npm install @revenuecat/purchases-capacitor
npx cap sync android
```

RevenueCat se encarga de la validación de recibos, el estado de la suscripción y los reembolsos. Es gratis hasta cierto ingreso mensual y después cobra un porcentaje chico. Para una persona sola, se paga solo en tiempo ahorrado.

### El punto crítico: dónde vive "es Pro"

**Nunca guardes `esPro: true` en un lugar que el usuario pueda escribir.** Si lo guardás en el documento del usuario en Firestore y tus reglas dejan que él lo edite, cualquiera se hace Pro gratis.

La forma correcta:

1. RevenueCat (o Google) confirma la compra y llama a un **webhook**.
2. Ese webhook es una **Cloud Function** tuya, que escribe en `users/{uid}/privado/suscripcion` usando el Admin SDK.
3. En `firestore.rules`, ese documento es **solo lectura** para el usuario:

```javascript
match /users/{uid}/privado/{doc} {
  allow read: if request.auth.uid == uid;
  allow write: if false;   // solo el servidor escribe acá
}
```

Cloud Functions requiere el plan **Blaze** (pago por uso). Para este volumen el costo es de centavos, pero necesitás tarjeta y **configurar una alerta de presupuesto**.

---

## Camino C — Fuera de la app

Google no te puede cobrar comisión por lo que vendés fuera de Play:

- Un **curso** de costeo para emprendedores gastronómicos.
- **Asesoría** uno a uno.
- Una **versión web** con suscripción cobrada por Mercado Pago. Si el usuario se suscribe en tu sitio y después entra a la app con la misma cuenta, no hay comisión de Play. Ojo: no podés poner un botón dentro de la app que lleve a pagar afuera — eso sí está prohibido.

Para una app con tu enfoque, esto suele rendir más que la publicidad y sin comisiones.

---

## Cómo saber si funciona

Antes de tocar el precio, mirá números:

- Cuántos usuarios vuelven a la semana siguiente (retención D7).
- Cuántas recetas crea un usuario típico.
- Dónde abandonan: ¿cargan ingredientes y nunca hacen una receta?

Con Firebase Analytics (gratis) y unos pocos eventos propios (`receta_creada`, `costos_vistos`) alcanza para empezar.

---

## Fuentes

- [Google Play Billing Library version deprecation](https://developer.android.com/google/play/billing/deprecation-faq)
- [Google Play's billing system](https://developer.android.com/google/play/billing)
