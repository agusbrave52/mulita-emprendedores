// ============================================================
//  ¿ME CONVIENE EL PAQUETE GRANDE?
//
//  En la góndola están el paquete de 1 kg y el de 5 kg, y el
//  de 5 kg parece más caro porque cuesta más plata. La única
//  forma de saberlo es dividir precio entre cantidad, parada
//  ahí, con el changuito en el medio.
//
//  Ojo con la respuesta fácil: el paquete grande NO siempre
//  conviene. Por eso la pantalla muestra los números de las dos
//  opciones y no solo un cartel diciendo cuál ganó.
// ============================================================

import { useMemo, useState } from 'react'
import { compararPresentaciones } from '../lib/analisis.js'
import { UNIDADES, tipoDeUnidad, unidadBase, unidadesCompatibles } from '../lib/unidades.js'
import { moneyFino, num, pct } from '../lib/formato.js'
import Icono from './Icono.jsx'

const ETIQUETA_CORTA = { g: 'g', kg: 'kg', ml: 'ml', l: 'l', unidad: 'unidades' }

const vacia = (unidad) => ({ etiqueta: '', cantidad: '', unidad, precio: '' })

export default function ModalComparar({ ingrediente = null, lista = [], onCerrar }) {
  // Si se abre desde un ingrediente, la primera opción viene cargada
  // con lo que ya compra hoy: así solo tiene que escribir la otra.
  const unidadInicial = ingrediente?.unidad ?? 'g'
  const [opciones, setOpciones] = useState(() => [
    ingrediente
      ? {
          etiqueta: 'El que comprás hoy',
          cantidad: ingrediente.cantidad,
          unidad: ingrediente.unidad,
          precio: ingrediente.precio,
        }
      : vacia(unidadInicial),
    vacia(unidadInicial),
  ])

  const resultado = useMemo(() => compararPresentaciones(opciones), [opciones])
  const base = unidadBase(opciones[0]?.unidad ?? 'g')

  // Solo dejamos comparar peso con peso y volumen con volumen:
  // no se puede decir si un litro conviene más que un kilo.
  const permitidas = unidadesCompatibles(opciones[0]?.unidad ?? 'g')
  const listaUnidades = permitidas.length > 0 ? permitidas : UNIDADES

  function cambiar(i, cambios) {
    setOpciones((o) => o.map((x, j) => (j === i ? { ...x, ...cambios } : x)))
  }

  function agregar() {
    setOpciones((o) => [...o, vacia(o[0]?.unidad ?? 'g')])
  }

  /**
   * Trae un ingrediente ya cargado a una de las opciones.
   * Escribir de nuevo lo que ya está en la app es trabajo al pedo, y
   * además invita a equivocarse tipeando el precio.
   */
  function traerDeMiLista(i, id) {
    const ing = lista.find((x) => x.id === id)
    if (!ing) return
    cambiar(i, {
      etiqueta: ing.marca ? `${ing.nombre} (${ing.marca})` : ing.nombre,
      cantidad: ing.cantidad,
      unidad: ing.unidad,
      precio: ing.precio,
    })
  }

  // Solo ofrecemos los que se pueden comparar con lo que ya hay puesto:
  // no tiene sentido medir un litro contra un kilo.
  const tipoActual = tipoDeUnidad(opciones[0]?.unidad ?? 'g')
  const compatibles = lista.filter((x) => tipoDeUnidad(x.unidad) === tipoActual)

  function quitar(i) {
    setOpciones((o) => (o.length <= 2 ? o : o.filter((_, j) => j !== i)))
  }

  return (
    <div className="modal-fondo">
      <div className="modal" role="dialog" aria-modal="true" aria-label="Comparar presentaciones">
        <header className="modal-cabecera">
          <h2>¿Cuál conviene?</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          <p className="ayuda">
            Cargá las presentaciones que ves en la góndola —o traé una de tus ingredientes— y te
            digo cuál sale menos por {base}.
          </p>

          {opciones.map((o, i) => {
            const dato = resultado.opciones.find((x) => x.indice === i)
            return (
              <div key={i} className={`opcion-comparar ${dato?.esMejor ? 'gana' : ''}`}>
                {compatibles.length > 0 && (
                  <select
                    className="input"
                    value=""
                    aria-label={`Traer un ingrediente tuyo a la opción ${i + 1}`}
                    onChange={(e) => {
                      traerDeMiLista(i, e.target.value)
                      e.target.value = ''
                    }}
                  >
                    <option value="">— Traer uno de mis ingredientes —</option>
                    {compatibles.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre} · {x.cantidad} {x.unidad} · ${x.precio}
                      </option>
                    ))}
                  </select>
                )}

                <div className="fila entre">
                  <input
                    className="input"
                    value={o.etiqueta}
                    onChange={(e) => cambiar(i, { etiqueta: e.target.value })}
                    placeholder={`Opción ${i + 1}`}
                    maxLength={40}
                    aria-label={`Nombre de la opción ${i + 1}`}
                  />
                  {opciones.length > 2 && (
                    <button className="btn-icono" onClick={() => quitar(i)} aria-label="Quitar">
                      <Icono nombre="cerrar" tamano={16} />
                    </button>
                  )}
                </div>

                <div className="fila-comparar">
                  <label className="campo">
                    <span>Cantidad</span>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={o.cantidad}
                      onChange={(e) => cambiar(i, { cantidad: e.target.value })}
                      placeholder="1000"
                    />
                  </label>
                  <label className="campo">
                    <span>Unidad</span>
                    <select
                      className="input"
                      value={o.unidad}
                      onChange={(e) => cambiar(i, { unidad: e.target.value })}
                    >
                      {/* Etiqueta corta: "gramos (g)" no entra en la
                          columna a 420px y se ve cortado como "gramos (". */}
                      {listaUnidades.map((u) => (
                        <option key={u.valor} value={u.valor}>{ETIQUETA_CORTA[u.valor] ?? u.valor}</option>
                      ))}
                    </select>
                  </label>
                  <label className="campo">
                    <span>Precio</span>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      inputMode="decimal"
                      value={o.precio}
                      onChange={(e) => cambiar(i, { precio: e.target.value })}
                      placeholder="62"
                    />
                  </label>
                </div>

                {dato && (
                  <div className="resultado-opcion">
                    <span>
                      <strong>{moneyFino(dato.porUnidad)}</strong> por {base}
                    </span>
                    {dato.esMejor && <span className="etiqueta-gana">La más barata</span>}
                    {!dato.esMejor && dato.sobreprecioPct > 0.5 && (
                      <span className="malo">+{pct(dato.sobreprecioPct)} más cara</span>
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {opciones.length < 4 && (
            <button className="btn-texto" onClick={agregar}>
              <Icono nombre="mas" tamano={16} />
              Agregar otra presentación
            </button>
          )}

          {resultado.opciones.length < 2 && (
            <p className="ayuda">Completá al menos dos opciones con cantidad y precio.</p>
          )}

          {resultado.mejor && (
            <p className="nota-buena">
              <Icono nombre="check" tamano={16} />
              <span>
                Conviene <strong>{resultado.mejor.etiqueta || `la opción de ${num(resultado.mejor.cantidad)} ${resultado.mejor.unidad}`}</strong>.
                Comprando así pagás <strong>{pct(resultado.ahorroPct)}</strong> menos por {base} que
                con la más cara de la lista.
              </span>
            </p>
          )}

          {resultado.hayEmpate && (
            <p className="ayuda">
              Están prácticamente iguales por {base}. Llevá el que te sirva: si el grande te va a
              quedar meses abierto, el chico es mejor negocio aunque la cuenta dé lo mismo.
            </p>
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
