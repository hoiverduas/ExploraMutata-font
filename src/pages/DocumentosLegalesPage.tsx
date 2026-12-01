import { IonPage, IonContent, IonButton } from '@ionic/react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import BrandHeader from '../components/BrandHeader';
import { privacidadApi, type DocumentoLegal, type TipoDocumento } from '../services/privacidadApi';
import '../components/legal/legal.css';

const tipos: Record<string, TipoDocumento> = { terminos: 'TERMINOS', privacidad: 'TRATAMIENTO_DATOS', cookies: 'COOKIES' };
export default function DocumentosLegalesPage() {
  const { tipo } = useParams();
  const [documento, setDocumento] = useState<DocumentoLegal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let activo = true;
    setDocumento(null); setCargando(true);
    privacidadApi.documentos().then(lista => {
      if (activo) setDocumento(lista.find(d => d.tipo === tipos[tipo ?? '']) ?? null);
    }).catch(() => { if (activo) setDocumento(null); }).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [tipo, intento]);
  return <IonPage><BrandHeader mostrarGestion={false}/><IonContent fullscreen>
    <main className="legal-public">
      {cargando ? <p role="status">Consultando documento…</p> : documento ? <>
        <h1>{documento.titulo}</h1>
        <p className="legal-version">Versión {documento.version} · {new Date(documento.fecha).toLocaleDateString('es-CO')}</p>
        <article className="legal-text">{documento.contenido}</article>
      </> : <><h1>Documento no disponible</h1><p>Inténtalo nuevamente más tarde.</p><IonButton onClick={() => setIntento(n => n + 1)}>Reintentar</IonButton></>}
    </main>
  </IonContent></IonPage>;
}
