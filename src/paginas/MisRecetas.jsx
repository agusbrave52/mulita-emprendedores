import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { escucharMisRecetas } from '../data/recetas.js'
import { escucharIngredientes, comoCatalogo } from '../data/ingredientes.js'
import { calcularReceta } from '../lib/costos.js'
import { ORDENES, ordenarRanking, rankingRecetas } from '../lib/analisis.js'
import { leerPreferencias } from '../lib/energia.js'
import { IconoReceta } from '../componentes/SelectorIcono.jsx'
import { money, num, pct } from '../lib/formato.js'

export default function MisRecetas() {
  const { uid } = useAuth()
  const [recetas, setRecetas] = useState([])
  const [ingredientes, setIngredientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // 'lista' = las tarjetas de siempre · 'rendimiento' = cuál te deja más
  const [vista, setVista] = useState('lista')
  const [orden, setOrden] = useState('gananciaTanda')

  useEffect(() => {
    if (!uid) return
    return escucharIngredientes(uid, setIngredientes, () => {})
  }, [uid])

  useEffect(() => {
    if (!uid) return
    return escucharMisRecetas(
      uid,
      (r) => {
        setRecetas(r)
        setCargando(false)
      },
      (e) => {
        setError(e.message)
        setCargando(false)
      }
    )
  }, [uid])

  const catalogo = useMemo(() => comoCatalogo(ingredientes), [ingredientes])

  const { valorHora } = useMemo(() => leerPreferencias(), [])
  const ranking = useMemo(
    () => rankingRecetas(recetas, catalogo, { valorHora }),
    [recetas, catalogo, valorHora]
  )
  const ordenadas = useMemo(() => ordenarRanking(ranking.comparables, orden), [ranking, orden])
  // Ordenar por hora sin que nadie haya cargado su tiempo daría una
  // columna vacía: mejor no ofrecer el orden.
  const ordenesDisponibles = ORDENES.filter((o) => o.clave !== 'gananciaHora' || ranking.hayHoras)

  return (
    <div className="pagina">
      <div className="fila entre">
        <h1>Mis recetas</h1>
        <Link className="btn" to="/recetas/nueva">+ Nueva</Link>
      </div>

      {recetas.length > 0 && (
        <>
          <div className="segmentado" role="tablist">
            <button
              role="tab"
              aria-selected={vista === 'lista'}
              className={vista === 'lista' ? 'activo' : ''}
              onClick={() => setVista('lista')}
            >
              Mis recetas
            </button>
            <button
              role="tab"
              aria-selected={vista === 'rendimiento'}
              className={vista === 'rendimiento' ? 'activo' : ''}
              onClick={() => setVista('rendimiento')}
            >
              ¿Cuál me deja más?
            </button>
          </div>
        </>
      )}

      {error && <p className="error">{error}</p>}
      {cargando && <p className="ayuda">Cargando…</p>}

      {!cargando && recetas.length === 0 && (
        <div className="vacio">
          <p>Todavía no tenés recetas.</p>
          <p className="ayuda">
            Primero cargá tus <Link to="/ingredientes">ingredientes</Link> y después creá tu
            primera receta.
          </p>
        </div>
      )}

      {vista === 'rendimiento' && (
        <section className="tarjeta">
          <p className="ayuda">
            Los números son de la <strong>tanda entera</strong>, que es como se cocina. Probá con{' '}
            <strong>“Ganancia por hora”</strong>: una receta puede dejarte más por tanda y aun así
            convenirte menos, porque te lleva el triple de tiempo.
          </p>

          <div className="fila envolver">
            {ordenesDisponibles.map((o) => (
              <button
                key={o.clave}
                className={`chip chico ${orden === o.clave ? 'activo' : ''}`}
                onClick={() => setOrden(o.clave)}
              >
                {o.etiqueta}
              </button>
            ))}
          </div>

          {ordenadas.length === 0 ? (
            <p className="ayuda">
              Ninguna receta tiene precio de venta cargado todavía, así que no hay nada que
              comparar.
            </p>
          ) : (
            <ol className="lista-ranking">
              {ordenadas.map((f, i) => (
                <li key={f.receta.id}>
                  <span className="ranking-puesto">{i + 1}</span>
                  <Link to={`/recetas/${f.receta.id}`} className="ranking-datos">
                    <strong>{f.receta.titulo}</strong>
                    {/* La línea de abajo habla de la TANDA, que es la unidad
                        en la que se cocina: cuánto sale hacerla entera y
                        cuántas ventas salen de ahí. */}
                    <small className="ayuda">
                      la tanda sale {money(f.calculo.costoTotal)} · salen{' '}
                      {num(f.calculo.ventasPosibles, 0)} ventas de{' '}
                      {money(f.calculo.precioPorVenta)}
                    </small>
                    {f.horas > 0 && (
                      <small className="ayuda">≈ {num(f.horas, 1)} h de trabajo (estimado)</small>
                    )}
                  </Link>
                  <span className="ranking-valor">
                    <strong className={f.gananciaVenta >= 0 ? 'bueno' : 'malo'}>
                      {orden === 'margen'
                        ? pct(f.margen)
                        : orden === 'gananciaTanda'
                          ? money(f.gananciaTanda)
                          : orden === 'gananciaHora'
                            ? f.gananciaHora == null ? '—' : `${money(f.gananciaHora)}/h`
                            : orden === 'costoUnidad'
                              ? money(f.costoUnidad)
                              : money(f.gananciaVenta)}
                    </strong>
                    <small>{ORDENES.find((o) => o.clave === orden)?.ayuda}</small>
                  </span>
                </li>
              ))}
            </ol>
          )}

          {ranking.sinPrecio.length > 0 && (
            <p className="ayuda">
              Sin precio de venta y por eso fuera de la comparación:{' '}
              {ranking.sinPrecio.map((f) => f.receta.titulo).join(', ')}.
            </p>
          )}

          {!ranking.hayHoras && (
            <p className="ayuda">
              Para ver cuánto te deja por hora, agregá <strong>“Mi tiempo”</strong> en los otros
              costos de tus recetas.
            </p>
          )}
        </section>
      )}

      <div className="grilla-recetas" hidden={vista !== 'lista'}>
        {recetas.map((r) => {
          const c = calcularReceta(r, catalogo)
          return (
            <Link key={r.id} to={`/recetas/${r.id}`} className="tarjeta receta-card">
              {r.imagenUrl ? (
                <img src={r.imagenUrl} alt="" className="receta-thumb" />
              ) : (
                <div className="receta-thumb placeholder" aria-hidden="true">
                  <IconoReceta receta={r} tamano={34} />
                </div>
              )}
              <div className="receta-info">
                <strong>{r.titulo}</strong>
                <small className="ayuda">
                  {num(r.unidadesProducidas, 0)} unidades · costo {money(c.costoTotal)}
                </small>
                {c.ventasPosibles > 0 && (
                  <small className={c.gananciaTotal < 0 ? 'malo' : 'bueno'}>
                    Ganancia total: {money(c.gananciaTotal)}
                  </small>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
