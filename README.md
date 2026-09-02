# 🥟 Mulita Emprendedores

App web instalable (PWA) para controlar el costo real de tus recetas y cuánto ganás en cada venta.

---

## Arrancar en 3 pasos

```bash
npm install                 # 1. instalar dependencias (una sola vez)
cp .env.example .env.local  # 2. copiar la config y completarla (ver docs/2-FIREBASE.md)
npm run dev                 # 3. levantar la app en http://localhost:5173
```

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga automática |
| `npm test` | Corre los tests del motor de cálculo |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve `dist/` para probar el build |

---

## Guías (leelas en orden)

1. **[docs/1-COMO-FUNCIONA.md](docs/1-COMO-FUNCIONA.md)** — qué hace cada archivo y por qué
2. **[docs/2-FIREBASE.md](docs/2-FIREBASE.md)** — crear el proyecto y conectar la base de datos
3. **[docs/3-SEGURIDAD.md](docs/3-SEGURIDAD.md)** — qué protege qué, y el checklist antes de publicar
4. **[docs/4-PLAYSTORE.md](docs/4-PLAYSTORE.md)** — empaquetar con Capacitor y subir a Google Play
5. **[docs/5-MONETIZACION.md](docs/5-MONETIZACION.md)** — cómo ganar plata con la app
6. **[docs/6-TU-TURNO.md](docs/6-TU-TURNO.md)** — mejoras para que las hagas vos
7. **[docs/7-ENERGIA-Y-TIEMPO.md](docs/7-ENERGIA-Y-TIEMPO.md)** — de dónde salen los números de gas, luz y tiempo
8. **[docs/8-PERFILES-Y-PRIVACIDAD.md](docs/8-PERFILES-Y-PRIVACIDAD.md)** — perfiles, @usuarios y qué declarar en Google Play
9. **[docs/9-COLOR.md](docs/9-COLOR.md)** — por qué la app tiene estos colores, con la evidencia detrás
10. **[docs/10-ICONOS.md](docs/10-ICONOS.md)** — el set de íconos propios y cómo dibujar uno nuevo
11. **[docs/11-STORAGE.md](docs/11-STORAGE.md)** — activar las fotos: qué cuesta, qué región elegir y cómo no gastar de más
12. **[docs/12-CAMBIAR-DE-PROYECTO.md](docs/12-CAMBIAR-DE-PROYECTO.md)** — conectar la app a otro proyecto de Firebase

Y la **[política de privacidad](docs/POLITICA-DE-PRIVACIDAD.md)**, que además vive dentro de la app en `/privacidad`.

---

## Estructura

```
src/
├── lib/          Lógica pura, sin React ni Firebase
│   ├── costos.js       ← el corazón: todos los cálculos
│   ├── costos.test.js  ← tests que prueban que los cálculos están bien
│   ├── unidades.js     ← conversión kg↔g, l↔ml
│   ├── formato.js      ← mostrar $ y % al estilo uruguayo
│   └── firebase.js     ← única conexión con Firebase
├── auth/         Sesión del usuario
├── data/         Lectura y escritura en Firestore
├── componentes/  Piezas reutilizables de interfaz
└── paginas/      Una por pantalla

firestore.rules   ← REGLAS DE SEGURIDAD (lo más importante del proyecto)
storage.rules     ← reglas para las imágenes
```

---

## El cálculo, en criollo

Cargás **1000 g de harina a $49** → la app sabe que el gramo te sale **$0,049**.

En la receta usás **1000 g de harina + 200 g de queso** → **costo total $149**.

Decís que salen **24 scones**, que vendés **bolsitas de 3** a **$60**:

| | |
|---|---|
| Costo por scone | $6,21 |
| Costo por bolsita | $18,63 |
| Bolsitas posibles | 8 (sobran 0) |
| Ganancia por bolsita | $41,38 |
| Ganancia total | $331,00 |
| % sobre el costo | 222% |

---

Hecho en Uruguay 🇺🇾
