import { IonButtons, IonButton, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/react';
import { businessOutline, personCircleOutline, logInOutline, mapOutline, calendarOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useViaje } from '../context/ViajeContext';

export default function BrandHeader({ title, mostrarGestion = true }: { title?: string; mostrarGestion?: boolean }) {
  const navigate = useNavigate();
  const { usuario, tieneRol } = useAuth();
  const { cantidadItems } = useViaje();
  return (
    <IonHeader translucent>
      <IonToolbar className="explora-toolbar">
        <div className="brand-logo" aria-label="Explora Mutatá, inicio" onClick={() => navigate('/inicio')} role="link" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') navigate('/inicio'); }}>
          <img src="/images/tucan-explora.png" alt="" width="44" height="44" />
          <span>explora<strong>mutatá</strong><small>ANTIOQUIA · COLOMBIA</small></span>
        </div>
        {title && <IonTitle className="title-desktop">{title}</IonTitle>}
        <IonButtons slot="end">
          {(!usuario || tieneRol('TURISTA')) && <IonButton aria-label={`Mi viaje, ${cantidadItems} servicios`} onClick={() => navigate('/mi-viaje')}>
            <IonIcon icon={mapOutline} slot="start"/><span className="gestion-text">Mi viaje</span>{cantidadItems > 0 && <span className="trip-count">{cantidadItems}</span>}
          </IonButton>}
          {(!usuario || (!tieneRol('OPERADOR') && !tieneRol('ADMIN','SUPER_ADMIN'))) && <IonButton aria-label="Publica tu negocio" onClick={() => navigate('/operadores')}>
            <IonIcon icon={businessOutline} slot="start"/><span className="gestion-text">Publica tu negocio</span>
          </IonButton>}
          {usuario && tieneRol('TURISTA') && <IonButton aria-label="Mis reservas" onClick={() => navigate('/reservas')}>
            <IonIcon icon={calendarOutline} slot="start"/><span className="gestion-text">Reservas</span>
          </IonButton>}
          {mostrarGestion && tieneRol('ADMIN','SUPER_ADMIN') &&
            <IonButton aria-label="Gestión de negocios" onClick={() => navigate('/gestion/negocios')}>
              <IonIcon icon={businessOutline} slot="start" /><span className="gestion-text">Gestión</span>
            </IonButton>}
          <IonButton aria-label={usuario ? 'Mi cuenta' : 'Iniciar sesión'} onClick={() => navigate(usuario ? '/mi-cuenta' : '/ingresar')}>
            <IonIcon icon={usuario ? personCircleOutline : logInOutline} slot="start" />
            <span className="gestion-text">{usuario ? 'Mi cuenta' : 'Ingresar'}</span>
          </IonButton>
        </IonButtons>
      </IonToolbar>
    </IonHeader>
  );
}
