// ============================================================
//  ¿QUÉ ES MULITA?
//
//  Se abre desde un enlace chico abajo del eslogan, en el login.
//  Ahí y no en un botón grande: quien ya sabe qué es entra sin
//  tropezarse con un cartel, y quien no sabe lo encuentra justo
//  donde se le despierta la duda.
//
//  El texto arranca con UN EJEMPLO CON NÚMEROS y no con
//  adjetivos. "Calculá tus costos de forma fácil e intuitiva" no
//  le dice nada a nadie; ver que el scone sale $27,50 y no lo que
//  parecía, sí.
// ============================================================

import Icono from './Icono.jsx'

export default function ModalQueEs({ onCerrar }) {
  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Qué es Mulita Emprendedores"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-cabecera">
          <h2>¿Qué es Mulita?</h2>
          <button className="btn-icono" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={18} />
          </button>
        </header>

        <div className="modal-cuerpo">
          <p className="que-es-intro">
            Una app para quien vende comida casera y quiere saber{' '}
            <strong>cuánto le cuesta de verdad lo que hace</strong>.
          </p>

          <div className="que-es-ejemplo">
            <p>
              Hacés <strong>21 scones</strong>. Entre harina, queso y manteca gastás{' '}
              <strong>$60</strong>.
            </p>
            <p>
              Pero también se fue el gas del horno, las bolsitas y media hora de tu tiempo:{' '}
              <strong>$90 más</strong>.
            </p>
            <p className="que-es-remate">
              Cada scone te sale <strong>$7,14</strong>. Si vendés bolsitas de tres a $30, ganás{' '}
              <strong>$22,86</strong> — no los $210 que entran en la caja.
            </p>
          </div>

          <h3>Lo que hace</h3>
          <ul className="que-es-lista">
            <li>
              <strong>Costea tus recetas</strong> con los precios que pagás vos, incluyendo el gas,
              la luz, el packaging y tu tiempo.
            </li>
            <li>
              <strong>Te avisa cuando tu precio quedó viejo.</strong> Si el costo subió y vos
              seguís cobrando lo mismo, te dice cuánto estás perdiendo en cada venta.
            </li>
            <li>
              <strong>Arma la lista de compras</strong> de lo que vas a hacer esta semana, en
              paquetes de góndola y no en gramos sueltos.
            </li>
            <li>
              <strong>Te dice cuál de tus productos te deja más</strong>, por tanda y por hora de
              trabajo — que no siempre coinciden.
            </li>
            <li>
              <strong>Simula otra cantidad</strong> cuando te piden más de lo que rinde la receta.
            </li>
          </ul>

          <h3>Lo que no es</h3>
          <p className="ayuda">
            No es un recetario ni un sistema de contabilidad, ni una red donde mirar lo que
            cocinan otros. Es una calculadora que entiende de cocina y de negocio chico. Tus
            recetas son tuyas y no se publican en ningún lado.
          </p>

          <h3>Tus números son tuyos</h3>
          <p className="ayuda">
            Tus recetas, lo que pagás por los ingredientes, lo que te cuesta cada producto, cuánto
            ganás y quiénes son tus clientes: <strong>no lo ve nadie más</strong>. Eso no es una
            promesa suelta: está escrito en las reglas del servidor y hay pruebas automáticas que
            lo verifican.
          </p>

          <h3>Quiénes</h3>
          <p className="ayuda">
            Mulita es un proyecto hecho en Uruguay, pensado para la realidad de acá: los precios se
            mueven, las recetas se miden en tazas y el negocio arranca en la cocina de casa.
          </p>
        </div>

        <footer className="modal-pie">
          <button className="btn ancho" onClick={onCerrar}>
            Entendido
          </button>
        </footer>
      </div>
    </div>
  )
}
