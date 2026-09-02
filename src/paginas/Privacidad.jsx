// ============================================================
//  POLÍTICA DE PRIVACIDAD
//  Es una ruta PÚBLICA: se abre sin estar logueado. Esa URL es la
//  que hay que pegar en la ficha de Google Play.
//  →  https://TU-PROYECTO.web.app/privacidad
// ============================================================

import { Link } from 'react-router-dom'

export const CONTACTO = 'mulitauy52@gmail.com'
export const ACTUALIZADO = '27 de agosto de 2026'

export default function Privacidad() {
  return (
    <div className="documento">
      <p><Link to="/">← Volver a Mulita</Link></p>

      <h1>Política de privacidad</h1>
      <p className="actualizado">Última actualización: {ACTUALIZADO}</p>

      <p>
        Mulita Emprendedores es una aplicación para calcular el costo y la ganancia de recetas
        caseras. Esta política cuenta, sin vueltas, qué datos tuyos guarda, para qué, y cómo los
        borrás cuando quieras.
      </p>

      <h2>Quién es responsable</h2>
      <p>
        Mulita Emprendedores es un proyecto personal desarrollado en Uruguay. Para cualquier
        consulta sobre tus datos podés escribir a{' '}
        <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.
      </p>

      <h2>Qué datos guardamos</h2>

      <h3 style={{ textTransform: 'none', fontSize: '1rem', color: 'inherit' }}>
        Para que puedas entrar
      </h3>
      <ul>
        <li><strong>Tu correo electrónico.</strong> Es con lo que entrás y cómo verificamos que la cuenta es tuya.</li>
        <li><strong>Tu contraseña.</strong> No la vemos nunca: la guarda cifrada Firebase Authentication, de Google. Ni nosotros podemos leerla.</li>
        <li>Si entrás con Google: tu correo y tu nombre, tal como los comparte Google.</li>
      </ul>

      <h3 style={{ textTransform: 'none', fontSize: '1rem', color: 'inherit' }}>
        Datos de perfil, todos opcionales
      </h3>
      <ul>
        <li>Nombre y apellido.</li>
        <li>Desde cuándo emprendés.</li>
      </ul>
      <p className="ayuda">
        Son tres campos y los tres son opcionales. Se usan para saludarte y nada más: no se
        muestran en ningún lado ni salen de tu cuenta.
      </p>
      <p className="ayuda">
        No pedimos tu edad, ni tu documento, ni tu dirección, ni datos de pago. La app no cobra
        nada y no tiene pasarela de pago.
      </p>

      <h3 style={{ textTransform: 'none', fontSize: '1rem', color: 'inherit' }}>
        Lo que cargás en la app
      </h3>
      <ul>
        <li>Tus ingredientes con sus precios.</li>
        <li>Tus recetas: título, pasos, cantidades, unidades producidas y precios de venta.</li>
        <li>Las fotos que subas a tus recetas.</li>
        <li>Las recetas de otras personas que guardes como favoritas.</li>
      </ul>

      <h3 style={{ textTransform: 'none', fontSize: '1rem', color: 'inherit' }}>
        Lo que queda solo en tu dispositivo
      </h3>
      <p>
        El precio del kWh y del supergás, el tipo de horno, cuánto vale tu hora y si preferís modo
        claro u oscuro se guardan en el almacenamiento del navegador de ese dispositivo. No viajan
        a ningún servidor ni los podemos ver.
      </p>

      <h2>Qué es público y qué es privado</h2>
      <p>Esta es la parte más importante, así que va en tabla:</p>
      <div className="tabla-scroll">
        <table className="tabla">
          <thead>
            <tr><th>Dato</th><th>Quién lo ve</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Tus recetas</strong></td><td><strong>Solo vos</strong></td></tr>
            <tr><td><strong>Tus precios de ingredientes</strong></td><td><strong>Solo vos</strong></td></tr>
            <tr><td><strong>Tus costos, márgenes y ganancias</strong></td><td><strong>Solo vos</strong></td></tr>
            <tr><td><strong>Tus pedidos y tus clientes</strong></td><td><strong>Solo vos</strong></td></tr>
            <tr><td>Tu correo electrónico</td><td>Solo vos</td></tr>
            <tr><td>Tu nombre y apellido (opcionales)</td><td><strong>Solo vos</strong></td></tr>
          </tbody>
        </table>
      </div>
      <p>
        <strong>La app no publica nada.</strong> No hay una sección donde se vean las recetas de
        otras personas ni donde otros vean las tuyas. Todo lo que cargás —recetas, precios,
        costos, pedidos y clientes— es solo tuyo y no sale de tu cuenta.
      </p>
      <p>
        Esto no depende de que la app se porte bien: está impuesto por las reglas de seguridad que
        corren en los servidores de Google. Aunque alguien modifique la app, no puede leer los
        precios de otra persona.
      </p>

      <h2>Para qué usamos tus datos</h2>
      <ul>
        <li>Para que puedas entrar a tu cuenta y ver tus recetas desde cualquier dispositivo.</li>
        <li>Para calcular tus costos y ganancias.</li>
        <li>Para avisarte cosas de tu cuenta, como el correo de verificación o el de recuperar la contraseña.</li>
      </ul>
      <p>
        <strong>No vendemos tus datos.</strong> No los cedemos a anunciantes. No hacemos perfiles
        publicitarios. No hay publicidad en la app.
      </p>

      <h2>Con quién se comparten</h2>
      <p>
        Con un solo proveedor: <strong>Google</strong>, a través de Firebase (Authentication,
        Firestore y Storage), que es donde vive la aplicación. Google actúa como proveedor de
        infraestructura, no como dueño de tus datos.
      </p>
      <p>
        Los datos se almacenan en servidores de Google ubicados en <strong>São Paulo, Brasil</strong>.
        Al usar la app aceptás esa transferencia internacional.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tengas la cuenta abierta. Cuando la borrás, se eliminan tus recetas, tus
        ingredientes con su historial de precios, tus equivalencias, tus pedidos y clientes, tus imágenes y tu usuario. Las copias de
        respaldo automáticas de Google pueden conservar restos por un plazo breve antes de
        sobrescribirse.
      </p>

      <h2>Cómo borrar tu cuenta</h2>
      <p>Tenés dos caminos, y los dos borran lo mismo:</p>
      <ul>
        <li>
          <strong>Desde la app:</strong> entrá con tu cuenta, tocá tu nombre arriba a la derecha,
          y en <em>Mi cuenta</em> usá "Quiero borrar mi cuenta". Es inmediato y definitivo.
        </li>
        <li>
          <strong>Por correo:</strong> escribí a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a> desde
          la dirección con la que te registraste, pidiendo la baja. Se procesa dentro de los 30 días.
        </li>
      </ul>
      <p>
        Si nunca llegaste a verificar tu correo, también podés borrar la cuenta desde la propia
        pantalla de verificación.
      </p>

      <h2>Tus derechos</h2>
      <p>
        En Uruguay rige la <strong>Ley N.º 18.331 de Protección de Datos Personales y Acción de
        Habeas Data</strong>. Como titular de tus datos tenés derecho a saber qué datos tenemos,
        a que los corrijamos si están mal, a que los eliminemos, y a que no se comuniquen a
        terceros sin tu consentimiento.
      </p>
      <p>
        Para ejercer cualquiera de esos derechos, escribinos a{' '}
        <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>. Si considerás que no te respondimos como
        corresponde, podés presentar una denuncia ante la{' '}
        <strong>Unidad Reguladora y de Control de Datos Personales (URCDP)</strong>, que es el
        organismo de control en Uruguay.
      </p>

      <h2>Menores de edad</h2>
      <p>
        Mulita Emprendedores está pensada para personas que emprenden con comida y no está
        dirigida a menores de 13 años. No recolectamos deliberadamente datos de menores de esa
        edad. Si detectamos una cuenta de un menor de 13 años, la eliminamos. Si sos madre, padre
        o tutor y creés que tu hijo creó una cuenta, escribinos y la damos de baja.
      </p>

      <h2>Seguridad</h2>
      <ul>
        <li>Toda la comunicación viaja cifrada por HTTPS.</li>
        <li>Las contraseñas las gestiona Firebase Authentication: nunca las almacenamos nosotros.</li>
        <li>El acceso a los datos está limitado por reglas que corren en el servidor, no en tu teléfono.</li>
        <li>Hace falta verificar el correo antes de poder guardar información.</li>
      </ul>
      <p>
        Ningún sistema es infalible. Si alguna vez ocurriera un incidente que afecte tus datos,
        te avisaríamos al correo de tu cuenta.
      </p>

      <h2>Cambios en esta política</h2>
      <p>
        Si cambia algo importante, actualizamos la fecha de arriba y te avisamos dentro de la app
        la próxima vez que entres.
      </p>

      <h2>Contacto</h2>
      <p>
        <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>
      </p>

      <p style={{ marginTop: '2.5rem' }}>
        <Link to="/">← Volver a Mulita</Link>
      </p>
    </div>
  )
}
