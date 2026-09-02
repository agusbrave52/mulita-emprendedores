// ============================================================
//  COMPARTIR EL COSTEO
//
//  Dos textos MUY distintos según a quién le mandes:
//
//   · Cliente → producto, cantidad y precio. NADA de costos.
//   · Para mí → todo, para guardarlo o pasárselo a un socio.
//
//  La separación no es un detalle de diseño: mandarle a un
//  cliente la planilla con tu costo y tu margen es un error
//  que no se puede deshacer. Por eso arranca en "cliente" y
//  el otro modo avisa.
//
//  ---------------------------------------------------------
//  POR QUÉ EL PRESUPUESTO SÍ FUNCIONA EN LAS COPIAS
//
//  Una copia no se puede compartir COMO RECETA: los
//  ingredientes y los pasos son de quien los escribió.
//  Pero el presupuesto no es la receta: es vos diciéndole a
//  un cliente qué producto hacés y a cuánto se lo vendés.
//  Aprender a hacer scones con la receta de otra persona y
//  después venderlos es exactamente para lo que sirve la app.
//
//  Lo que sí cuidamos son las PALABRAS ajenas:
//   · el crédito "(copia de Ana)" no viaja al cliente —de
//     quién es la receta es asunto tuyo, no suyo—;
//   · la descripción que escribió el autor NO se copia sola
//     en una copia. Si querés poner algo, lo escribís vos.
//
//  Y el nombre del producto es editable siempre, incluso en
//  tus propias recetas: adentro la llamás "Scones v3" y al
//  cliente le decís "Scones de queso caseros".
// ============================================================

import { useMemo, useState } from 'react'
import { fecha, money, num, pct } from '../lib/formato.js'
import { tituloSinMarcaDeCopia } from '../lib/titulos.js'
import Icono from './Icono.jsx'

const CLIENTE = 'cliente'
const MIO = 'mio'

const VALIDECES = [
  { dias: 0, etiqueta: 'Sin vencimiento' },
  { dias: 7, etiqueta: '7 días' },
  { dias: 15, etiqueta: '15 días' },
  { dias: 30, etiqueta: '30 días' },
]

/** El texto del presupuesto para un cliente. Sin costos, sin márgenes. */
function textoCliente({ producto, nota, c, cantidadVentas, diasValidez }) {
  const l = []
  l.push(`*${producto}*`)
  if (nota.trim()) l.push(nota.trim())
  l.push('')

  if (c.cantidadPorVenta > 0 && c.precioPorVenta > 0) {
    const unidades = c.cantidadPorVenta === 1 ? 'unidad' : `${num(c.cantidadPorVenta, 0)} unidades`
    l.push(`${unidades}: ${money(c.precioPorVenta)}`)
    if (cantidadVentas > 1) {
      l.push(
        `${num(cantidadVentas, 0)} × ${money(c.precioPorVenta)} = *${money(
          c.precioPorVenta * cantidadVentas
        )}*`
      )
      l.push(`Son ${num(c.cantidadPorVenta * cantidadVentas, 0)} unidades en total.`)
    }
  } else if (c.unidadesProducidas > 0) {
    l.push(`Rinde ${num(c.unidadesProducidas, 0)} unidades.`)
  }

  // En un país con inflación, un presupuesto sin fecha es una trampa
  // para uno mismo: te lo aceptan tres meses después al precio viejo.
  if (diasValidez > 0) {
    const hasta = new Date(Date.now() + diasValidez * 86400000)
    l.push('')
    l.push(`Precio válido hasta el ${fecha(hasta)}.`)
  }

  return l.join('\n')
}

/** El resumen completo, para uso propio. */
function textoMio(titulo, c) {
  const l = []
  l.push(`*${titulo}* — costeo`)
  l.push('')
  l.push(`Rinde: ${num(c.unidadesProducidas, 0)} unidades`)
  l.push(`Ingredientes: ${money(c.costoIngredientes)}`)
  if (c.costoOtros > 0) l.push(`Otros costos: ${money(c.costoOtros)}`)
  l.push(`Costo total: ${money(c.costoTotal)}`)
  l.push(`Costo por unidad: ${money(c.costoPorUnidad)}`)

  if (c.precioPorVenta > 0) {
    l.push('')
    l.push(`Se vende de a ${num(c.cantidadPorVenta, 0)} a ${money(c.precioPorVenta)}`)
    l.push(`Costo de cada venta: ${money(c.costoPorVenta)}`)
    l.push(
      `Ganás ${money(c.gananciaPorVenta)} por venta (${pct(c.porcentajeSobreCosto)} sobre el costo)`
    )
    l.push(`Si vendés las ${num(c.ventasPosibles, 0)}: ${money(c.gananciaTotal)}`)
    if (c.sobrantes > 0) l.push(`Te sobran ${num(c.sobrantes, 0)} unidades sueltas.`)
  }

  l.push('')
  l.push('Calculado con Mulita Emprendedores')
  return l.join('\n')
}

