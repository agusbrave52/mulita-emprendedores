import { Routes, Route, Navigate } from 'react-router-dom'
import RutaProtegida from './auth/RutaProtegida.jsx'
import Layout from './componentes/Layout.jsx'
import Login from './paginas/Login.jsx'
import Ingredientes from './paginas/Ingredientes.jsx'
import MisRecetas from './paginas/MisRecetas.jsx'
import EditarReceta from './paginas/EditarReceta.jsx'
import VerReceta from './paginas/VerReceta.jsx'
import Explorar from './paginas/Explorar.jsx'
import MiCuenta from './paginas/MiCuenta.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <RutaProtegida>
            <Layout />
          </RutaProtegida>
        }
      >
        <Route path="/" element={<Navigate to="/recetas" replace />} />
        <Route path="/ingredientes" element={<Ingredientes />} />
        <Route path="/recetas" element={<MisRecetas />} />
        <Route path="/recetas/nueva" element={<EditarReceta />} />
        <Route path="/recetas/:id/editar" element={<EditarReceta />} />
        <Route path="/recetas/:id" element={<VerReceta />} />
        <Route path="/explorar" element={<Explorar />} />
        <Route path="/cuenta" element={<MiCuenta />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
