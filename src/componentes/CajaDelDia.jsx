// ============================================================
//  MI CAJA — el cierre del día
//
//  Una sola pregunta: "de todo lo que entró, ¿cuánto es MÍO?"
//
//  ---------------------------------------------------------
//  POR QUÉ LA BARRA
//
//  Los cuatro números sueltos no dicen nada. Puestos como una
//  barra de proporciones se ve de un vistazo lo único que
//  importa: qué tan finita es la franja verde comparada con la
//  plata que hay que devolver al almacén.
//
//  Los colores están validados para daltonismo (ΔE ≥ 8 entre
//  pares vecinos, en claro y en oscuro) — pero además cada
//  franja tiene su nombre y su monto escritos abajo, así que el
//  color nunca es la única señal. Ver docs/18-CIERRE-DEL-DIA.md
// ============================================================

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PERIODOS, cerrarCaja, hoyISO, mejorYPeorDia, porDia, rangoDePeriodo } from '../lib/caja.js'
import { ETIQUETA_ESTADO, esVentaSuelta, itemsDe, resumenItems } from '../data/pedidos.js'
import { fechaCorta, money, num, pct } from '../lib/formato.js'
import Icono from './Icono.jsx'

// El orden es el de la resta, y no se toca: primero lo que no es tuyo.
const PARTES = [
  {
    clave: 'reponer',
    etiqueta: 'Reponer mercadería',
    ayuda: 'La harina, la manteca, el queso. Hay que volver a comprarlo.',
  },
  {
    clave: 'gastos',
    etiqueta: 'Gas, luz, packaging',
    ayuda: 'Se paga y se va.',
  },
  {
    clave: 'trabajo',
    etiqueta: 'Tu trabajo',
    ayuda: 'El pago de tus horas. Esto sí es tuyo.',
  },
  {
    clave: 'ganancia',
    etiqueta: 'Ganancia',
    ayuda: 'Lo que quedó además de pagarte a vos.',
  },
]

