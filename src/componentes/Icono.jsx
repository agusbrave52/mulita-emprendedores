// ============================================================
//  ÍCONOS DE LA APP
//
//  Dibujados a mano en SVG, no emojis. Motivos:
//   · Los emojis los dibuja cada sistema operativo, así que la app
//     se ve distinta en Android, iPhone y Windows.
//   · No se pueden pintar del color de la marca ni cambiar de grosor.
//   · Muchos ni siquiera existen en versiones viejas de Android.
//
//  Todos comparten la misma grilla de 24×24, el mismo trazo (1.7)
//  y usan `currentColor`, así heredan el color del texto y quedan
//  bien en modo claro y oscuro sin hacer nada.
// ============================================================

const TRAZOS = {
  // ---------- Navegación ----------
  // Recetario: libro abierto
  recetas: (
    <>
      <path d="M12 6.6A3.4 3.4 0 0 0 8.6 4.5H4.4a.4.4 0 0 0-.4.4v12.7a.4.4 0 0 0 .4.4h4.2A3.4 3.4 0 0 1 12 20" />
      <path d="M12 6.6a3.4 3.4 0 0 1 3.4-2.1h4.2a.4.4 0 0 1 .4.4v12.7a.4.4 0 0 1-.4.4h-4.2A3.4 3.4 0 0 0 12 20" />
      <path d="M12 6.6V20" />
    </>
  ),
  // Frasco de despensa
  ingredientes: (
    <>
      <path d="M9.2 3.5h5.6v2.2c0 .4.2.8.5 1l1 .8a3 3 0 0 1 1.2 2.4V19a2 2 0 0 1-2 2H8.5a2 2 0 0 1-2-2V9.9a3 3 0 0 1 1.2-2.4l1-.8c.3-.2.5-.6.5-1z" />
      <path d="M6.5 13.5h11" />
      <path d="M10 16.8h.01M13.5 17.6h.01" />
    </>
  ),
  mas: <path d="M12 5.2v13.6M5.2 12h13.6" />,
  // Brújula
  explorar: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M15.4 8.6 13.7 13.7 8.6 15.4l1.7-5.1z" />
    </>
  ),
  corazon: (
    <path d="M12 20.2 4.9 13.4a4.7 4.7 0 0 1 0-6.7 4.7 4.7 0 0 1 6.5 0l.6.6.6-.6a4.7 4.7 0 0 1 6.5 0 4.7 4.7 0 0 1 0 6.7z" />
  ),

  // ---------- Barra superior ----------
  // Balanza de dos platos
  balanza: (
    <>
      <path d="M12 4.6V20M8.5 20h7" />
      <path d="M4 8.2h16" />
      <path d="M12 4.6 4 8.2M12 4.6l8 3.6" />
      <path d="M6.8 8.6 3.8 14.6h6zM17.2 8.6l3 6h-6z" />
    </>
  ),
  temaAuto: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 3.6a8.4 8.4 0 0 1 0 16.8z" fill="currentColor" stroke="none" />
    </>
  ),
  temaClaro: (
    <>
      <circle cx="12" cy="12" r="4.1" />
      <path d="M12 2.6v2.1M12 19.3v2.1M4.3 4.3l1.5 1.5M18.2 18.2l1.5 1.5M2.6 12h2.1M19.3 12h2.1M4.3 19.7l1.5-1.5M18.2 5.8l1.5-1.5" />
    </>
  ),
  temaOscuro: <path d="M20.2 14.7A8.6 8.6 0 0 1 9.3 3.8a8.6 8.6 0 1 0 10.9 10.9z" />,

  // ---------- Acciones ----------
  calculadora: (
    <>
      <rect x="5" y="2.8" width="14" height="18.4" rx="2.6" />
      <rect x="8" y="6" width="8" height="3.2" rx="1.1" />
      <path d="M8.6 13h.01M12 13h.01M15.4 13h.01M8.6 17h.01M12 17h.01M15.4 17h.01" strokeWidth="2.4" />
    </>
  ),
  basura: (
    <>
      <path d="M4.4 6.4h15.2M9.4 6.4V5a1.6 1.6 0 0 1 1.6-1.6h2A1.6 1.6 0 0 1 14.6 5v1.4" />
      <path d="M6.4 6.4 7.3 19a2 2 0 0 0 2 1.9h5.4a2 2 0 0 0 2-1.9l.9-12.6" />
      <path d="M10.4 10.4v6M13.6 10.4v6" />
    </>
  ),
  lapiz: (
    <>
      <path d="M4 20.1h4.2L19.5 8.8a2.3 2.3 0 0 0-3.3-3.3L4.9 16.8z" />
      <path d="M14.9 6.8 18.2 10" />
    </>
  ),
  cerrar: <path d="M6.2 6.2 17.8 17.8M17.8 6.2 6.2 17.8" />,
  derecha: <path d="M9.6 5.4 16.2 12l-6.6 6.6" />,
  izquierda: <path d="M14.4 5.4 7.8 12l6.6 6.6" />,
  arriba: <path d="M5.4 14.4 12 7.8l6.6 6.6" />,
  abajo: <path d="M5.4 9.6 12 16.2l6.6-6.6" />,
  check: <path d="M5 12.6 9.6 17.2 19 6.8" />,
  buscar: (
    <>
      <circle cx="10.6" cy="10.6" r="6" />
      <path d="M15 15.1 19.6 19.7" />
    </>
  ),
  salir: (
    <>
      <path d="M14.6 4.4h3.2A1.7 1.7 0 0 1 19.5 6v12a1.7 1.7 0 0 1-1.7 1.6h-3.2" />
      <path d="M9.6 8 5.6 12l4 4M5.6 12h9.2" />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8.4" r="3.9" />
      <path d="M4.6 20.2a7.4 7.4 0 0 1 14.8 0" />
    </>
  ),
  imagen: (
    <>
      <rect x="3.4" y="4.8" width="17.2" height="14.4" rx="2.6" />
      <circle cx="8.8" cy="9.9" r="1.5" />
      <path d="M4 17.4 8.9 12.5a1.8 1.8 0 0 1 2.5 0l4.2 4.2M14.4 15.1l1.5-1.5a1.8 1.8 0 0 1 2.5 0l1.8 1.8" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 4.3 20.8 19.4H3.2z" />
      <path d="M12 10.2v3.9M12 16.9h.01" strokeWidth="2.2" />
    </>
  ),
  compartir: (
    <>
      <path d="M20.5 11.6a8 8 0 0 1-11.8 7L3.5 20.2l1.6-5.1a8 8 0 1 1 15.4-3.5z" />
      <path d="M8.8 10.2h.01M12 10.2h.01M15.2 10.2h.01" strokeWidth="2.2" />
    </>
  ),
  link: (
    <>
      <path d="M10.2 13.6a4.2 4.2 0 0 0 6 0l2.6-2.6a4.2 4.2 0 1 0-6-6l-1.3 1.3" />
      <path d="M13.8 10.4a4.2 4.2 0 0 0-6 0l-2.6 2.6a4.2 4.2 0 1 0 6 6l1.3-1.3" />
    </>
  ),
  // Billete, para "ver costos y ganancia"
  dinero: (
    <>
      <rect x="2.6" y="5.9" width="18.8" height="12.2" rx="2.2" />
      <circle cx="12" cy="12" r="2.7" />
      <path d="M6.2 9.4h.01M17.8 14.6h.01" strokeWidth="2.2" />
    </>
  ),
  // Historial de precios: línea que sube
  tendencia: (
    <>
      <path d="M3.6 20.4V4.2" />
      <path d="M3.6 20.4h16.8" />
      <path d="M7 16.4l3.6-4.2 3 2.4 4.6-6" />
      <path d="M14.6 8.6h3.6v3.6" />
    </>
  ),

  // ---------- Otros costos ----------
  horno: (
    <>
      <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2.6" />
      <path d="M3.6 8.6h16.8" />
      <path d="M6.6 6.1h.01M9.6 6.1h.01" strokeWidth="2.2" />
      <rect x="6.6" y="11.4" width="10.8" height="6.2" rx="1.4" />
    </>
  ),
  rayo: <path d="M13.4 2.8 5.6 13.4h5.2l-.6 7.8 7.8-10.6h-5.2z" />,
  reloj: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.2V12l3.2 2" />
    </>
  ),
  caja: (
    <>
      <path d="M3.6 8.2 12 4.2l8.4 4v7.6L12 19.8l-8.4-4z" />
      <path d="M3.6 8.2 12 12.2l8.4-4M12 12.2v7.6" />
    </>
  ),
  etiqueta: (
    <>
      <path d="M11.2 3.6H20.4v9.2l-8.6 8.6a1.6 1.6 0 0 1-2.3 0l-6.9-6.9a1.6 1.6 0 0 1 0-2.3z" />
      <path d="M16.4 7.6h.01" strokeWidth="2.6" />
    </>
  ),
  camion: (
    <>
      <path d="M2.6 6.6h11.2v9.8H2.6z" />
      <path d="M13.8 9.8h3.6l3 3.2v3.4h-6.6z" />
      <circle cx="7" cy="18.4" r="1.9" />
      <circle cx="17.4" cy="18.4" r="1.9" />
    </>
  ),
}

/** Los que se ven mejor rellenos cuando están activos. */
const RELLENABLES = new Set(['corazon', 'rayo'])

export default function Icono({ nombre, tamano = 22, relleno = false, className = '', ...props }) {
  const trazos = TRAZOS[nombre]
  if (!trazos) return null

  const pintado = relleno && RELLENABLES.has(nombre)

  return (
    <svg
      className={`icono ${className}`}
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill={pintado ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {trazos}
    </svg>
  )
}

export const NOMBRES_ICONOS = Object.keys(TRAZOS)
