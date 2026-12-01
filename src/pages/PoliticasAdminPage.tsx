import { IonButton, IonContent, IonPage, IonSpinner, useIonViewWillEnter } from '@ionic/react';
import { useCallback, useState } from 'react';
import BrandHeader from '../components/BrandHeader';
import DocumentoLegalModal from '../components/legal/DocumentoLegalModal';
import { privacidadApi, type VersionLegal, type PublicarDocumentos } from '../services/privacidadApi';
import '../components/legal/legal.css';

const inicial: PublicarDocumentos = { version: '', terminos: '', tratamientoDatos: '', cookies: '', revisionConfirmada: false };
const campos = [
  { key: 'terminos', tipo: 'TERMINOS', titulo: 'Términos y condiciones' },
  { key: 'tratamientoDatos', tipo: 'TRATAMIENTO_DATOS', titulo: 'Tratamiento de datos personales' },
  { key: 'cookies', tipo: 'COOKIES', titulo: 'Cookies y almacenamiento' },
] as const;

export default function PoliticasAdminPage() {
  const [historial, setHistorial] = useState<VersionLegal[]>([]);
  const [form, setForm] = useState<PublicarDocumentos>(inicial);
  const [abierto, setAbierto] = useState<VersionLegal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const cargar = useCallback(async () => {
    setCargando(true); setError('');
    try { setHistorial(await privacidadApi.historial()); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo consultar el historial.'); }
    finally { setCargando(false); }
  }, []);
  useIonViewWillEnter(() => { void cargar(); }, [cargar]);
  const vigentes = historial.filter(d => d.vigente);
  const valido = /^\d+\.\d+(\.\d+)?$/.test(form.version) && form.version.length <= 40
    && campos.every(c => !!form[c.key].trim() && form[c.key].length <= 100000)
    && form.revisionConfirmada && !historial.some(d => d.version === form.version);
  async function publicar() {
    if (!valido || guardando || cargando) return;
    setGuardando(true); setError(''); setMensaje('');
    try {
      await privacidadApi.publicar(form);
      setForm(inicial);
      setMensaje('Los tres documentos se publicaron correctamente.');
      await cargar();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron publicar los documentos.'); }
    finally { setGuardando(false); }
  }
  function copiarUltimos() {
    const siguiente = { ...inicial, version: form.version };
    for (const c of campos) siguiente[c.key] = (historial.find(d => d.tipo === c.tipo && d.vigente) ?? historial.find(d => d.tipo === c.tipo))?.contenido ?? '';
    setForm(siguiente);
  }
  return <IonPage><BrandHeader title="Políticas legales"/><IonContent fullscreen>
    <main className="page-width profile-page legal-admin">
      <span className="eyebrow">SUPER ADMIN · PRIVACIDAD</span>
      <h1>Documentos <em>legales.</em></h1>
      <p>Consulta versiones anteriores y publica documentos previamente revisados. El historial de aceptaciones se conserva.</p>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {mensaje && <p role="status">{mensaje}</p>}
      {cargando ? <p role="status"><IonSpinner/> Consultando documentos…</p> : <>
        {vigentes.length < 3 && <div className="notice-error" role="status">Faltan políticas vigentes. El registro público requiere términos y tratamiento de datos vigentes.</div>}
        <section className="profile-actions">
          <h2>Versiones vigentes</h2>
          {vigentes.length === 0 && <p>No hay documentos publicados.</p>}
          {vigentes.map(d => <button key={d.tipo} type="button" className="profile-action profile-action-button" onClick={() => setAbierto(d)}>{d.titulo} · {d.version}<span>→</span></button>)}
        </section>
        <section className="profile-actions">
          <h2>Publicar nueva versión</h2>
          <p>Los tres documentos se publican juntos. Esta acción reemplaza las versiones vigentes, pero nunca modifica las anteriores.</p>
          <IonButton fill="outline" disabled={guardando || historial.length === 0} onClick={copiarUltimos}>Copiar textos anteriores</IonButton>
          <form className="auth-form" onSubmit={e => { e.preventDefault(); void publicar(); }}>
            <label>Versión nueva *<input required maxLength={40} placeholder="Ej. 1.0" value={form.version} disabled={guardando} onChange={e => setForm(f => ({...f,version:e.target.value,revisionConfirmada:false}))}/></label>
            {campos.map(c => <label key={c.key}>{c.titulo} *<textarea required rows={12} maxLength={100000} value={form[c.key]} disabled={guardando} onChange={e => setForm(f => ({...f,[c.key]:e.target.value,revisionConfirmada:false}))}/></label>)}
            <label className="legal-check"><input type="checkbox" checked={form.revisionConfirmada} disabled={guardando} onChange={e => setForm(f => ({...f,revisionConfirmada:e.target.checked}))}/> Confirmo que los tres documentos están completos, revisados y autorizados para su publicación. Verifiqué los datos del responsable, los canales de atención y el inventario de tecnologías.</label>
            <IonButton type="submit" className="btn-explora" expand="block" disabled={!valido || guardando}>{guardando ? 'Publicando…' : 'Publicar documentos legales'}</IonButton>
          </form>
        </section>
        <section className="profile-actions">
          <h2>Historial de versiones</h2>
          {historial.map(d => <button type="button" key={d.tipo + ':' + d.version} className="profile-action profile-action-button" onClick={() => setAbierto(d)}>
            <span>{d.titulo} · {d.version}<br/><small>{d.vigente ? 'Vigente' : d.fechaPublicacion ? 'Histórica' : 'Borrador'} · {new Date(d.fechaPublicacion ?? d.fecha).toLocaleDateString('es-CO')}</small></span><span>→</span>
          </button>)}
        </section>
      </>}
    </main>
  </IonContent><DocumentoLegalModal documento={abierto} cerrar={() => setAbierto(null)}/></IonPage>;
}
