// ============================================================
//  ÍCONO DE LA RECETA
//
//  Dibujados a mano, igual que los de la interfaz: así no cambian
//  de un celular a otro y combinan con el resto de la app.
//
//  Las recetas viejas tienen guardado un emoji. MIGRACION traduce
//  cada emoji al ícono nuevo que le corresponde, así nada se rompe.
// ============================================================

import { useEffect, useState } from 'react'
import Icono from './Icono.jsx'

const D = {
  // ---------- Panificados ----------
  pan: (
    <>
      <path d="M3.4 12.2c0-3 3.9-5.2 8.6-5.2s8.6 2.2 8.6 5.2v4.4a2.2 2.2 0 0 1-2.2 2.2H5.6a2.2 2.2 0 0 1-2.2-2.2z" />
      <path d="M8.4 7.4 6.6 12M12 7v5M15.6 7.4 17.4 12" />
    </>
  ),
  baguette: (
    <>
      <path d="M4.6 19.4a2.5 2.5 0 0 1 0-3.5L15.9 4.6a2.5 2.5 0 0 1 3.5 3.5L8.1 19.4a2.5 2.5 0 0 1-3.5 0z" />
      <path d="m8.6 12.8 1.8 1.8M11.4 10l1.8 1.8M14.2 7.2 16 9" />
    </>
  ),
  medialuna: (
    <>
      <path d="M2.8 15.4c.6-4.7 4.7-8.2 9.2-8.2s8.6 3.5 9.2 8.2c.1 1-.7 1.4-1.5.8-1.4-1-3-1.6-4.5-1.3-1.5.2-2.4 1.4-3.2 1.4s-1.7-1.2-3.2-1.4c-1.5-.3-3.1.3-4.5 1.3-.8.6-1.6.2-1.5-.8z" />
      <path d="M7.8 8.8 8.7 12M12 7.2v4.6M16.2 8.8 15.3 12" />
    </>
  ),
  budin: (
    <>
      <path d="M4.2 10.6h15.6l-1.4 8a1.6 1.6 0 0 1-1.6 1.4H7.2a1.6 1.6 0 0 1-1.6-1.4z" />
      <path d="M4.2 10.6c1.4-2.6 4.2-4.2 7.8-4.2s6.4 1.6 7.8 4.2" />
      <path d="M12 6.4V3.8" />
    </>
  ),

  // ---------- Dulces ----------
  torta: (
    <>
      <path d="M3.6 20.2v-6a2.4 2.4 0 0 1 2.4-2.4h12a2.4 2.4 0 0 1 2.4 2.4v6z" />
      <path d="M3.6 16.4c1.6 0 1.6 1.6 3.2 1.6s1.6-1.6 3.2-1.6 1.6 1.6 3.2 1.6 1.6-1.6 3.2-1.6 1.6 1.6 4 1.6" />
      <path d="M12 11.8V7.6" />
      <path d="M12 7.6c-1 0-1.4-.8-1.4-1.6S12 3.6 12 3.6s1.4 1.6 1.4 2.4-.4 1.6-1.4 1.6z" />
    </>
  ),
  cupcake: (
    <>
      <path d="M6 11.6h12l-1.4 7.6a1.6 1.6 0 0 1-1.6 1.4H9a1.6 1.6 0 0 1-1.6-1.4z" />
      <path d="M6 11.6a3.2 3.2 0 0 1 1.4-5.8 4 4 0 0 1 7.6-1 3.4 3.4 0 0 1 3.6 6.8" />
      <path d="M9.6 13.6 9 20.6M14.4 13.6l.6 7" />
    </>
  ),
  galleta: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M9.4 9.2h.01M14.6 9.6h.01M11.6 13.4h.01M15.4 14.6h.01M8.4 15.2h.01" strokeWidth="2.6" />
    </>
  ),
  alfajor: (
    <>
      <ellipse cx="12" cy="7.4" rx="7.6" ry="3.2" />
      <path d="M4.4 7.4v3.4c0 1.8 3.4 3.2 7.6 3.2s7.6-1.4 7.6-3.2V7.4" />
      <path d="M4.4 12.6v3.4c0 1.8 3.4 3.2 7.6 3.2s7.6-1.4 7.6-3.2v-3.4" />
    </>
  ),
  flan: (
    <>
      <path d="M5.4 9.6h13.2l-1.2 7.3a2 2 0 0 1-2 1.7H8.6a2 2 0 0 1-2-1.7z" />
      <ellipse cx="12" cy="9.6" rx="6.6" ry="2.4" />
      <path d="M17.6 12.2c1.3 1.2 1.3 3 0 4.2" />
      <path d="M3 20.6h18" />
    </>
  ),
  tarta: (
    <>
      <path d="M2.8 12.4h18.4a9.2 9.2 0 0 0-18.4 0z" />
      <path d="M2.8 12.4v1.8a3 3 0 0 0 3 3h12.4a3 3 0 0 0 3-3v-1.8" />
      <path d="M7.2 12.4 9.6 5.4M12 12.4V4M16.8 12.4 14.4 5.4" />
    </>
  ),

  // ---------- Salados ----------
  empanada: (
    <>
      <path d="M3.6 16.4a8.4 8.4 0 0 1 16.8 0z" />
      <path d="M3.6 16.4c1.2 0 1.2 2.2 2.8 2.2s1.6-2.2 2.8-2.2 1.4 2.2 2.8 2.2 1.6-2.2 2.8-2.2 1.4 2.2 2.8 2.2 1.6-2.2 2.8-2.2" />
      <path d="M8.6 12.6c1.4-1.4 5.4-1.4 6.8 0" />
    </>
  ),
  sandwich: (
    <>
      <path d="M3.6 10.2c0-2.4 3.8-4.4 8.4-4.4s8.4 2 8.4 4.4z" />
      <path d="M3.6 10.2h16.8" />
      <path d="M4.8 12.6c1.9 1.6 3.3-.8 5.2.8s3.3-.8 5.2.8 2.8-.5 4.6-.2" />
      <path d="M3.6 15.4h16.8v1.6a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2z" />
    </>
  ),
  pizza: (
    <>
      <path d="M12 3.4 21.4 20a1 1 0 0 1-1.2 1.4A28 28 0 0 1 12 20.4a28 28 0 0 1-8.2 1 1 1 0 0 1-1.2-1.4z" />
      <path d="M10.4 10.4h.01M14 14.4h.01M9 16h.01" strokeWidth="2.8" />
    </>
  ),
  tartaSalada: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 3.4v17.2" />
      <path d="M4.5 7.7 19.5 16.3" />
      <path d="M4.5 16.3 19.5 7.7" />
    </>
  ),

  // ---------- Platos ----------
  olla: (
    <>
      <path d="M4 9.6h16v6.6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
      <path d="M4 12.6H1.8M20 12.6h2.2" />
      <path d="M6.4 6.6h11.2" />
      <path d="M12 6.6V3.8" />
    </>
  ),
  sarten: (
    <>
      <circle cx="10" cy="12.8" r="7" />
      <path d="M17 12.8h5.4" />
      <circle cx="10" cy="12.8" r="2.6" />
    </>
  ),
  ensalada: (
    <>
      <path d="M2.8 12.4h18.4a9.2 9.2 0 0 1-9.2 8.6 9.2 9.2 0 0 1-9.2-8.6z" />
      <path d="M8 12.4c-1.4-2.4.4-5 3-4.6M12.6 12.4c.6-3 3.4-4 5.4-2.6M10.6 7.8c.2-2 1.8-3.4 3.6-3.4" />
    </>
  ),

  // ---------- Bebidas ----------
  mate: (
    <>
      <path d="M6 11.6a6 6 0 0 0 12 0z" />
      <path d="M6 11.6a6 6 0 0 1 12 0" />
      <path d="M15.6 10.4 19.6 3.6" />
      <path d="M8.4 20.4h7.2" />
    </>
  ),
  cafe: (
    <>
      <path d="M4.6 9.4h12.8v5.4a4.6 4.6 0 0 1-4.6 4.6H9.2a4.6 4.6 0 0 1-4.6-4.6z" />
      <path d="M17.4 11h1.8a2.6 2.6 0 0 1 0 5.2h-1.8" />
      <path d="M8.4 6.2V3.8M12 6.2V3.8" />
    </>
  ),
  jugo: (
    <>
      <path d="M8 8.4h8l-.8 11a1.6 1.6 0 0 1-1.6 1.5h-3.2a1.6 1.6 0 0 1-1.6-1.5z" />
      <path d="M9.4 8.4V4.6h5.2v3.8" />
      <path d="M14.6 4.6 18.4 2.8" />
      <path d="M8.4 13.4h7.2" />
    </>
  ),
}

