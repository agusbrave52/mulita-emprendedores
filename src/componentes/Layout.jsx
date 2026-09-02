import { Link, NavLink, Outlet } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { FUNCION_PEDIDOS, funcionActiva } from '../data/perfil.js'
import PanelEquivalencias from './PanelEquivalencias.jsx'
import AvisoConexion from './AvisoConexion.jsx'
import { leerTema, aplicarTema, siguienteTema, ICONO_TEMA, NOMBRE_TEMA } from '../lib/tema.js'
import Icono from './Icono.jsx'

export default function Layout() {
  const { usuario, perfil } = useAuth()
  const [panelAbierto, setPanelAbierto] = useState(false)
  const [tema, setTema] = useState(leerTema)

  const nombre = perfil?.nombre || usuario?.email?.split('@')[0] || 'Cocinero'

  // El quinto ítem solo existe si prendió los pedidos en Mi cuenta.
  // A quien no los usa, la barra le queda en cuatro.
  const conPedidos = funcionActiva(perfil, FUNCION_PEDIDOS)

  function rotarTema() {
    const t = siguienteTema(tema)
    setTema(t)
    aplicarTema(t)
  }

  return (
    <div className="app">
      <header className="barra-superior">
        <Link className="marca" to="/recetas" style={{ color: 'inherit', textDecoration: 'none' }}>
          <img src="/mulita-blanca.png" alt="" />
          <div>
            <strong>Mulita</strong>
            <small>EMPRENDEDORES</small>
          </div>
        </Link>

        <div className="acciones-superior">
          <button
            className="btn-icono"
            onClick={rotarTema}
            aria-label={`Tema: ${NOMBRE_TEMA[tema]}`}
            title={`Tema: ${NOMBRE_TEMA[tema]}`}
          >
            <Icono nombre={ICONO_TEMA[tema]} />
          </button>
          <button
            className="btn-icono"
            onClick={() => setPanelAbierto((v) => !v)}
            aria-label="Equivalencias de medidas"
            title="Equivalencias (tazas a gramos)"
          >
            <Icono nombre="balanza" />
          </button>
          {/* Cerrar sesión vive en Mi cuenta, no acá: tenerlo a un toque
              de distancia invitaba a salir sin querer, y volver a entrar
              es tedioso. */}
          <Link className="usuario" to="/cuenta" title="Mi cuenta">{nombre}</Link>
        </div>
      </header>

      <AvisoConexion />

      <main className="contenido">
        <Outlet />
      </main>

      <PanelEquivalencias abierto={panelAbierto} onCerrar={() => setPanelAbierto(false)} />

      <nav className="barra-inferior">
        <NavLink to="/recetas" className="nav-item">
          <Icono nombre="recetas" tamano={21} />
          <span>Mis recetas</span>
        </NavLink>
        <NavLink to="/ingredientes" className="nav-item">
          <Icono nombre="ingredientes" tamano={21} />
          <span>Ingredientes</span>
        </NavLink>
        <NavLink to="/recetas/nueva" className="nav-item">
          <Icono nombre="mas" tamano={21} />
          <span>Nueva</span>
        </NavLink>
        {/* Compras entró acá cuando salieron Explorar y Guardadas.
            Antes vivía escondida en un enlace dentro de Mis recetas. */}
        <NavLink to="/compras" className="nav-item">
          <Icono nombre="caja" tamano={21} />
          <span>Compras</span>
        </NavLink>
        {conPedidos && (
          <NavLink to="/pedidos" className="nav-item">
            <Icono nombre="etiqueta" tamano={21} />
            <span>Pedidos</span>
          </NavLink>
        )}
      </nav>
    </div>
  )
}
