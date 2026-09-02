// ============================================================
//  SIMULADOR: "me pidieron 30 y la receta rinde 12"
//
//  Muestra las cantidades escaladas y —lo más importante— el
//  costo real, que NO es una multiplicación simple: el gas del
//  horno se cobra por horneada, y la limpieza es la misma
//  hagas 12 o 40.
//
//  Es una SIMULACIÓN y lo decimos en la cara, no en letra chica.
// ============================================================

import { useMemo, useState } from 'react'
import {
  ETIQUETA_MODO,
  EXPLICACION_MODO,
  MODOS,
  modoSugerido,
  simularEscalado,
} from '../lib/escalado.js'
import { money, num } from '../lib/formato.js'
import Icono from './Icono.jsx'

export default function ModalEscalar({ receta, catalogo, onCerrar }) {
  const originales = Math.max(0, Number(receta?.unidadesProducidas) || 0)

  const [deseadas, setDeseadas] = useState(originales > 0 ? originales * 2 : 0)
  const [porTanda, setPorTanda] = useState(originales)
  const [modos, setModos] = useState(() => {
    const inicial = {}
    ;(receta?.otrosCostos ?? []).forEach((c, i) => {
      inicial[i] = modoSugerido(c.concepto)
    })
    return inicial
  })

  const sim = useMemo(
    () =>
      simularEscalado(receta, catalogo, {
        unidadesDeseadas: deseadas,
        unidadesPorTanda: porTanda,
        modos,
      }),
    [receta, catalogo, deseadas, porTanda, modos]
  )

  const { factor, tandas, resultado, original, avisos } = sim
  const hayFactor = factor > 0

  // La comparación que de verdad importa: ¿me conviene la tanda grande?
  const ahorroPorUnidad = original.costoPorUnidad - resultado.costoPorUnidad
  const convieneMas = hayFactor && factor > 1 && ahorroPorUnidad > 0.005

  if (originales <= 0) {
    return (
      <div className="modal-fondo">
        <div className="modal" role="dialog" aria-modal="true" aria-label="Simular otra cantidad">
          <header className="modal-cabecera">
            <h2>Simular otra cantidad</h2>
            <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
              <Icono nombre="cerrar" tamano={18} />
            </button>
          </header>
          <div className="modal-cuerpo">
            <p className="ayuda">
              Para simular necesito saber cuánto rinde la receta. Editala y completá
              “unidades que produce”.
            </p>
          </div>
          <footer className="modal-pie">
            <button className="btn" onClick={onCerrar} style={{ marginLeft: 'auto' }}>
              Entendido
            </button>
          </footer>
        </div>
      </div>
    )
  }

  return (
    <div className="modal-fondo">
      <div className="modal" role="dialog" aria-modal="true" aria-label="Simular otra cantidad">
        <header className="modal-cabecera">
          <h2>Simular otra cantidad</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          {/* ---------- Cuánto quiero ---------- */}
          <div className="escalar-entrada">
            <label className="campo">
              <span>¿Cuántas unidades necesitás?</span>
              <input
                className="input grande"
                type="number"
                min="1"
                inputMode="numeric"
                value={deseadas || ''}
                onChange={(e) => setDeseadas(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
            <div className="fila envolver">
              {[2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${deseadas === originales * m ? 'activo' : ''}`}
                  onClick={() => setDeseadas(originales * m)}
                >
                  ×{m} ({originales * m})
                </button>
              ))}
              <button
                type="button"
                className={`chip ${deseadas === Math.round(originales / 2) ? 'activo' : ''}`}
                onClick={() => setDeseadas(Math.round(originales / 2))}
              >
                La mitad ({Math.round(originales / 2)})
              </button>
            </div>
            <p className="ayuda">
              La receta rinde <strong>{num(originales, 0)}</strong>.
              {hayFactor && (
                <> Estás multiplicando por <strong>{num(factor, 2)}</strong>.</>
              )}
            </p>
          </div>

          {!hayFactor ? (
            <p className="ayuda">Poné cuántas unidades necesitás para ver la simulación.</p>
          ) : (
            <>
              {/* ---------- Ingredientes ---------- */}
              <section className="bloque-escalado">
                <h3>Vas a necesitar</h3>
                <ul className="lista-escalado">
                  {sim.escalada.ingredientes.map((l, i) => (
                    <li key={i}>
                      <span className="escalado-nombre">{l.nombre}</span>
                      <span className="escalado-cantidades">
                        <span className="antes">
                          {num(l.cantidadOriginal)} {l.unidad}
                        </span>
                        <Icono nombre="derecha" tamano={14} />
                        <strong>
                          {num(l.cantidad)} {l.unidad}
                        </strong>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* ---------- Horneadas ---------- */}
              <section className="bloque-escalado">
                <h3>Horneadas</h3>
                <label className="campo">
                  <span>¿Cuántas unidades te entran en una horneada?</span>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={porTanda || ''}
                    onChange={(e) => setPorTanda(Math.max(0, Number(e.target.value) || 0))}
                  />
                </label>
                <p className="ayuda">
                  Con {num(porTanda, 0)} por horneada,{' '}
                  {num(deseadas, 0)} unidades son{' '}
                  <strong>{tandas.tandasNuevas} horneada{tandas.tandasNuevas === 1 ? '' : 's'}</strong>
                  {tandas.tandasNuevas === tandas.tandasOriginales && factor > 1 && (
                    <> — la misma que antes, así que el gas no te cambia</>
                  )}
                  .
                </p>
              </section>

              {/* ---------- Otros costos y cómo escalan ---------- */}
              {sim.escalada.otrosCostos.length > 0 && (
                <section className="bloque-escalado">
                  <h3>Otros costos</h3>
                  <p className="ayuda">
                    No todos crecen igual. Revisá que cada uno esté bien:
                  </p>
                  <ul className="lista-modos">
                    {sim.escalada.otrosCostos.map((c, i) => (
                      <li key={i}>
                        <div className="modo-fila">
                          <span className="modo-concepto">{c.concepto || 'Sin nombre'}</span>
                          <span className="modo-montos">
                            <span className="antes">{money(c.montoOriginal)}</span>
                            <Icono nombre="derecha" tamano={14} />
                            <strong>{money(c.monto)}</strong>
                          </span>
                        </div>
                        <div className="fila envolver">
                          {MODOS.map((m) => (
                            <button
                              key={m}
                              type="button"
                              className={`chip chico ${c.modo === m ? 'activo' : ''}`}
                              onClick={() => setModos({ ...modos, [i]: m })}
                              title={EXPLICACION_MODO[m]}
                            >
                              {ETIQUETA_MODO[m]}
                            </button>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* ---------- La plata ---------- */}
              <section className="bloque-escalado bloque-plata">
                <h3>Lo que te cuesta</h3>
                <table className="tabla-comparar">
                  <thead>
                    <tr>
                      <th></th>
                      <th>Ahora ({num(originales, 0)})</th>
                      <th>Simulado ({num(deseadas, 0)})</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Costo total</td>
                      <td>{money(original.costoTotal)}</td>
                      <td><strong>{money(resultado.costoTotal)}</strong></td>
                    </tr>
                    <tr>
                      <td>Costo por unidad</td>
                      <td>{money(original.costoPorUnidad)}</td>
                      <td><strong>{money(resultado.costoPorUnidad)}</strong></td>
                    </tr>
                    {resultado.precioPorVenta > 0 && (
                      <>
                        <tr>
                          <td>Ventas que salen</td>
                          <td>{num(original.ventasPosibles, 0)}</td>
                          <td><strong>{num(resultado.ventasPosibles, 0)}</strong></td>
                        </tr>
                        <tr>
                          <td>Ganancia total</td>
                          <td className={original.gananciaTotal >= 0 ? 'bueno' : 'malo'}>
                            {original.gananciaTotal >= 0 ? '+' : '−'}
                            {money(Math.abs(original.gananciaTotal))}
                          </td>
                          <td className={resultado.gananciaTotal >= 0 ? 'bueno' : 'malo'}>
                            <strong>
                              {resultado.gananciaTotal >= 0 ? '+' : '−'}
                              {money(Math.abs(resultado.gananciaTotal))}
                            </strong>
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>

                {convieneMas && (
                  <p className="nota-buena">
                    <Icono nombre="check" tamano={16} />
                    <span>
                      Hacer la tanda grande te sale <strong>{money(ahorroPorUnidad)}</strong> menos
                      por unidad, porque los costos que no crecen se reparten entre más.
                    </span>
                  </p>
                )}
                {resultado.sobrantes > 0 && (
                  <p className="ayuda">
                    Te quedan {num(resultado.sobrantes, 0)} unidades sueltas que no completan
                    una venta.
                  </p>
                )}
              </section>

              {/* ---------- La verdad sobre esto ---------- */}
              <section className="bloque-escalado aviso-simulacion">
                <h3>
                  <Icono nombre="alerta" tamano={18} />
                  Esto es una simulación, no una receta probada
                </h3>
                <p>
                  Las cantidades están multiplicadas con el <strong>factor de conversión</strong>,
                  que es el método que se usa en cocina profesional. Pero{' '}
                  <strong>la plata escala mejor que la comida</strong>: los costos de arriba son
                  confiables, las cantidades son un punto de partida que vas a tener que ajustar
                  probando.
                </p>
                {avisos.length > 0 && (
                  <ul className="lista-avisos">
                    {avisos.map((a) => (
                      <li key={a.clave}>
                        <strong>{a.titulo}.</strong> {a.texto}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="ayuda">
                  Cuando encuentres el punto justo, guardala como una receta nueva con esa
                  cantidad: así queda probada y no tenés que volver a simular.
                </p>
              </section>
            </>
          )}
        </div>

        <footer className="modal-pie">
          <button className="btn" onClick={onCerrar} style={{ marginLeft: 'auto' }}>
            Listo
          </button>
        </footer>
      </div>
    </div>
  )
}
