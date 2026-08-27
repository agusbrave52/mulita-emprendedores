// ============================================================
//  Muestra todos los números que devuelve calcularReceta().
//  Se usa igual en "editar receta" y en "ver receta".
// ============================================================

import { money, num, pct } from '../lib/formato.js'

export default function ResumenCostos({ r }) {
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

      <div className="grupo-costos">
        <h3>Costos</h3>
        <div className="grilla-datos">
          <Dato etiqueta="Costo total de la receta" valor={money(r.costoTotal)} destacado />
          <Dato etiqueta="Costo por unidad producida" valor={money(r.costoPorUnidad)} />
          <Dato etiqueta="Unidades producidas" valor={num(r.unidadesProducidas, 0)} />
          <Dato etiqueta="Costo de cada venta" valor={money(r.costoPorVenta)} />
        </div>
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
            etiqueta="Ganancia por venta"
            valor={money(r.gananciaPorVenta)}
            tono={r.gananciaPorVenta < 0 ? 'malo' : 'bueno'}
          />
          <Dato
            etiqueta="Ganancia total (todo vendido)"
            valor={money(r.gananciaTotal)}
            tono={r.gananciaTotal < 0 ? 'malo' : 'bueno'}
            destacado
          />
          <Dato etiqueta="Ingreso total" valor={money(r.ingresoTotal)} />
          <Dato
            etiqueta="% de ganancia sobre el costo"
            valor={pct(r.porcentajeSobreCosto)}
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

      {r.lineas.length > 0 && (
        <div className="grupo-costos">
          <h3>Detalle por ingrediente</h3>
          <table className="tabla">
            <thead>
              <tr>
                <th>Ingrediente</th>
                <th>Cantidad</th>
                <th className="der">Costo</th>
                <th className="der">% del total</th>
              </tr>
            </thead>
            <tbody>
              {r.lineas.map((l, i) => (
                <tr key={i} className={!l.encontrado || !l.compatible ? 'fila-rota' : ''}>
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
            </tbody>
          </table>
        </div>
      )}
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
