import { IonButton, IonContent, IonPage, IonSpinner, useIonViewWillEnter } from '@ionic/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import BrandHeader from '../components/BrandHeader';
import InvestigacionRntPanel from '../components/InvestigacionRntPanel';
import AgenteComercialPanel from '../components/AgenteComercialPanel';
import { captacionApi } from '../services/captacionApi';
import { categoriasProspecto, estadosProspecto, origenesProspecto } from '../types/captacion';
import type { CategoriaProspecto, EstadoProspecto, OrigenProspecto, Prospecto } from '../types/captacion';
import './CaptacionAdminPage.css';

const limite = 50;
const inicial = { nombreNegocio: '', municipio: 'Mutatá', categoria: 'HOSPEDAJE' as CategoriaProspecto, origen: 'MANUAL' as OrigenProspecto };
const contactoInicial = { correo: '', telefono: '', evidenciaConsentimiento: '' };
const etiqueta = (valor: string) => (({ GUIA: 'Guía', VIDA_NOCTURNA: 'Vida nocturna', CAMPANA: 'Campaña', RNT: 'RNT' } as Record<string, string>)[valor] ?? valor.charAt(0) + valor.slice(1).toLowerCase());
const autorizado = (p: Prospecto) => Boolean(p.fechaConsentimiento && !p.fechaRevocacion && (p.correo || p.telefono));