export default function ModalCompartirCosteo({ receta, calculo, esCopia = false, onCerrar }) {
  const [modo, setModo] = useState(CLIENTE)
  const [cantidadVentas, setCantidadVentas] = useState(1)
  const [diasValidez, setDiasValidez] = useState(0)
  const [copiado, setCopiado] = useState(false)
  const [error, setError] = useState('')

  // El nombre para el cliente arranca sin el "(copia de Ana)".
  const [producto, setProducto] = useState(() => tituloSinMarcaDeCopia(receta.titulo))

  // La descripción la escribió el autor: en una copia no se manda sola.
  const [nota, setNota] = useState(() => (esCopia ? '' : receta.descripcion ?? ''))

  const texto = useMemo(
    () =>
      modo === CLIENTE
        ? textoCliente({
            producto: producto.trim() || 'Producto',
            nota,
            c: calculo,
            cantidadVentas,
            diasValidez,
          })
        : textoMio(receta.titulo, calculo),
    [modo, producto, nota, calculo, cantidadVentas, diasValidez, receta.titulo]
  )

  async function compartir() {
    setError('')
    // navigator.share abre el menú del celular: WhatsApp, mail, notas…
    // En computadora casi nunca existe, por eso el respaldo de abajo.
    if (navigator.share) {
      try {
        await navigator.share({ text: texto })
        return
      } catch (e) {
        if (e?.name === 'AbortError') return // la persona canceló, no es un error
      }
    }
    abrirWhatsapp()
  }

  function abrirWhatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      setError('No pude copiar solo. Seleccioná el texto de arriba y copialo a mano.')
    }
  }

  return (
    <div className="modal-fondo">
      <div className="modal" role="dialog" aria-modal="true" aria-label="Pasar presupuesto">
        <header className="modal-cabecera">
          <h2>Pasar presupuesto</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          <div className="segmentado" role="tablist">
            <button
              role="tab"
              aria-selected={modo === CLIENTE}
              className={modo === CLIENTE ? 'activo' : ''}
              onClick={() => setModo(CLIENTE)}
            >
              Para un cliente
            </button>
            <button
              role="tab"
              aria-selected={modo === MIO}
              className={modo === MIO ? 'activo' : ''}
              onClick={() => setModo(MIO)}
            >
              Para mí
            </button>
          </div>

          {modo === CLIENTE ? (
            <>
              <p className="ayuda">
                Solo el producto y el precio. <strong>No incluye tus costos ni tu ganancia.</strong>
              </p>

              <label className="campo">
                <span>¿Cómo le decís al producto?</span>
                <input
                  className="input"
                  value={producto}
                  onChange={(e) => setProducto(e.target.value)}
                  maxLength={80}
                  placeholder="Scones de queso"
                />
              </label>

              {esCopia && (
                <p className="ayuda">
                  Como es una copia, va sin el crédito y sin la descripción de quien la escribió.
                  El producto lo hacés vos: ponele el nombre con el que lo vendés.
                </p>
              )}

              <label className="campo">
                <span>Nota para el cliente <em>(opcional)</em></span>
                <textarea
                  className="input"
                  rows={2}
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  maxLength={300}
                  placeholder="Sin conservantes · Se entrega el viernes"
                />
              </label>

              {calculo.precioPorVenta > 0 ? (
                <>
                  <label className="campo">
                    <span>¿Cuántas te pidieron?</span>
                    <input
                      className="input"
                      type="number"
                      min="1"
                      inputMode="numeric"
                      value={cantidadVentas || ''}
                      onChange={(e) => setCantidadVentas(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </label>

                  <div className="campo">
                    <span>El precio vale por</span>
                    <div className="fila envolver">
                      {VALIDECES.map((v) => (
                        <button
                          key={v.dias}
                          type="button"
                          className={`chip chico ${diasValidez === v.dias ? 'activo' : ''}`}
                          onClick={() => setDiasValidez(v.dias)}
                        >
                          {v.etiqueta}
                        </button>
                      ))}
                    </div>
                    <small className="ayuda">
                      Con los precios moviéndose, un presupuesto sin fecha te lo pueden aceptar
                      meses después al valor viejo.
                    </small>
                  </div>
                </>
              ) : (
                <p className="ayuda">
                  Esta receta no tiene precio de venta cargado, así que el presupuesto sale sin
                  precio. Editala para agregarlo.
                </p>
              )}
            </>
          ) : (
            <p className="nota-cuidado">
              <Icono nombre="alerta" tamano={16} />
              <span>
                Este texto lleva <strong>tus costos y tu margen</strong>. Es para vos o para un
                socio, no para un cliente.
              </span>
            </p>
          )}

          <div className="vista-previa">
            <pre>{texto}</pre>
          </div>

          {error && <p className="error">{error}</p>}
        </div>

        <footer className="modal-pie">
          <button className="btn-texto" onClick={copiar}>
            <Icono nombre={copiado ? 'check' : 'link'} tamano={16} />
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
          <div className="fila" style={{ marginLeft: 'auto' }}>
            <button className="btn secundario" onClick={abrirWhatsapp}>
              WhatsApp
            </button>
            <button className="btn" onClick={compartir}>
              <Icono nombre="compartir" tamano={18} />
              Compartir
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
