import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/react';
import { arrowForwardOutline, bedOutline, restaurantOutline, compassOutline, busOutline, calendarOutline, cardOutline, storefrontOutline, checkmarkCircleOutline, peopleOutline, moonOutline } from 'ionicons/icons';
import { Link } from 'react-router-dom';
import BrandHeader from '../components/BrandHeader';
import FooterInstitucional from '../components/FooterInstitucional';
import GuiaRegistroNegocio from '../components/GuiaRegistroNegocio';
import { useAuth } from '../auth/AuthContext';
import './OperadoresLandingPage.css';

const categorias = [
  { icono: bedOutline, titulo: 'Hoteles y fincas', texto: 'Muestra tus alojamientos y recibe solicitudes de reserva.' },
  { icono: restaurantOutline, titulo: 'Restaurantes', texto: 'Publica tu carta, platos y servicios gastronómicos.' },
  { icono: compassOutline, titulo: 'Guías y aventuras', texto: 'Presenta tus experiencias y actividades turísticas.' },
  { icono: busOutline, titulo: 'Transporte', texto: 'Ofrece traslados y servicios para los viajeros.' },
  { icono: moonOutline, titulo: 'Vida nocturna', texto: 'Da a conocer tus espacios, eventos y planes.' },
];

const beneficios = [
  { icono: storefrontOutline, titulo: 'Una vitrina para tu negocio', texto: 'Presenta tus servicios, fotografías, precios y canales de contacto en un catálogo turístico.' },
  { icono: calendarOutline, titulo: 'Reservas y disponibilidad', texto: 'Organiza tu agenda, configura cupos y gestiona las reservas de tus servicios.' },
  { icono: cardOutline, titulo: 'Gestión comercial', texto: 'Consulta tus reservas, pagos y operaciones desde tu espacio de operador.' },
  { icono: peopleOutline, titulo: 'Conecta con viajeros', texto: 'Haz que las personas puedan descubrir tu negocio mientras planean su visita al territorio.' },
];

const pasos = [
  { titulo: 'Crea tu cuenta', texto: 'Regístrate o inicia sesión en Explora Mutatá.' },
  { titulo: 'Solicita ser operador', texto: 'Envía tu solicitud para que nuestro equipo la revise.' },
  { titulo: 'Publica tu negocio', texto: 'Cuando tu solicitud sea aprobada, configura tu perfil comercial, servicios y disponibilidad.' },
];

const rutaSolicitud = '/operador/solicitud';

export default function OperadoresLandingPage() {
  const { usuario, tieneRol, cargandoSesion } = useAuth();
  const esOperador = Boolean(usuario && tieneRol('OPERADOR'));
  const esAdmin = Boolean(usuario && tieneRol('ADMIN', 'SUPER_ADMIN'));
  const destino = esOperador ? '/operador' : esAdmin ? '/gestion/negocios' : usuario ? rutaSolicitud : '/registro?continuar=' + encodeURIComponent(rutaSolicitud);
  const accion = esOperador ? 'Ir a mi panel' : esAdmin ? 'Ir a gestión' : usuario ? 'Solicitar ser operador' : 'Quiero publicar mi negocio';

  return <IonPage>
    <BrandHeader/>
    <IonContent fullscreen>
      <main className="captacion-operadores">
        <section className="captacion-hero">
          <div className="page-width captacion-hero-inner">
            <div>
              <span className="captacion-kicker">PARA NEGOCIOS Y OPERADORES LOCALES</span>
              <h1>Tu negocio.<br/><em>Nuevas oportunidades.</em></h1>
              <p>Haz parte de Explora Mutatá. Da a conocer tus servicios, conecta con viajeros y administra tus reservas desde una sola plataforma.</p>
              <div className="captacion-acciones">
                <IonButton className="btn-explora" disabled={cargandoSesion} routerLink={destino}>{accion}<IonIcon icon={arrowForwardOutline} slot="end"/></IonButton>
                {!usuario && <Link to={'/ingresar?continuar=' + encodeURIComponent(rutaSolicitud)}>Ya tengo cuenta</Link>}
              </div>
              <small><IonIcon icon={checkmarkCircleOutline}/> Vinculación mediante solicitud y revisión de nuestro equipo.</small>
              <GuiaRegistroNegocio />
            </div>
            <div className="captacion-hero-visual">
              <img src="/images/hero-mutata.webp" alt="Paisaje natural de Mutatá, Antioquia" loading="eager"/>
              <div><span>CRECEMOS DESDE LO LOCAL</span><strong>El turismo comienza con nuestra gente.</strong></div>
            </div>
          </div>
        </section>
        <div className="page-width captacion-contenido">
          <section>
            <div className="section-heading"><span>HERRAMIENTAS PARA CRECER</span><h2>Todo tu negocio, <em>en un solo lugar.</em></h2><p>Una plataforma diseñada para facilitar la gestión de tus servicios turísticos.</p></div>
            <div className="captacion-beneficios">{beneficios.map(item => <article key={item.titulo}><IonIcon icon={item.icono}/><h3>{item.titulo}</h3><p>{item.texto}</p></article>)}</div>
          </section>
          <section>
            <div className="section-heading"><span>HAZ PARTE DEL TERRITORIO</span><h2>Hay un espacio para <em>tu negocio.</em></h2></div>
            <div className="captacion-categorias">{categorias.map(item => <article key={item.titulo}><IonIcon icon={item.icono}/><div><h3>{item.titulo}</h3><p>{item.texto}</p></div></article>)}</div>
          </section>
          <section>
            <div className="section-heading"><span>EMPIEZA HOY</span><h2>Tu vinculación en <em>tres pasos.</em></h2></div>
            <div className="captacion-pasos">{pasos.map((paso, i) => <article key={paso.titulo}><span>0{i + 1}</span><h3>{paso.titulo}</h3><p>{paso.texto}</p></article>)}</div>
          </section>
          <section className="captacion-final">
            <div><span className="captacion-kicker">CONSTRUYAMOS EL TURISMO LOCAL</span><h2>El próximo paso<br/>es tuyo.</h2><p>Únete a la comunidad de negocios y operadores de Explora Mutatá.</p></div>
            <IonButton className="btn-explora" disabled={cargandoSesion} routerLink={destino}>{accion}<IonIcon icon={arrowForwardOutline} slot="end"/></IonButton>
          </section>
        </div>
      </main>
      <FooterInstitucional/>
    </IonContent>
  </IonPage>;
}
