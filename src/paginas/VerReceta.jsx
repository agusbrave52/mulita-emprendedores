import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { obtenerReceta, borrarReceta } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import { calcularReceta } from '../lib/costos.js'
import { money, num, pct } from '../lib/formato.js'
import { mensajeFirestore } from '../lib/errores.js'
import { precioQuedoViejo } from '../lib/analisis.js'
import ResumenCostos from '../componentes/ResumenCostos.jsx'
import ModalPrecio from '../componentes/ModalPrecio.jsx'
import ModalEscalar from '../componentes/ModalEscalar.jsx'
import ModalCompartirCosteo from '../componentes/ModalCompartirCosteo.jsx'
import { IconoReceta } from '../componentes/SelectorIcono.jsx'
import Icono from '../componentes/Icono.jsx'

export default function VerReceta() {
  const { id } = useParams()
  const { uid } = useAuth()
  const navigate = useNavigate()

  const [receta, setReceta] = useState(null)
  const [ingredientes, setIngredientes] = useState([])
  const [mostrarCostos, setMostrarCostos] = useState(false)
  const [escalando, setEscalando] = useState(false)
  const [compartiendoCosteo, setCompartiendoCosteo] = useState(false)
  const [precioAbierto, setPrecioAbierto] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  useEffect(() => {
    let vivo = true
    obtenerReceta(id)
      .then((r) => {
        if (!vivo) return
        if (!r) setError('No encontramos esa receta.')
        else setReceta(r)
      })
      // Casi siempre es una receta privada cuyo link circuló por WhatsApp.
      .catch((e) => setError(mensajeFirestore(e, 'receta')))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [id])

  const esMia = receta?.ownerId === uid
  // Queda de cuando existía Explorar: hoy no se pueden crear copias
  // nuevas, pero las que ya estaban siguen marcadas y su título sigue
  // congelado por las reglas.
  const esCopia = Boolean(receta?.copiadaDe)

  // Para MIS recetas uso mi catálogo actual (precios de hoy).
  // Para recetas de otros uso el snapshot guardado en la receta.
  const catalogo = useMemo(() => (esMia ? comoCatalogo(ingredientes) : {}), [esMia, ingredientes])
  const calculo = useMemo(() => (receta ? calcularReceta(receta, catalogo) : null), [receta, catalogo])

  // Solo tiene sentido en las mías: para costear la de otro uso el
  // snapshot de la receta, no mis precios, así que no hay nada que comparar.
  const precioViejo = useMemo(
    () => (esMia && receta && calculo ? precioQuedoViejo(receta, calculo) : null),
    [esMia, receta, calculo]
  )

  async function eliminar() {
    if (!confirm(`¿Borrar la receta "${receta.titulo}"? No se puede deshacer.`)) return
    try {
      await borrarReceta(uid, receta)
      navigate('/recetas')
    } catch (e) {
      setError(mensajeFirestore(e))
    }
  }

  if (cargando) return <div className="pantalla-carga"><div className="spinner" /></div>
  if (error && !receta) return <div className="pagina"><p className="error">{error}</p></div>
  if (!receta) return null

  return (
    <div className="pagina">
      {receta.imagenUrl ? (
        <img className="foto-receta" src={receta.imagenUrl} alt={receta.titulo} />
      ) : (
        <div className="foto-receta placeholder" aria-hidden="true">
          <IconoReceta receta={receta} tamano={86} />
        </div>
      )}

      <div className="fila entre">
        <h1>{receta.titulo}</h1>
        {esMia && (
          <div className="fila">
            <Link className="btn secundario" to={`/recetas/${receta.id}/editar`}>Editar</Link>
            <button className="btn-icono" onClick={eliminar} aria-label="Borrar">
              <Icono nombre="basura" />
            </button>
          </div>
        )}
      </div>

      {receta.descripcion && <p>{receta.descripcion}</p>}

      {error && <p className="error">{error}</p>}

      {/* El aviso que hace que la app sirva dentro de un año: el costo
          se movió y el precio se quedó donde estaba. */}
      {precioViejo && (
        <section className="aviso-precio">
          <h2>
            <Icono nombre="tendencia" tamano={20} />
            Tu precio quedó viejo
          </h2>
          <p>
            Desde que pusiste este precio, hacer cada unidad te pasó de{' '}
            <strong>{money(precioViejo.costoViejo)}</strong> a{' '}
            <strong>{money(precioViejo.costoHoy)}</strong>: subió{' '}
            <strong>{pct(precioViejo.subioPct)}</strong>.
          </p>
          <p className="perdida">
            Estás ganando <strong>{money(precioViejo.perdidaPorVenta)}</strong> menos en cada venta.
          </p>
          <p className="ayuda">
            Para volver a ganar lo mismo tendrías que vender a{' '}
            <strong>{money(precioViejo.precioParaEmpatar)}</strong> en vez de{' '}
            {money(calculo.precioPorVenta)}.
          </p>
          <Link className="btn" to={`/recetas/${receta.id}/editar`}>
            <Icono nombre="lapiz" tamano={18} />
            Actualizar el precio
          </Link>
        </section>
      )}

      <section className="tarjeta">
        <h2>Ingredientes</h2>
        <ul className="lista-simple">
          {receta.ingredientes.map((l, i) => (
            <li key={i}>
              <strong>{num(l.cantidad)} {l.unidad}</strong> de {l.nombre}
            </li>
          ))}
        </ul>
        {/* El tamaño de la venta es una decisión comercial de cada una:
            no tiene por qué viajar con la receta ni verla quien la mira. */}
        <p className="ayuda">Rinde {num(receta.unidadesProducidas, 0)} unidades</p>
      </section>

      {receta.pasos.length > 0 && (
        <section className="tarjeta">
          <h2>Preparación</h2>
          <ol className="lista-pasos-ver">
            {receta.pasos.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
        </section>
      )}

      {esMia && (
        <section className="tarjeta">
          <button className="btn ancho" onClick={() => setMostrarCostos((v) => !v)}>
            <Icono nombre="dinero" tamano={18} />
            {mostrarCostos ? 'Ocultar costos' : 'Ver costos y ganancia'}
          </button>
          {mostrarCostos && (
            <>
              <ResumenCostos r={calculo} onPrecio={() => setPrecioAbierto(true)} />
              <div className="fila envolver" style={{ marginTop: '.9rem' }}>
                <button className="btn secundario" onClick={() => setEscalando(true)}>
                  <Icono nombre="calculadora" tamano={18} />
                  Simular otra cantidad
                </button>
                <button className="btn secundario" onClick={() => setCompartiendoCosteo(true)}>
                  <Icono nombre="compartir" tamano={18} />
                  Pasar presupuesto
                </button>
              </div>
              <p className="ayuda">
                “Simular” te dice cuánto necesitás y cuánto te cuesta si te piden otra cantidad.
                {' “Pasar presupuesto” arma el texto para mandarle a un cliente.'}
              </p>
            </>
          )}
        </section>
      )}

      {escalando && (
        <ModalEscalar
          receta={receta}
          catalogo={catalogo}
          onCerrar={() => setEscalando(false)}
        />
      )}

      {compartiendoCosteo && (
        <ModalCompartirCosteo
          receta={receta}
          calculo={calculo}
          esCopia={esCopia}
          onCerrar={() => setCompartiendoCosteo(false)}
        />
      )}

      {/* Desde acá no cambia el precio: esta pantalla es de lectura.
          Para aplicarlo se entra a editar, que es donde se guarda. */}
      {precioAbierto && (
        <ModalPrecio
          calculo={calculo}
          titulo={receta.titulo}
          onCerrar={() => setPrecioAbierto(false)}
        />
      )}
    </div>
  )
}