export const GRUPOS_ICONOS = [
  { nombre: 'Panificados', iconos: ['pan', 'baguette', 'medialuna', 'budin'] },
  { nombre: 'Dulces', iconos: ['torta', 'cupcake', 'galleta', 'alfajor', 'flan', 'tarta'] },
  { nombre: 'Salados', iconos: ['empanada', 'sandwich', 'pizza', 'tartaSalada'] },
  { nombre: 'Platos', iconos: ['olla', 'sarten', 'ensalada'] },
  { nombre: 'Bebidas', iconos: ['mate', 'cafe', 'jugo'] },
]

export const ICONO_POR_DEFECTO = 'torta'

const VALIDOS = new Set(Object.keys(D))

// Las recetas guardadas antes de este cambio tienen un emoji.
// Cada uno se traduce al ícono nuevo más parecido.
const MIGRACION = {
  '🍞': 'pan', '🥖': 'baguette', '🥐': 'medialuna', '🥯': 'pan', '🫓': 'pan',
  '🧇': 'budin', '🥞': 'budin',
  '🍰': 'torta', '🎂': 'torta', '🧁': 'cupcake', '🍪': 'galleta', '🥧': 'tarta',
  '🍮': 'flan', '🍩': 'galleta', '🍫': 'alfajor', '🍬': 'alfajor', '🍭': 'alfajor',
  '🍯': 'jugo', '🥮': 'alfajor',
  '🥟': 'empanada', '🥪': 'sandwich', '🍕': 'pizza', '🌮': 'empanada', '🌯': 'sandwich',
  '🥙': 'sandwich', '🧀': 'tartaSalada', '🥓': 'sarten', '🍗': 'olla', '🥩': 'sarten',
  '🍤': 'sarten', '🥚': 'sarten',
  '🍲': 'olla', '🍝': 'olla', '🥘': 'olla', '🍳': 'sarten', '🫕': 'olla',
  '🥗': 'ensalada', '🍱': 'tartaSalada', '🍚': 'olla', '🥣': 'ensalada',
  '☕': 'cafe', '🧉': 'mate', '🍵': 'cafe', '🧃': 'jugo', '🥤': 'jugo',
  '🧋': 'jugo', '🍹': 'jugo', '🥛': 'jugo',
  '🍓': 'ensalada', '🍎': 'ensalada', '🍌': 'ensalada', '🍋': 'jugo', '🍊': 'jugo',
  '🥥': 'ensalada', '🥕': 'ensalada', '🌽': 'ensalada', '🎃': 'olla',
}

