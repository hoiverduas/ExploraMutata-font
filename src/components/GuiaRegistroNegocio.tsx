import { IonIcon } from '@ionic/react';
import { bookOutline, openOutline } from 'ionicons/icons';
import './GuiaRegistroNegocio.css';

const titulo = '¿Cómo registrar mi negocio?';

export default function GuiaRegistroNegocio({ soloTexto = false }: { soloTexto?: boolean }) {
  return (
    <a
      className={soloTexto ? undefined : 'guia-registro-negocio'}
      href="/guias/como-registrar-mi-negocio.pdf"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${titulo} Guía en PDF, se abre en otra pestaña`}
    >
      {soloTexto ? `${titulo} (PDF)` : (
        <>
          <IonIcon icon={bookOutline} aria-hidden="true" />
          <span>{titulo}</span>
          <span className="guia-registro-formato">PDF</span>
          <IonIcon icon={openOutline} aria-hidden="true" />
        </>
      )}
    </a>
  );
}
