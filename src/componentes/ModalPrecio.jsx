// ============================================================
//  ¿A CUÁNTO LO VENDO?
//
//  El camino inverso: en vez de poner un precio y ver cuánto
//  gana, dice cuánto quiere ganar y la app despeja el precio.
//
//  ---------------------------------------------------------
//  LOS DOS SENTIDOS DE "50%" ESTÁN LOS DOS A LA VISTA
//
//  Es la decisión de diseño del modal. "Le quiero sacar un 50%"
//  significa cobrar $150 o cobrar $200 según qué quiso decir, y
//  no hay forma de que la app adivine cuál. Poner un selector y
//  esconder la otra respuesta sería elegir por ella y que se
//  entere tarde. Están las dos, la elegida grande y la otra
//  abajo en chico, para que la diferencia se vea sola.
// ============================================================

import { useState } from 'react'
import {
  ATAJOS_PORCENTAJE,
  BASES,
  SOBRE_COSTO,
  SOBRE_VENTA,
  precioPorUnidad,
  sugerirPrecio,
} from '../lib/precio.js'
import { money, num, pct } from '../lib/formato.js'
import Icono from './Icono.jsx'

export default function ModalPrecio({ calculo, titulo = '', onUsarPrecio, onCerrar }) {
  const [porcentaje, setPorcentaje] = useState('50')
  const [base, setBase] = useState(SOBRE_COSTO)

  const costo = calculo?.costoPorVenta ?? 0
  const s = sugerirPrecio(costo, porcentaje, base)
  const otra = sugerirPrecio(costo, porcentaje, base === SOBRE_COSTO ? SOBRE_VENTA : SOBRE_COSTO)
  const cantidadPorVenta = calculo?.cantidadPorVenta ?? 0
  const ventasPosibles = calculo?.ventasPosibles ?? 0

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="A cuánto lo vendo"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-cabecera">
          <h2>¿A cuánto lo vendo?</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          {costo <= 0 ? (
            <p className="aviso">
              Para calcular el precio necesito saber cuánto te cuesta.
              Completá los ingredientes, las <strong>unidades producidas</strong> y la{' '}
              <strong>cantidad por venta</strong>.
            </p>
          ) : (
            <>
              <div className="precio-costo">
                <span>
                  {titulo ? <strong>{titulo}</strong> : 'Cada venta'}
                  {cantidadPorVenta > 0 && (
                    <small className="ayuda"> · {num(cantidadPorVenta, 0)} por venta</small>
                  )}
                </span>
                <span>
                  te cuesta <strong>{money(costo)}</strong>
                </span>
              </div>

              <label className="campo">
                <span>Quiero ganarle</span>
                <div className="fila-porcentaje">
                  <input
                    className="input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={porcentaje}
                    onChange={(e) => setPorcentaje(e.target.value)}
                    aria-label="Porcentaje de ganancia"
                  />
                  <span className="signo-pct">%</span>
                </div>
              </label>

              <div className="fila envolver atajos-pct">
                {ATAJOS_PORCENTAJE.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip chico ${String(p) === String(porcentaje) ? 'activo' : ''}`}
                    onClick={() => setPorcentaje(String(p))}
                  >
                    {p}%
                  </button>
                ))}
              </div>

              {/* Los dos sentidos, uno al lado del otro y con el ejemplo
                  abajo. El ejemplo hace más que cualquier explicación. */}
              <div className="campo">
                <span>¿Ese porcentaje es…?</span>
                <div className="opciones-base">
                  {BASES.map((b) => (
                    <button
                      key={b.clave}
                      type="button"
                      className={`opcion-base ${base === b.clave ? 'activo' : ''}`}
                      onClick={() => setBase(b.clave)}
                      aria-pressed={base === b.clave}
                    >
                      <strong>{b.etiqueta}</strong>
                      <small>{b.ayuda}</small>
                    </button>
                  ))}
                </div>
                <small className="ayuda">
                  {BASES.find((b) => b.clave === base)?.ejemplo}
                </small>
              </div>

              {!s.posible ? (
                <p className="aviso">{s.motivo}</p>
              ) : (
                <>
                  {/* El número que importa: el de cartel, redondeado. */}
                  <div className="precio-sugerido">
                    <small>Cobrá</small>
                    <strong>{money(s.redondeado)}</strong>
                    <small className="ayuda">
                      la cuenta exacta da {money(s.exacto)}; redondeado para arriba a los{' '}
                      {money(s.paso)}
                    </small>
                  </div>

                  {cantidadPorVenta > 1 && (
                    <p className="ayuda centro">
                      Son {money(precioPorUnidad(s.redondeado, cantidadPorVenta))} cada{' '}
                      {num(cantidadPorVenta, 0) === '1' ? 'unidad' : 'unidad suelta'}.
                    </p>
                  )}

                  <div className="grilla-datos">
                    <Dato
                      etiqueta="Ganás en cada venta"
                      valor={money(s.conRedondeado.ganancia)}
                      tono="bueno"
                      destacado
                    />
                    {ventasPosibles > 0 && (
                      <Dato
                        etiqueta={`Por tanda (${num(ventasPosibles, 0)} ventas)`}
                        valor={money(s.conRedondeado.ganancia * ventasPosibles)}
                        tono="bueno"
                      />
                    )}
                    <Dato
                      etiqueta="Sobre el costo"
                      valor={pct(s.conRedondeado.sobreCosto)}
                    />
                    <Dato
                      etiqueta="Del precio es ganancia"
                      valor={pct(s.conRedondeado.sobreVenta)}
                    />
                  </div>

                  {/* La otra lectura del mismo número. Chica, pero ahí:
                      es la que evita el malentendido. */}
                  {otra.posible && otra.redondeado !== s.redondeado && (
                    <p className="nota-cuidado">
                      <Icono nombre="alerta" tamano={16} />
                      <span>
                        Ojo: si con “{porcentaje}%” querías decir{' '}
                        <strong>
                          {BASES.find((b) => b.clave !== base)?.etiqueta}
                        </strong>
                        , el precio sería <strong>{money(otra.redondeado)}</strong> y ganarías{' '}
                        {money(otra.conRedondeado.ganancia)} por venta.{' '}
                        <button
                          type="button"
                          className="btn-texto"
                          onClick={() => setBase(base === SOBRE_COSTO ? SOBRE_VENTA : SOBRE_COSTO)}
                        >
                          Usar ese
                        </button>
                      </span>
                    </p>
                  )}

                  {calculo?.precioPorVenta > 0 && (
                    <p className="ayuda">
                      Hoy lo tenés a <strong>{money(calculo.precioPorVenta)}</strong>.{' '}
                      {s.redondeado > calculo.precioPorVenta
                        ? `Habría que subirlo ${money(s.redondeado - calculo.precioPorVenta)}.`
                        : s.redondeado < calculo.precioPorVenta
                          ? `Ya estás cobrando ${money(calculo.precioPorVenta - s.redondeado)} más que eso.`
                          : 'Es justo lo que estás cobrando.'}
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <footer className="modal-pie">
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button type="button" className="btn secundario" onClick={onCerrar}>
              Cerrar
            </button>
            {onUsarPrecio && s.posible && (
              <button type="button" className="btn" onClick={() => onUsarPrecio(s.redondeado)}>
                Poner {money(s.redondeado)}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}

function Dato({ etiqueta, valor, destacado, tono }) {
  return (
    <div className={`dato ${destacado ? 'destacado' : ''} ${tono ?? ''}`}>
      <span className="dato-etiqueta">{etiqueta}</span>
      <span className="dato-valor">{valor}</span>
    </div>
  )
}
