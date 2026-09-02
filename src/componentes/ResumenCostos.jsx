// ============================================================
//  Muestra todos los números que devuelve calcularReceta().
//  Se usa igual en "editar receta" y en "ver receta".
// ============================================================

import { money, num, pct } from '../lib/formato.js'

export default function ResumenCostos({ r, onPrecio }) {
  if (!r) return null

  return (
    <div className="resumen">
      {r.faltanDatos && (
        <p className="aviso">
          Completá <strong>unidades producidas</strong> y <strong>cantidad por venta</strong> para
          ver la ganancia.
        </p>
      )}

      {r.hayIngredientesRotos && (
        <p className="aviso">
          Hay ingredientes que ya no existen en tu lista o usan una unidad incompatible.
          Revisalos: no se están sumando al costo.
        </p>
      )}

      {r.pierdePlata && (
        <p className="error">
          A este precio estás <strong>perdiendo plata</strong>. Deberías cobrar al menos{' '}
          {money(r.precioSugerido60)} para un 60% de ganancia.
        </p>
      )}

      {onPrecio && r.costoPorVenta > 0 && (
        <button className="btn secundario ancho" type="button" onClick={onPrecio}>
          ¿A cuánto lo vendo para ganarle un %?
        </button>
      )}

      <div className="grupo-costos">
        <h3>Costos</h3>
        <div className="grilla-datos">
          <Dato etiqueta="Costo total de la receta" valor={money(r.costoTotal)} destacado />
          <Dato etiqueta="Materia prima" valor={money(r.costoIngredientes)} />
          <Dato etiqueta="Gas, luz, packaging…" valor={money(r.costoGastos)} />
          {r.costoTiempo > 0 && <Dato etiqueta="Tu trabajo" valor={money(r.costoTiempo)} />}
          <Dato etiqueta="Costo por unidad producida" valor={money(r.costoPorUnidad)} />
          <Dato etiqueta="Unidades producidas" valor={num(r.unidadesProducidas, 0)} />
          <Dato etiqueta="Costo de cada venta" valor={money(r.costoPorVenta)} />
        </div>
        {r.costoOtros === 0 && (
          <p className="ayuda">
            No cargaste otros costos. Si no contás el gas, la luz, el packaging y tu tiempo,
            la ganancia que ves acá es más alta que la real.
          </p>
        )}
      </div>

      <div className="grupo-costos">
        <h3>Ventas</h3>
        <div className="grilla-datos">
          <Dato etiqueta="Unidades por venta" valor={num(r.cantidadPorVenta, 0)} />
          <Dato etiqueta="Ventas posibles" valor={num(r.ventasPosibles, 0)} destacado />
          <Dato etiqueta="Unidades sobrantes" valor={num(r.sobrantes, 0)} />
          <Dato etiqueta="Precio por venta" valor={money(r.precioPorVenta)} />
        </div>
      </div>

      <div className="grupo-costos">
        <h3>Ganancia</h3>
        <div className="grilla-datos">
          <Dato
            etiqueta={r.gananciaPorVenta < 0 ? 'Pérdida por venta' : 'Ganancia por venta'}
            valor={conSigno(r.gananciaPorVenta, money)}
            tono={r.gananciaPorVenta < 0 ? 'malo' : 'bueno'}
          />
          <Dato
            etiqueta={
              r.gananciaTotal < 0 ? 'Pérdida total (todo vendido)' : 'Ganancia total (todo vendido)'
            }
            valor={conSigno(r.gananciaTotal, money)}
            tono={r.gananciaTotal < 0 ? 'malo' : 'bueno'}
            destacado
          />
          <Dato etiqueta="Ingreso total" valor={money(r.ingresoTotal)} />
          <Dato
            etiqueta="% de ganancia sobre el costo"
            valor={conSigno(r.porcentajeSobreCosto, pct)}
            tono={r.porcentajeSobreCosto < 0 ? 'malo' : 'bueno'}
          />
          <Dato etiqueta="Margen sobre el precio" valor={pct(r.margenSobreVenta)} />
        </div>
        <p className="ayuda">
          <strong>% sobre el costo</strong>: cuánto le agregás encima de lo que te salió.{' '}
          <strong>Margen</strong>: qué parte de lo que cobrás es ganancia. El margen nunca puede
          pasar el 100%.
        </p>
      </div>

      {(r.lineas.length > 0 || r.otrosCostos.length > 0) && (
        <div className="grupo-costos">
          <h3>Detalle de costos</h3>
          <div className="tabla-scroll">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Cantidad</th>
                  <th className="der">Costo</th>
                  <th className="der">% del total</th>
                </tr>
              </thead>
              <tbody>
                {r.lineas.map((l, i) => (
                  <tr key={`ing-${i}`} className={!l.encontrado || !l.compatible ? 'fila-rota' : ''}>
                    <td>
                      {l.nombre}
                      {!l.encontrado && <small> (no encontrado)</small>}
                      {l.encontrado && !l.compatible && <small> (unidad incompatible)</small>}
                    </td>
                    <td>{num(l.cantidad)} {l.unidad}</td>
                    <td className="der">{money(l.costo)}</td>
                    <td className="der">
                      {r.costoTotal > 0 ? pct((l.costo / r.costoTotal) * 100) : '—'}
                    </td>
                  </tr>
                ))}

                {r.otrosCostos.map((o, i) => (
                  <tr key={`otro-${i}`} className="fila-otro">
                    <td>{o.concepto || 'Sin nombre'}</td>
                    <td><small className="ayuda">otro costo</small></td>
                    <td className="der">{money(o.monto)}</td>
                    <td className="der">
                      {r.costoTotal > 0 ? pct((o.monto / r.costoTotal) * 100) : '—'}
                    </td>
                  </tr>
                ))}

                <tr className="fila-total">
                  <td colSpan={2}>Total</td>
                  <td className="der">{money(r.costoTotal)}</td>
                  <td className="der">100%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Antepone + o − al número.
 * No es cosmética: cerca del 8% de los varones no distingue el rojo del
 * verde, y las pautas de accesibilidad prohíben que el color sea la
 * única señal. El signo y la etiqueta ("Pérdida") hacen ese trabajo.
 */
function conSigno(n, formato) {
  const v = Number(n) || 0
  if (v > 0) return `+${formato(v)}`
  if (v < 0) return `−${formato(Math.abs(v))}`
  return formato(0)
}

function Dato({ etiqueta, valor, destacado, tono }) {
  return (
    <div className={`dato ${destacado ? 'destacado' : ''} ${tono ?? ''}`}>
      <span className="dato-etiqueta">{etiqueta}</span>
      <span className="dato-valor">{valor}</span>
    </div>
  )
}
