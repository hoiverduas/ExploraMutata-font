import { Link } from 'react-router-dom';
import GuiaRegistroNegocio from './GuiaRegistroNegocio';

export default function FooterInstitucional() {
  return <footer className="site-footer">
    <div className="page-width site-footer-grid">
      <div className="site-footer-brand">
        <strong>explora<span>mutatá</span></strong>
        <p>Descubre, reserva y vive experiencias del territorio.</p>
      </div>
      <nav aria-label="Información de Explora Mutatá">
        <Link to="/nosotros">Sobre nosotros</Link>
        <Link to="/nosotros#mision">Nuestra misión</Link>
        <Link to="/nosotros#vision">Nuestra visión</Link>
      </nav>
      <nav aria-label="Explora Mutatá para operadores">
        <Link to="/operadores">Publica tu negocio</Link>
        <GuiaRegistroNegocio soloTexto />
        <Link to="/catalogo">Explorar servicios</Link>
        <Link to="/paquetes">Paquetes</Link>
      </nav>
      <nav aria-label="Información legal">
        <Link to="/legal/terminos">Términos y condiciones</Link>
        <Link to="/legal/privacidad">Tratamiento de datos personales</Link>
        <Link to="/legal/cookies">Política de cookies</Link>
      </nav>
    </div>
    <div className="page-width site-footer-bottom">
      <span>Explora Mutatá · Antioquia, Colombia</span>
    </div>
  </footer>;
}
