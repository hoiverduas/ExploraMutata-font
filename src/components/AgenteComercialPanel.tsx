import { useCallback, useEffect, useState } from 'react';
import { IonButton, IonSpinner } from '@ionic/react';
import { agenteComercialApi } from '../services/agenteComercialApi';
import type { ActividadAgente, CanalAgente, ConfiguracionAgente, EjecucionAgente, EnvioAgente, AutorizacionAgente } from '../services/agenteComercialApi';
import type { Prospecto } from '../types/captacion';
import './AgenteComercialPanel.css';

const titulos: Record<ActividadAgente,string> = { RNT:'Investigación RNT', CORREO:'Correo comercial', WHATSAPP:'WhatsApp comercial' };
const fechaLocal = (fecha: string) => new Date(fecha).toLocaleString('es-CO', { timeZone:'America/Bogota' });
const mensajeError = (e: unknown) => e instanceof Error ? e.message : 'No se pudo completar la solicitud.';

export default function AgenteComercialPanel({ prospectos }: { prospectos: Prospecto[] }) {
  const [abierto,setAbierto] = useState(false);
  const [config,setConfig] = useState<ConfiguracionAgente[]>([]);
  const [historial,setHistorial] = useState<EjecucionAgente[]>([]);
  const [envios,setEnvios] = useState<EnvioAgente[]>([]);
  const [autorizaciones,setAutorizaciones] = useState<AutorizacionAgente[]>([]);
  const [id,setId] = useState('');
  const [canal,setCanal] = useState<CanalAgente>('CORREO');
  const [evidencia,setEvidencia] = useState('');
  const [confirmado,setConfirmado] = useState(false);
  const [ocupado,setOcupado] = useState(false);
  const [error,setError] = useState('');
  const [mensaje,setMensaje] = useState('');

  const cargar = useCallback(async () => {
    const [c,h,e,a] = await Promise.all([
      agenteComercialApi.configuraciones(),agenteComercialApi.historial(),
      agenteComercialApi.envios(),agenteComercialApi.autorizaciones(),
    ]);
    setConfig(c); setHistorial(h); setEnvios(e); setAutorizaciones(a);
  }, []);

  const ejecutar = async (accion: () => Promise<unknown>, texto: string) => {
    setOcupado(true); setError(''); setMensaje('');
    try { await accion(); await cargar(); setMensaje(texto); }
    catch(e) { setError(mensajeError(e)); }
    finally { setOcupado(false); }
  };

  useEffect(() => {
    if (!abierto) return;
    setOcupado(true); setError('');
    void cargar().catch(e=>setError(mensajeError(e))).finally(()=>setOcupado(false));
  },[abierto,cargar]);

  const cambiar = (actividad: ActividadAgente, cambio: Partial<ConfiguracionAgente>) =>
    setConfig(v=>v.map(c=>c.actividad===actividad?{...c,...cambio}:c));

  const seleccion = prospectos.find(p=>p.id===id);
  const vigente = Boolean(seleccion?.fechaConsentimiento && !seleccion.fechaRevocacion &&
      (canal==='CORREO'?seleccion.correo:seleccion.telefono));
  const autorizado = autorizaciones.some(a=>a.prospectoId===id && a.canal===canal);

  return <section className="gestion-form-panel captacion-admin-panel agente-comercial">
    <div className="agente-cabecera">
      <div><span className="eyebrow">AUTOMATIZACIÓN COMERCIAL</span><h2>Agente de captación</h2>
        <p>Programa la investigación y el contacto autorizado. Horarios de Colombia.</p></div>
      <IonButton fill="outline" disabled={ocupado} onClick={()=>setAbierto(v=>!v)}>{abierto?'Ocultar agente':'Administrar agente'}</IonButton>
    </div>
    {abierto && <>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {mensaje && <div className="notice-success" role="status">{mensaje}</div>}
      {ocupado && <div role="status"><IonSpinner/> Procesando…</div>}
      <div className="agente-tarjetas">
        {config.map(c=><form key={c.actividad} className="agente-tarjeta" onSubmit={e=>{
          e.preventDefault();
          if(c.activo && c.actividad!=='RNT' && !window.confirm('¿Activar el contacto comercial programado solo para prospectos con autorización vigente por este canal?')) return;
          void ejecutar(()=>agenteComercialApi.configurar(c),'Configuración guardada.');
        }}>
          <h3>{titulos[c.actividad]}</h3>
          <p>Proveedor: {c.actividad==='RNT'?'Registro Nacional de Turismo':c.actividad==='CORREO'?'Brevo':'OpenWA'}</p>
          <p>{c.disponible?'Disponible':'Proveedor comercial pendiente de habilitar en servidor'}</p>
          <label className="agente-check"><input type="checkbox" checked={c.activo} disabled={ocupado||(!c.disponible&&!c.activo)}
            onChange={e=>cambiar(c.actividad,{activo:e.target.checked})}/> Activar programación</label>
          <label>Hora de ejecución<input type="time" required value={c.hora} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{hora:e.target.value})}/></label>
          <label>Límite diario<input type="number" required min={1} max={30} value={c.limite} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{limite:e.target.valueAsNumber})}/></label>
          {c.actividad!=='RNT'&&<label>Seguimiento (días)<input type="number" required min={7} max={90} value={c.seguimientoDias} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{seguimientoDias:e.target.valueAsNumber})}/></label>}
          <IonButton type="submit" disabled={ocupado || (c.activo&&!c.disponible)}>Guardar {titulos[c.actividad]}</IonButton>
        </form>)}
      </div>
      <p>Una ejecución por actividad y día. Máximo un contacto inicial y un seguimiento por canal; los envíos inciertos no se reintentan automáticamente.</p>
      <form className="agente-autorizacion" onSubmit={e=>{
        e.preventDefault();
        if(!vigente||!confirmado||!evidencia.trim())return;
        void ejecutar(async()=>{await agenteComercialApi.autorizar(id,canal,evidencia.trim());setEvidencia('');setConfirmado(false);},'Consentimiento comercial registrado.');
      }}>
        <h3>Autorización comercial por canal</h3>
        <p>Los registros públicos RNT no autorizan publicidad. Registra primero el contacto autorizado en el CRM y luego su permiso comercial específico.</p>
        <label>Prospecto de esta página<select value={id} disabled={ocupado} onChange={e=>{setId(e.target.value);setEvidencia('');setConfirmado(false);}}>
          <option value="">Selecciona un negocio</option>
          {prospectos.map(p=><option key={p.id} value={p.id}>{p.nombreNegocio}</option>)}
        </select></label>
        <label>Canal<select value={canal} disabled={ocupado} onChange={e=>{setCanal(e.target.value as CanalAgente);setEvidencia('');setConfirmado(false);}}>
          <option value="CORREO">Correo</option><option value="WHATSAPP">WhatsApp</option></select></label>
        {seleccion&&<p>{autorizado?'Autorización comercial vigente':vigente?'Contacto registrado, falta consentimiento comercial':'Sin contacto autorizado para este canal'}</p>}
        <label>Referencia verificable del consentimiento comercial<textarea required maxLength={500} value={evidencia} disabled={ocupado||!vigente} onChange={e=>setEvidencia(e.target.value)}/></label>
        <label className="agente-check"><input type="checkbox" checked={confirmado} disabled={ocupado||!vigente} onChange={e=>setConfirmado(e.target.checked)}/>
          Confirmo que el negocio autorizó recibir invitaciones comerciales y seguimiento por este canal.</label>
        <div>
          <IonButton type="submit" disabled={ocupado||!vigente||!confirmado||!evidencia.trim()}>Registrar permiso comercial</IonButton>
          {autorizado&&<IonButton color="danger" fill="outline" disabled={ocupado} onClick={()=>void ejecutar(()=>agenteComercialApi.revocar(id,canal),'Permiso comercial revocado.')}>Revocar permiso</IonButton>}
        </div>
      </form>
      <div className="agente-cabecera"><h3>Historial de ejecuciones</h3><IonButton fill="outline" disabled={ocupado} onClick={()=>void ejecutar(()=>Promise.resolve(),'Historial actualizado.')}>Actualizar</IonButton></div>
      <div className="agente-tabla"><table><thead><tr><th>Fecha</th><th>Actividad</th><th>Estado</th><th>Procesados</th><th>Exitosos</th></tr></thead>
        <tbody>{historial.map(h=><tr key={h.actividad+h.dia}><td>{h.dia}</td><td>{titulos[h.actividad]}</td><td>{h.estado}</td><td>{h.procesados}</td><td>{h.exitosos}</td></tr>)}</tbody></table></div>
      {!historial.length&&<p>Sin ejecuciones registradas.</p>}
      <h3>Últimos intentos comerciales</h3>
      <p>Aceptado indica recepción por el proveedor, no entrega ni lectura. Registra manualmente respuestas y bajas en el CRM.</p>
      <div className="agente-tabla"><table><thead><tr><th>Prospecto</th><th>Canal</th><th>Etapa</th><th>Estado</th><th>Fecha</th></tr></thead>
        <tbody>{envios.map(e=><tr key={e.prospectoId+e.canal+e.paso}><td>{prospectos.find(p=>p.id===e.prospectoId)?.nombreNegocio??e.prospectoId}</td><td>{titulos[e.canal]}</td><td>{e.paso===1?'Invitación':'Seguimiento'}</td><td>{e.estado}</td><td>{fechaLocal(e.fecha)}</td></tr>)}</tbody></table></div>
      {!envios.length&&<p>Sin intentos de envío.</p>}
    </>}
  </section>;
}