/** El ícono de una receta, traduciendo los emojis viejos. */
export function iconoDeReceta(receta) {
  const guardado = receta?.icono
  if (!guardado) return ICONO_POR_DEFECTO
  if (VALIDOS.has(guardado)) return guardado
  return MIGRACION[guardado] ?? ICONO_POR_DEFECTO
}

/** Dibuja el ícono de una receta. */
export function IconoReceta({ receta, valor, tamano = 32, ...props }) {
  const clave = valor && VALIDOS.has(valor) ? valor : iconoDeReceta(receta ?? { icono: valor })
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {D[clave]}
    </svg>
  )
}

export default function SelectorIcono({ valor, onCambiar }) {
  const [abierto, setAbierto] = useState(false)
  const actual = iconoDeReceta({ icono: valor })

  useEffect(() => {
    if (!abierto) return
    function alTeclado(e) {
      if (e.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('keydown', alTeclado)
    return () => document.removeEventListener('keydown', alTeclado)
  }, [abierto])

  return (
    <div className="selector-icono">
      <button
        type="button"
        className="icono-actual"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-label="Ícono de la receta. Tocá para cambiarlo"
        title="Elegir ícono"
      >
        <IconoReceta valor={actual} tamano={26} />
        <span className="icono-lapiz" aria-hidden="true">▾</span>
      </button>

      {abierto && (
        <div className="paleta-iconos">
          <div className="paleta-cabecera">
            <strong>Elegí un ícono</strong>
            <button
              type="button"
              className="btn-icono chico"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar"
            >
              <Icono nombre="cerrar" tamano={16} />
            </button>
          </div>

          {GRUPOS_ICONOS.map((grupo) => (
            <div key={grupo.nombre} className="grupo-iconos">
              <h4>{grupo.nombre}</h4>
              <div className="rejilla-iconos">
                {grupo.iconos.map((clave) => (
                  <button
                    key={clave}
                    type="button"
                    className={`opcion-icono ${clave === actual ? 'activo' : ''}`}
                    onClick={() => {
                      onCambiar(clave)
                      setAbierto(false)
                    }}
                    aria-label={clave}
                    aria-pressed={clave === actual}
                  >
                    <IconoReceta valor={clave} tamano={26} />
                  </button>
                ))}
              </div>
            </div>
          ))}

          <p className="ayuda">
            Si le ponés una foto a la receta, la foto manda y el ícono no se ve.
          </p>
        </div>
      )}
    </div>
  )
}
