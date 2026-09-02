// ============================================================
//  ESTIMADOR DE GAS, LUZ Y TIEMPO
//  Se abre desde la sección "Otros costos" de la receta.
//  Calcula un monto sugerido y lo pega en la fila correspondiente.
//
//  Los precios quedan guardados en este dispositivo, así no los
//  tenés que volver a escribir en cada receta.
// ============================================================

import { useEffect, useMemo, useState } from 'react'
import {
  TIPOS_HORNO,
  TEMPERATURAS,
  FUENTES,
  KG_POR_GARRAFA,
  estimarHorno,
  estimarAparato,
  estimarTiempo,
  leerPreferencias,
  guardarPreferencias,
} from '../lib/energia.js'
import { money, num } from '../lib/formato.js'
import Icono from './Icono.jsx'

const APARATOS = [
  { nombre: 'Batidora de mano', w: 300 },
  { nombre: 'Amasadora / planetaria', w: 600 },
  { nombre: 'Procesadora', w: 800 },
  { nombre: 'Freidora de aire', w: 1500 },
  { nombre: 'Microondas', w: 1000 },
]

export default function EstimadorEnergia({ modoInicial = 'horno', onAplicar, onCerrar }) {
  const [modo, setModo] = useState(modoInicial)
  const [prefs, setPrefs] = useState(leerPreferencias)
  const [verFuentes, setVerFuentes] = useState(false)

  // Horno
  const [temperatura, setTemperatura] = useState(180)
  const [minutosHorno, setMinutosHorno] = useState(30)
  const [tandas, setTandas] = useState(1)

  // Otro aparato
  const [potencia, setPotencia] = useState(600)
  const [minutosAparato, setMinutosAparato] = useState(20)
  const [nombreAparato, setNombreAparato] = useState('Amasadora / planetaria')

  // Tiempo
  const [minutosTrabajo, setMinutosTrabajo] = useState(60)

  useEffect(() => guardarPreferencias(prefs), [prefs])

  function setPref(campo, valor) {
    setPrefs((p) => ({ ...p, [campo]: valor }))
  }

  const horno = useMemo(
    () =>
      estimarHorno({
        tipoHorno: prefs.tipoHorno,
        temperatura,
        minutos: minutosHorno,
        energia: prefs.energia,
        precioKwh: prefs.kwh,
        precioKgGas: prefs.kgSupergas,
        tandas,
      }),
    [prefs, temperatura, minutosHorno, tandas]
  )

  const aparato = useMemo(
    () => estimarAparato({ potenciaW: potencia, minutos: minutosAparato, precioKwh: prefs.kwh }),
    [potencia, minutosAparato, prefs.kwh]
  )

  const tiempo = useMemo(
    () => estimarTiempo({ minutos: minutosTrabajo, valorHora: prefs.valorHora }),
    [minutosTrabajo, prefs.valorHora]
  )

  function aplicar() {
    if (modo === 'horno') {
      const como = prefs.energia === 'gas' ? 'Gas' : 'Luz'
      onAplicar({
        concepto: `${como} del horno (${temperatura}°C, ${num(minutosHorno, 0)} min)`,
        monto: horno.costo,
      })
    } else if (modo === 'aparato') {
      onAplicar({
        concepto: `Luz — ${nombreAparato} (${num(minutosAparato, 0)} min)`,
        monto: aparato.costo,
      })
    } else {
      onAplicar({
        concepto: `Mi tiempo (${num(minutosTrabajo, 0)} min)`,
        monto: tiempo.costo,
      })
    }
  }

  return (
    <div className="estimador">
      <div className="estimador-cabecera">
        <h3>Calculadora</h3>
        <button className="btn-icono" type="button" onClick={onCerrar} aria-label="Cerrar"><Icono nombre="cerrar" tamano={18} /></button>
      </div>

      <div className="tabs">
        <button type="button" className={modo === 'horno' ? 'activo' : ''} onClick={() => setModo('horno')}>
          Horno
        </button>
        <button type="button" className={modo === 'aparato' ? 'activo' : ''} onClick={() => setModo('aparato')}>
          Aparatos
        </button>
        <button type="button" className={modo === 'tiempo' ? 'activo' : ''} onClick={() => setModo('tiempo')}>
          Mi tiempo
        </button>
      </div>

      {/* ---------------- HORNO ---------------- */}
      {modo === 'horno' && (
        <>
          <div className="tabs">
            <button
              type="button"
              className={prefs.energia === 'gas' ? 'activo' : ''}
              onClick={() => setPref('energia', 'gas')}
            >
              A gas
            </button>
            <button
              type="button"
              className={prefs.energia === 'electrico' ? 'activo' : ''}
              onClick={() => setPref('energia', 'electrico')}
            >
              Eléctrico
            </button>
          </div>

          <label className="campo">
            <span>Tipo de horno</span>
            <select
              className="input"
              value={prefs.tipoHorno}
              onChange={(e) => setPref('tipoHorno', e.target.value)}
            >
              {TIPOS_HORNO.map((h) => (
                <option key={h.valor} value={h.valor}>
                  {h.etiqueta} — {h.kW} kW
                </option>
              ))}
            </select>
          </label>

          <div className="grilla-3">
            <label className="campo">
              <span>Temperatura</span>
              <select
                className="input"
                value={temperatura}
                onChange={(e) => setTemperatura(Number(e.target.value))}
              >
                {TEMPERATURAS.map((t) => (
                  <option key={t} value={t}>{t} °C</option>
                ))}
              </select>
            </label>

            <label className="campo">
              <span>Minutos en el horno</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={minutosHorno}
                onChange={(e) => setMinutosHorno(e.target.value)}
              />
            </label>

            <label className="campo">
              <span>Tandas seguidas</span>
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={tandas}
                onChange={(e) => setTandas(e.target.value)}
              />
            </label>
          </div>

          <div className="resultado">
            <div className="resultado-monto">{money(horno.costo)}</div>
            <p className="ayuda">
              Precalentar tarda {num(horno.minutosPrecalentado, 0)} min a potencia plena; después
              el termostato lo prende y apaga alrededor del {num(horno.ciclo * 100, 0)}% del tiempo.
            </p>
            <p className="ayuda">
              {prefs.energia === 'gas' ? (
                <>
                  Gasta <strong>{num(horno.kgGas, 3)} kg</strong> de supergás. De una garrafa de{' '}
                  {KG_POR_GARRAFA} kg te salen unas <strong>{horno.tandasPorGarrafa}</strong>{' '}
                  horneadas como esta.
                </>
              ) : (
                <>Gasta <strong>{num(horno.kWh, 2)} kWh</strong>.</>
              )}
            </p>
          </div>

          <details className="precios">
            <summary>Precios que estoy usando</summary>
            <div className="grilla-2">
              <label className="campo">
                <span>Supergás ($ por kg)</span>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  value={prefs.kgSupergas}
                  onChange={(e) => setPref('kgSupergas', Number(e.target.value))}
                />
                <small className="ayuda">
                  Garrafa de 13 kg = {money(prefs.kgSupergas * KG_POR_GARRAFA)}
                </small>
              </label>
              <label className="campo">
                <span>Luz ($ por kWh)</span>
                <input
                  className="input"
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  value={prefs.kwh}
                  onChange={(e) => setPref('kwh', Number(e.target.value))}
                />
                <small className="ayuda">UTE residencial, con IVA</small>
              </label>
            </div>
          </details>
        </>
      )}

      {/* ---------------- APARATOS ---------------- */}
      {modo === 'aparato' && (
        <>
          <div className="chips">
            {APARATOS.map((a) => (
              <button
                key={a.nombre}
                type="button"
                className={`chip-agregar ${nombreAparato === a.nombre ? 'activo' : ''}`}
                onClick={() => {
                  setNombreAparato(a.nombre)
                  setPotencia(a.w)
                }}
              >
                {a.nombre}
              </button>
            ))}
          </div>

          <div className="grilla-3">
            <label className="campo">
              <span>Aparato</span>
              <input
                className="input"
                value={nombreAparato}
                onChange={(e) => setNombreAparato(e.target.value)}
              />
            </label>
            <label className="campo">
              <span>Potencia (W)</span>
              <input
                className="input"
                type="number"
                min="0"
                step="10"
                inputMode="numeric"
                value={potencia}
                onChange={(e) => setPotencia(e.target.value)}
              />
            </label>
            <label className="campo">
              <span>Minutos de uso</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={minutosAparato}
                onChange={(e) => setMinutosAparato(e.target.value)}
              />
            </label>
          </div>

          <div className="resultado">
            <div className="resultado-monto">{money(aparato.costo)}</div>
            <p className="ayuda">
              {num(aparato.kWh, 3)} kWh. La potencia en watts está en la etiqueta del aparato o en
              su manual.
            </p>
          </div>
        </>
      )}

      {/* ---------------- TIEMPO ---------------- */}
      {modo === 'tiempo' && (
        <>
          <div className="grilla-2">
            <label className="campo">
              <span>Minutos de trabajo</span>
              <input
                className="input"
                type="number"
                min="0"
                step="5"
                inputMode="numeric"
                value={minutosTrabajo}
                onChange={(e) => setMinutosTrabajo(e.target.value)}
              />
              <small className="ayuda">Amasar, armar, limpiar, empaquetar</small>
            </label>
            <label className="campo">
              <span>Cuánto vale tu hora ($)</span>
              <input
                className="input"
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={prefs.valorHora}
                onChange={(e) => setPref('valorHora', Number(e.target.value))}
              />
              <small className="ayuda">Se guarda para las próximas recetas</small>
            </label>
          </div>

          <div className="chips">
            <button type="button" className="chip-agregar" onClick={() => setPref('valorHora', 126.92)}>
              Mínimo legal $127
            </button>
            <button type="button" className="chip-agregar" onClick={() => setPref('valorHora', 254)}>
              El doble $254
            </button>
            <button type="button" className="chip-agregar" onClick={() => setPref('valorHora', 381)}>
              El triple $381
            </button>
          </div>

          <div className="resultado">
            <div className="resultado-monto">{money(tiempo.costo)}</div>
            <p className="ayuda">
              {num(tiempo.horas, 2)} horas de trabajo. El salario mínimo nacional equivale a
              $126,92 la hora: es el piso, no la meta. Si te pagás menos que eso, tu emprendimiento
              te está saliendo plata en vez de darte.
            </p>
          </div>
        </>
      )}

      <div className="fila">
        <button className="btn" type="button" onClick={aplicar}>
          Usar este monto
        </button>
        <button className="btn secundario" type="button" onClick={onCerrar}>
          Cerrar
        </button>
      </div>

      <details className="precios" open={verFuentes} onToggle={(e) => setVerFuentes(e.target.open)}>
        <summary>¿De dónde salen estos números?</summary>
        <p className="ayuda">
          Son estimaciones, no mediciones de tu cocina. Sirven para no dejar el gasto en cero, que
          es el error más caro. Si podés medirlo de verdad, mejor.
        </p>
        <ul className="lista-fuentes">
          {FUENTES.map((f) => (
            <li key={f.dato}>
              <strong>{f.dato}:</strong> {f.valor}
              <br />
              <small className="ayuda">{f.nota}</small>
              <br />
              <a href={f.url} target="_blank" rel="noopener noreferrer">Ver fuente</a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}