export default function CajaDelDia({ pedidos = [], recetas = [], catalogo = {}, onAbrir }) {
  const [periodo, setPeriodo] = useState('hoy')
  const [verRegistro, setVerRegistro] = useState(false)

  const hoy = useMemo(() => hoyISO(), [])
  const rango = useMemo(() => rangoDePeriodo(periodo, hoy), [periodo, hoy])

  const cierre = useMemo(
    () => cerrarCaja(pedidos, recetas, catalogo, rango),
    [pedidos, recetas, catalogo, rango]
  )
  const dias = useMemo(
    () => porDia(pedidos, recetas, catalogo, rango),
    [pedidos, recetas, catalogo, rango]
  )
  const comparacion = useMemo(() => mejorYPeorDia(dias), [dias])

  const etiquetaPeriodo = PERIODOS.find((p) => p.clave === periodo)?.etiqueta ?? ''

  if (pedidos.length === 0) {
    return (
      <div className="vacio vacio-inicio">
        <Icono nombre="dinero" tamano={40} />
        <p><strong>Todavía no hay nada que cerrar</strong></p>
        <p className="ayuda">
          Anotá un pedido o una venta y acá te digo cuánto de esa plata es tuya de verdad, y
          cuánta tenés que apartar para reponer lo que usaste.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="fila envolver periodos">
        {PERIODOS.map((p) => (
          <button
            key={p.clave}
            className={`chip chico ${periodo === p.clave ? 'activo' : ''}`}
            onClick={() => setPeriodo(p.clave)}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>

      {cierre.cantidad === 0 ? (
        <section className="tarjeta">
          <p className="vacio">
            {periodo === 'hoy'
              ? 'Hoy todavía no entregaste nada.'
              : `No hay ventas entregadas en ${etiquetaPeriodo.toLowerCase()}.`}
          </p>
          <p className="ayuda">
            Los pedidos <strong>pendientes</strong> no entran acá: todavía no gastaste la
            mercadería ni cobraste nada. Aparecen apenas los pasás a entregado.
          </p>
        </section>
      ) : (
        <>
          {/* ---------- El número grande ---------- */}
          <section className="tarjeta caja-cabecera">
            <small className="ayuda">
              {etiquetaPeriodo} · {num(cierre.cantidad, 0)} venta
              {cierre.cantidad === 1 ? '' : 's'}
            </small>
            <div className="caja-vendido">
              <span>Vendiste</span>
              <strong>{money(cierre.vendido)}</strong>
            </div>

            <Reparto cierre={cierre} />

            <div className="caja-final">
              <div>
                <small>De eso es tuyo</small>
                <strong className={cierre.ganancia < 0 ? 'malo' : 'bueno'}>
                  {money(cierre.ganancia + cierre.trabajo)}
                </strong>
              </div>
              <p className="ayuda">
                {cierre.trabajo > 0 ? (
                  <>
                    {money(cierre.trabajo)} es el pago de tus horas y{' '}
                    <strong>{money(cierre.ganancia)}</strong> es la ganancia que quedó{' '}
                    <em>además</em> de eso.
                  </>
                ) : (
                  <>
                    No cargaste tu tiempo en las recetas, así que este número incluye el pago de
                    tus horas. Agregá “Mi tiempo” como costo y te lo separo.
                  </>
                )}
              </p>
            </div>
          </section>

          {/* ---------- Advertencias, si hacen falta ---------- */}
          {cierre.hayProductosSinReceta && (
            <p className="nota-cuidado">
              <Icono nombre="alerta" tamano={16} />
              <span>
                <strong>{money(cierre.sinReceta)}</strong> de lo vendido salió de productos
                escritos a mano, sin receta. De esos no sé el costo, así que{' '}
                <strong>no están sumados en la ganancia</strong> — la de verdad es mayor. Cargá
                la receta y el número se acomoda solo.
              </span>
            </p>
          )}

          {cierre.deben > 0 && (
            <p className="nota-cuidado">
              <Icono nombre="alerta" tamano={16} />
              <span>
                Cobraste <strong>{money(cierre.cobrado)}</strong> de los {money(cierre.vendido)}.
                Te quedan debiendo <strong>{money(cierre.deben)}</strong>: la mercadería ya se
                fue igual.
              </span>
            </p>
          )}

          {/* ---------- El registro, día por día ---------- */}
          {dias.length > 1 && (
            <section className="tarjeta">
              <div className="fila entre">
                <h2>Día por día</h2>
                <button className="btn-texto" onClick={() => setVerRegistro((v) => !v)}>
                  {verRegistro ? 'Ocultar' : `Ver los ${dias.length} días`}
                </button>
              </div>

              {comparacion && (
                <p className="ayuda">
                  El mejor fue el <strong>{fechaCorta(comparacion.mejor.dia)}</strong> con{' '}
                  {money(comparacion.mejor.ganancia)} de ganancia; el más flojo, el{' '}
                  {fechaCorta(comparacion.peor.dia)} con {money(comparacion.peor.ganancia)}.
                </p>
              )}

              {verRegistro && (
                <div className="tabla-scroll">
                  <table className="tabla">
                    <thead>
                      <tr>
                        <th>Día</th>
                        <th className="der">Vendido</th>
                        <th className="der">Reponer</th>
                        <th className="der">Ganancia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dias.map((d) => (
                        <tr key={d.dia}>
                          <td>{fechaCorta(d.dia)}</td>
                          <td className="der">{money(d.vendido)}</td>
                          <td className="der">{money(d.reponer)}</td>
                          <td className={`der ${d.ganancia < 0 ? 'malo' : 'bueno'}`}>
                            {money(d.ganancia)}
                          </td>
                        </tr>
                      ))}
                      <tr className="fila-total">
                        <td>Total</td>
                        <td className="der">{money(cierre.vendido)}</td>
                        <td className="der">{money(cierre.reponer)}</td>
                        <td className="der">{money(cierre.ganancia)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* ---------- Qué se vendió ---------- */}
          <section className="tarjeta">
            <h2>Lo que se vendió</h2>
            <ul className="lista-pedidos">
              {cierre.lineas.map(({ pedido, vendido, ganancia, sinReceta }) => (
                <li key={pedido.id} className="pedido">
                  {/* Se abre el mismo formulario con el que se anotó: ahí
                      se corrige un monto mal escrito o se borra. Una
                      venta rápida se anota apurada, en el mostrador, así
                      que equivocarse es lo normal y tiene que haber
                      forma de deshacerlo. */}
                  <button
                    className="pedido-datos"
                    onClick={() => onAbrir?.(pedido)}
                    disabled={!onAbrir}
                  >
                    <strong>
                      {esVentaSuelta(pedido) ? 'Venta suelta' : pedido.cliente}
                      {esVentaSuelta(pedido) && <span className="etiqueta-tipo">venta</span>}
                    </strong>
                    <small>{resumenItems(itemsDe(pedido))}</small>
                    <small className="ayuda">
                      {fechaCorta(pedido.fechaEntrega)} · {ETIQUETA_ESTADO[pedido.estado]}
                    </small>
                  </button>
                  <div className="pedido-derecha">
                    <strong>{money(vendido)}</strong>
                    {sinReceta > 0 ? (
                      <span className="etiqueta-saldo ok">sin costo</span>
                    ) : (
                      <small className={ganancia < 0 ? 'malo' : 'bueno'}>
                        {ganancia < 0 ? '−' : '+'}
                        {money(Math.abs(ganancia))}
                      </small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {onAbrir && (
              <p className="ayuda">
                Tocá cualquiera para corregirla o borrarla.
              </p>
            )}
          </section>

          {recetas.length === 0 && (
            <p className="ayuda">
              Cargá tus <Link to="/recetas">recetas</Link> con sus ingredientes para que pueda
              calcular cuánto de lo que vendés es ganancia y cuánto hay que reponer.
            </p>
          )}
        </>
      )}
    </>
  )
}

/**
 * La barra de proporciones más su lista de nombres y montos.
 *
 * La lista NO es decorativa: es la que hace que el color no sea la
 * única forma de leer la barra, y la que da el número exacto que la
 * barra solo insinúa.
 */
function Reparto({ cierre }) {
  const base = cierre.vendido > 0 ? cierre.vendido : 0

  // Una ganancia negativa no se puede dibujar como franja: la barra
  // mide partes de un todo, y una parte negativa no existe. En ese
  // caso la barra se llena con los costos y el aviso lo da el texto.
  const partes = PARTES.map((p) => ({
    ...p,
    monto: cierre[p.clave] ?? 0,
    ancho: base > 0 ? (Math.max(0, cierre[p.clave] ?? 0) / base) * 100 : 0,
  }))

  return (
    <div className="reparto">
      <div
        className="barra-reparto"
        role="img"
        aria-label={partes
          .map((p) => `${p.etiqueta}: ${money(p.monto)}`)
          .join('. ')}
      >
        {partes.map((p) =>
          p.ancho <= 0 ? null : (
            <span
              key={p.clave}
              className={`franja franja-${p.clave}`}
              style={{ width: `${p.ancho}%` }}
            />
          )
        )}
      </div>

      <ul className="lista-reparto">
        {partes.map((p) => (
          <li key={p.clave} className={p.clave === 'ganancia' ? 'destacada' : ''}>
            <span className={`punto punto-${p.clave}`} aria-hidden="true" />
            <span className="reparto-nombre">
              <span className="reparto-titulo">{p.etiqueta}</span>
              <small className="ayuda">{p.ayuda}</small>
            </span>
            <span className="reparto-monto">
              {p.clave === 'ganancia' ? '' : '−'}
              {money(Math.abs(p.monto))}
              {base > 0 && <small className="ayuda"> {pct((p.monto / base) * 100)}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
