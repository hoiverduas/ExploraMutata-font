import { IonModal, IonHeader, IonToolbar, IonTitle, IonContent, IonFooter, IonButton } from '@ionic/react';
import type { DocumentoLegal } from '../../services/privacidadApi';
import './legal.css';

interface Props {
  documento: DocumentoLegal | null;
  cerrar: () => void;
  aceptar?: (documento: DocumentoLegal) => void;
}
export default function DocumentoLegalModal({ documento, cerrar, aceptar }: Props) {
  return <IonModal isOpen={!!documento} onDidDismiss={cerrar} className="legal-modal" aria-label={documento?.titulo ?? 'Documento legal'}>
    {documento && <>
      <IonHeader><IonToolbar><IonTitle>{documento.titulo}</IonTitle></IonToolbar></IonHeader>
      <IonContent className="ion-padding">
        <p className="legal-version">Versión {documento.version} · {new Date(documento.fecha).toLocaleDateString('es-CO')}</p>
        <article className="legal-text">{documento.contenido}</article>
      </IonContent>
      <IonFooter className="legal-actions">
        {aceptar && <IonButton expand="block" className="btn-explora" onClick={() => aceptar(documento)}>{documento.tipo === 'TRATAMIENTO_DATOS' ? 'He leído y autorizo' : 'He leído y acepto'}</IonButton>}
        <IonButton expand="block" fill="clear" onClick={cerrar}>{aceptar ? 'Cerrar sin aceptar' : 'Cerrar'}</IonButton>
      </IonFooter>
    </>}
  </IonModal>;
}