export default function CaptacionAdminPage() {
  const [datos, setDatos] = useState<Prospecto[]>([]);
  const [estado, setEstado] = useState<EstadoProspecto | ''>('');
  const [pagina, setPagina] = useState(0);
  const [form, setForm] = useState(inicial);
  const [contacto, setContacto] = useState(contactoInicial);
  const [seleccion, setSeleccion] = useState<Prospecto | null>(null);
  const [mostrarNuevo, setMostrarNuevo] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const revision = useRef(0);

  const cargar = useCallback(async () => {
    const actual = ++revision.current;
    setCargando(true); setError('');
    try { const resultado = await captacionApi.listar(estado, pagina, limite); if (actual === revision.current) setDatos(resultado); }
    catch (err) { if (actual === revision.current) { setDatos([]); setError(err instanceof Error ? err.message : 'No se pudo consultar la captación.'); } }
    finally { if (actual === revision.current) setCargando(false); }
  }, [estado, pagina]);
  useEffect(() => { void cargar(); return () => { revision.current++; }; }, [cargar]);
  useIonViewWillEnter(() => { void cargar(); }, [cargar]);

  const ejecutar = async (accion: () => Promise<unknown>, texto: string) => {
    setGuardando(true); setError(''); setMensaje('');
    try { await accion(); await cargar(); setMensaje(texto); }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.'); }
    finally { setGuardando(false); }
  };

  const crear = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void ejecutar(async () => {
      await captacionApi.crear({ ...form, nombreNegocio: form.nombreNegocio.trim(), municipio: form.municipio.trim(), correo: null, telefono: null, evidenciaConsentimiento: null });
      setForm(inicial); setMostrarNuevo(false);
    }, 'Prospecto registrado.');
  };

  const registrarAutorizacion = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!seleccion || (!contacto.correo.trim() && !contacto.telefono.trim()) || !contacto.evidenciaConsentimiento.trim()) { setError('Indica un canal y la evidencia de autorización.'); return; }
    const id = seleccion.id;
    void ejecutar(async () => {
      await captacionApi.autorizar(id, { correo: contacto.correo.trim() || null, telefono: contacto.telefono.trim() || null, evidenciaConsentimiento: contacto.evidenciaConsentimiento.trim() });
      setSeleccion(null); setContacto(contactoInicial);
    }, 'Autorización registrada.');
  };

  return <IonPage><BrandHeader title="Captación de operadores"/><IonContent fullscreen>
    <main className="page-width gestion-page captacion-admin">
      <div className="gestion-heading"><div><span className="eyebrow">GESTIÓN COMERCIAL</span><h1>Captación de <em>operadores.</em></h1><p>Identifica negocios, registra sus autorizaciones y realiza seguimiento a su vinculación.</p></div>
        <IonButton className="btn-explora" disabled={guardando} onClick={() => { setMostrarNuevo(v => !v); setSeleccion(null); }}>{mostrarNuevo ? 'Cerrar formulario' : 'Nuevo prospecto'}</IonButton></div>
      <div className="captacion-admin-resumen">
        <article><span>Prospectos en esta página</span><strong>{datos.length}</strong></article>
        <article><span>Con autorización vigente</span><strong>{datos.filter(autorizado).length}</strong></article>
        <article><span>Vinculados en esta página</span><strong>{datos.filter(p => p.estado === 'VINCULADO').length}</strong></article>
      </div>
      <AgenteComercialPanel prospectos={datos} alActualizar={cargar}/>
      <InvestigacionRntPanel prospectos={datos} alImportar={cargar}/>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {mensaje && <div className="notice-success" role="status">{mensaje}</div>}
      {mostrarNuevo && <section className="gestion-form-panel captacion-admin-panel">
        <h2>Registrar negocio identificado</h2><p>No agregues datos de contacto hasta contar con autorización.</p>
        <form className="auth-form" onSubmit={crear}>
          <div className="captacion-admin-campos">
            <label>Nombre del negocio<input required maxLength={160} value={form.nombreNegocio} onChange={e=>setForm(v=>({...v,nombreNegocio:e.target.value}))}/></label>
            <label>Municipio<input required maxLength={100} value={form.municipio} onChange={e=>setForm(v=>({...v,municipio:e.target.value}))}/></label>
            <label>Categoría<select value={form.categoria} onChange={e=>setForm(v=>({...v,categoria:e.target.value as CategoriaProspecto}))}>{categoriasProspecto.map(c=><option key={c} value={c}>{etiqueta(c)}</option>)}</select></label>
            <label>Origen<select value={form.origen} onChange={e=>setForm(v=>({...v,origen:e.target.value as OrigenProspecto}))}>{origenesProspecto.map(o=><option key={o} value={o}>{etiqueta(o)}</option>)}</select></label>
          </div>
          <IonButton type="submit" disabled={guardando}>Guardar prospecto</IonButton>
        </form>
      </section>}
      {seleccion && <section className="gestion-form-panel captacion-admin-panel">
        <h2>Autorización de contacto · {seleccion.nombreNegocio}</h2>
        <p>Registra solo canales autorizados y una referencia verificable de la autorización. No incluyas información sensible en la evidencia.</p>
        <form className="auth-form" onSubmit={registrarAutorizacion}>
          <div className="captacion-admin-campos">
            <label>Correo autorizado<input type="email" maxLength={254} value={contacto.correo} onChange={e=>setContacto(v=>({...v,correo:e.target.value}))}/></label>
            <label>Teléfono autorizado<input type="tel" pattern="[+]?[0-9]{7,15}" maxLength={16} placeholder="+573001234567" value={contacto.telefono} onChange={e=>setContacto(v=>({...v,telefono:e.target.value}))}/></label>
          </div>
          <label>Referencia de autorización<textarea required maxLength={500} rows={3} value={contacto.evidenciaConsentimiento} onChange={e=>setContacto(v=>({...v,evidenciaConsentimiento:e.target.value}))}/></label>
          <div><IonButton type="submit" disabled={guardando}>Guardar autorización</IonButton><IonButton fill="outline" disabled={guardando} onClick={()=>{setSeleccion(null);setContacto(contactoInicial);}}>Cancelar</IonButton></div>
        </form>
      </section>}
      <div className="gestion-form-panel captacion-admin-filtro">
        <label className="cambio-label">Estado<select disabled={guardando} value={estado} onChange={e=>{setPagina(0);setEstado(e.target.value as EstadoProspecto | '');}}><option value="">Todos</option>{estadosProspecto.map(s=><option key={s} value={s}>{etiqueta(s)}</option>)}</select></label>
        <IonButton fill="outline" disabled={cargando || guardando} onClick={()=>void cargar()}>Actualizar</IonButton>
      </div>
      {cargando ? <div className="loading-state"><IonSpinner/> Cargando prospectos…</div> : <div className="negocios-list">
        {datos.map(p=><article key={p.id} className="negocio-row captacion-admin-fila">
          <div className="negocio-row-main"><h2>{p.nombreNegocio}</h2><p>{p.municipio} · {etiqueta(p.categoria)} · {etiqueta(p.origen)}</p>{p.codigoRnt && <small>RNT: {p.codigoRnt} · Fuente oficial</small>}<small>Registrado: {new Date(p.fechaCreacion).toLocaleDateString('es-CO')}</small>
            <p className={autorizado(p) ? 'captacion-contacto-si' : 'captacion-contacto-no'}>{autorizado(p) ? 'Contacto autorizado' : p.fechaRevocacion ? 'Autorización revocada' : 'Sin autorización de contacto'}</p>
            {autorizado(p) && <><p>{[p.correo,p.telefono].filter(Boolean).join(' · ')}</p><small>Autorización: {p.fechaConsentimiento ? new Date(p.fechaConsentimiento).toLocaleDateString('es-CO') : ''}</small></>}
          </div>
          <div className="negocio-row-right">
            <label className="cambio-label">Estado comercial<select disabled={guardando} value={p.estado} onChange={e=>{const nuevo=e.target.value as EstadoProspecto;void ejecutar(()=>captacionApi.actualizarEstado(p.id,nuevo),'Estado actualizado.');}}>{estadosProspecto.map(s=><option key={s} value={s} disabled={s==='CONTACTADO' && !autorizado(p) && p.estado!==s}>{etiqueta(s)}</option>)}</select></label>
            <div className="negocio-row-actions"><IonButton size="small" fill="outline" disabled={guardando} onClick={()=>{setMostrarNuevo(false);setSeleccion(p);setContacto({correo:p.correo??'',telefono:p.telefono??'',evidenciaConsentimiento:''});}}>Registrar autorización</IonButton>
              {autorizado(p) && <IonButton size="small" fill="outline" color="danger" disabled={guardando} onClick={()=>{if(window.confirm('¿Revocar el contacto y eliminar sus canales autorizados?'))void ejecutar(()=>captacionApi.revocar(p.id),'Autorización revocada.');}}>Revocar contacto</IonButton>}</div>
          </div>
        </article>)}
        {!datos.length && !error && <p className="empty-state">No hay prospectos en este filtro.</p>}
      </div>}
      <div className="captacion-admin-paginacion"><IonButton fill="outline" disabled={pagina===0 || cargando || guardando} onClick={()=>setPagina(p=>p-1)}>Anterior</IonButton><span>Página {pagina+1}</span><IonButton fill="outline" disabled={datos.length<limite || cargando || guardando} onClick={()=>setPagina(p=>p+1)}>Siguiente</IonButton></div>
    </main>
  </IonContent></IonPage>;
}
