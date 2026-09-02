// ============================================================
//  AVISO DE "ESTÁS SIN SEÑAL"
//
//  La app funciona igual sin conexión, pero si no se avisa, la
//  persona no entiende por qué lo que cargó no le aparece a su
//  socia. Peor: piensa que se perdió y lo carga de nuevo.
//
//  Por eso el mensaje dice las dos cosas: que puede seguir
//  trabajando, y que lo que haga se manda cuando vuelva.
// ============================================================

import { useEffect, useState } from 'react'
import Icono from './Icono.jsx'

export default function AvisoConexion() {
  const [enLinea, setEnLinea] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  )
  // Cuando vuelve la señal mostramos un cartel verde un rato,
  // para cerrar el círculo: "listo, ya se mandó".
  const [volvio, setVolvio] = useState(false)

  useEffect(() => {
    function seFue() {
      setEnLinea(false)
      setVolvio(false)
    }
    function volvio_() {
      setEnLinea(true)
      setVolvio(true)
      setTimeout(() => setVolvio(false), 4000)
    }
    window.addEventListener('offline', seFue)
    window.addEventListener('online', volvio_)
    return () => {
      window.removeEventListener('offline', seFue)
      window.removeEventListener('online', volvio_)
    }
  }, [])

  if (enLinea && !volvio) return null

  return (
    <div className={`aviso-conexion ${enLinea ? 'volvio' : ''}`} role="status" aria-live="polite">
      <Icono nombre={enLinea ? 'check' : 'alerta'} tamano={17} />
      {enLinea ? (
        <span>Volvió la conexión. Se guardó todo.</span>
      ) : (
        <span>
          Sin conexión. <strong>Podés seguir trabajando</strong>: se manda cuando vuelva la señal.
        </span>
      )}
    </div>
  )
}
