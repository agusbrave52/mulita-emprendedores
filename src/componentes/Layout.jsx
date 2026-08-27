import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import PanelEquivalencias from './PanelEquivalencias.jsx'

export default function Layout() {
  const { usuario, salir } = useAuth()
  const navigate = useNavigate()
  const [panelAbierto, setPanelAbierto] = useState(false)

  const nombre = usuario?.displayName || usuario?.email?.split('@')[0] || 'Cocinero'

  return (
    <div className="app">
      <header className="barra-superior">
        <div className="marca">
          <span className="logo" aria-hidden="true">🥟</span>
          <div>
            <strong>Mulita</strong>
            <small>Emprendedores</small>
          </div>
        </div>

        <div className="acciones-superior">
          <button
            className="btn-icono"
            onClick={() => setPanelAbierto((v) => !v)}
            aria-label="Equivalencias de medidas"
            title="Equivalencias (tazas a gramos)"
          >
            ⚖️
          </button>
          <Link className="usuario" to="/cuenta" title="Mi cuenta">
            {nombre}
          </Link>
          <button
            className="btn-texto"
            onClick={async () => {
              await salir()
              navigate('/login')
            }}
          >
            Salir
          </button>
        </div>
      </header>

      <main className="contenido">
        <Outlet />
      </main>

      <PanelEquivalencias abierto={panelAbierto} onCerrar={() => setPanelAbierto(false)} />

      <nav className="barra-inferior">
        <NavLink to="/recetas" className="nav-item">
          <span aria-hidden="true">📖</span>
          <span>Mis recetas</span>
        </NavLink>
        <NavLink to="/ingredientes" className="nav-item">
          <span aria-hidden="true">🧂</span>
          <span>Ingredientes</span>
        </NavLink>
        <NavLink to="/recetas/nueva" className="nav-item nav-destacado">
          <span aria-hidden="true">➕</span>
          <span>Nueva</span>
        </NavLink>
        <NavLink to="/explorar" className="nav-item">
          <span aria-hidden="true">🌎</span>
          <span>Explorar</span>
        </NavLink>
      </nav>
    </div>
  )
}
