import { useCallback, useEffect, useState } from 'react';
import { IonButton, IonSpinner } from '@ionic/react';
import { agenteComercialApi } from '../services/agenteComercialApi';
import type { ActividadAgente, CanalAgente, ConfiguracionAgente, EjecucionAgente, EnvioAgente, AutorizacionAgente, ResumenAgente, FuenteAgente, PlantillaAgente, VistaPreviaAgente, SolicitudConsentimiento } from '../services/agenteComercialApi';
import type { Prospecto } from '../types/captacion';
import './AgenteComercialPanel.css';
import InvestigacionWebPanel from './InvestigacionWebPanel';
import InvitacionesComercialesPanel from './InvitacionesComercialesPanel';

const titulos: Record<ActividadAgente,string> = { RNT:'Investigación RNT', WEB:'Investigación web', CORREO:'Correo comercial', WHATSAPP:'WhatsApp comercial' };
const comercial = (a:ActividadAgente): a is CanalAgente => a==='CORREO'||a==='WHATSAPP';
const enlaceSeguro = (v:string) => { try { const u=new URL(v); return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password; } catch { return false; } };
const fechaLocal = (fecha: string) => new Date(fecha).toLocaleString('es-CO', { timeZone:'America/Bogota' });
const mensajeError = (e: unknown) => e instanceof Error ? e.message : 'No se pudo completar la solicitud.';

export default function AgenteComercialPanel({ prospectos, alActualizar }: { prospectos: Prospecto[]; alActualizar:()=>Promise<void> }) {
  const [abierto,setAbierto] = useState(false);
  const [config,setConfig] = useState<ConfiguracionAgente[]>([]);
  const [historial,setHistorial] = useState<EjecucionAgente[]>([]);
  const [envios,setEnvios] = useState<EnvioAgente[]>([]);
  const [autorizaciones,setAutorizaciones] = useState<AutorizacionAgente[]>([]);
  const [resumen,setResumen] = useState<ResumenAgente|null>(null);
  const [fuentes,setFuentes] = useState<FuenteAgente[]>([]);
  const [plantillas,setPlantillas] = useState<PlantillaAgente[]>([]);
  const [pruebas,setPruebas] = useState<Record<CanalAgente,boolean>>({CORREO:false,WHATSAPP:false});
  const [vista,setVista] = useState<VistaPreviaAgente|null>(null);
  const [solicitudes,setSolicitudes] = useState<SolicitudConsentimiento[]>([]);
  const [prospectoEnlace,setProspectoEnlace] = useState('');
  const [enlaceConsentimiento,setEnlaceConsentimiento] = useState('');
  const [revisionConsentimiento,setRevisionConsentimiento] = useState<Record<string,string>>({});
  const [id,setId] = useState('');
  const [canal,setCanal] = useState<CanalAgente>('CORREO');
  const [evidencia,setEvidencia] = useState('');
  const [confirmado,setConfirmado] = useState(false);
  const [ocupado,setOcupado] = useState(false);
  const [error,setError] = useState('');
  const [mensaje,setMensaje] = useState('');

  const cargar = useCallback(async () => {
    const [c,h,e,a,r,f,p,t,sol] = await Promise.all([
      agenteComercialApi.configuraciones(),agenteComercialApi.historial(),
      agenteComercialApi.envios(),agenteComercialApi.autorizaciones(),
      agenteComercialApi.resumen(),agenteComercialApi.fuentes(),agenteComercialApi.plantillas(),agenteComercialApi.pruebas(),agenteComercialApi.consentimientos(),
    ]);
    setConfig(c); setHistorial(h); setEnvios(e); setAutorizaciones(a); setResumen(r); setFuentes(f); setPlantillas(p); setPruebas(t); setSolicitudes(sol);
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
      {resumen&&<div className="agente-metricas">
        {([['Prospectos',resumen.prospectos],['Autorizados comercialmente',resumen.autorizados],['Coincidencias públicas',resumen.fuentes],['Aceptados por proveedor',resumen.aceptados],['Inciertos / reservados',resumen.inciertos],['Destinos con baja',resumen.bajas],['Respuestas por revisar',resumen.respuestas],['Vinculados',resumen.vinculados]] as [string,number][]).map(([nombre,total])=><article key={nombre}><span>{nombre}</span><strong>{total}</strong></article>)}
      </div>}
      <InvitacionesComercialesPanel plantillas={plantillas} />
      <div className="agente-tarjetas">
        {config.map(c=><form key={c.actividad} className="agente-tarjeta" onSubmit={e=>{
          e.preventDefault();
          if(c.activo && comercial(c.actividad) && !window.confirm('¿Activar únicamente el seguimiento programado para prospectos con autorización vigente? Requiere que la gestión de respuestas y bajas esté verificada en servidor.')) return;
          void ejecutar(()=>agenteComercialApi.configurar(c),'Configuración guardada.');
        }}>
          <h3>{titulos[c.actividad]}</h3>
          <p>Proveedor: {c.actividad==='RNT'?'Registro Nacional de Turismo':c.actividad==='WEB'?'Brave Search / OpenStreetMap':c.actividad==='CORREO'?'Brevo':'OpenWA'}</p>
          <p>{c.disponible?'Disponible':'Proveedor pendiente de habilitar en servidor'}</p>
          <label className="agente-check"><input type="checkbox" checked={c.activo} disabled={ocupado||(!c.disponible&&!c.activo)}
            onChange={e=>cambiar(c.actividad,{activo:e.target.checked})}/> Activar programación</label>
          <label>Hora de ejecución<input type="time" required value={c.hora} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{hora:e.target.value})}/></label>
          <label>Límite diario<input type="number" required min={1} max={30} value={c.limite} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{limite:e.target.valueAsNumber})}/></label>
          {comercial(c.actividad)&&<label>Seguimiento (días)<input type="number" required min={7} max={90} value={c.seguimientoDias} disabled={ocupado}
            onChange={e=>cambiar(c.actividad,{seguimientoDias:e.target.valueAsNumber})}/></label>}
          <IonButton type="submit" disabled={ocupado || (c.activo&&!c.disponible)}>Guardar {titulos[c.actividad]}</IonButton>
          <IonButton type="button" fill="outline" disabled={ocupado||!c.activo||!c.disponible} onClick={()=>{
            if(!window.confirm(comercial(c.actividad)?'¿Ejecutar el seguimiento de invitaciones anteriores con autorización vigente? Consume la ejecución de hoy.':'¿Ejecutar la investigación guardada ahora? Consume la ejecución de hoy.'))return;
            void ejecutar(async()=>{const resultado=await agenteComercialApi.ejecutar(c.actividad); await alActualizar(); if(resultado.estado==='FALLIDA') throw new Error('La ejecución de hoy falló. Revisa el historial.');},'Solicitud registrada. El agente la procesa en su siguiente ciclo; actualiza el historial. Si ya se ejecutó hoy no se repite.');
          }}>{comercial(c.actividad)?'Ejecutar seguimiento':'Ejecutar ahora'}</IonButton>
        </form>)}
      </div>
      <p>Una ejecución ordinaria por actividad y día. Las investigaciones fallidas de hoy se pueden reintentar desde el historial. Ejecutar ahora usa la configuración guardada y el siguiente ciclo del agente. Las invitaciones iniciales solo se encolan desde el nuevo panel de selección. Los horarios comerciales son únicamente para seguimiento verificado. Máximo una invitación y un seguimiento por canal; los envíos inciertos no se reintentan automáticamente.</p>
      <section className="agente-autorizacion">
        <h3>Pruebas técnicas</h3>
        <p>Solo envía a destinos propios configurados en AWS; no usa prospectos ni activa campañas. Un intento por canal y día.</p>
        {(['CORREO','WHATSAPP'] as CanalAgente[]).map(c=><IonButton key={c} fill="outline" disabled={ocupado||!pruebas[c]} onClick={()=>{
          if(!window.confirm('¿Enviar una prueba técnica al destino propio configurado en AWS?'))return;
          void ejecutar(async()=>{const r=await agenteComercialApi.probar(c);if(r.estado!=='ACEPTADO')throw new Error('Resultado incierto. No repetir automáticamente.');},'Prueba aceptada por el proveedor. Confirma la recepción.');
        }}>Probar {titulos[c]}</IonButton>)}
        {(!pruebas.CORREO||!pruebas.WHATSAPP)&&<p>Los botones deshabilitados requieren configurar el destino de prueba correspondiente en AWS.</p>}
      </section>
      <section className="agente-autorizacion">
        <h3>Plantillas comerciales</h3>
        <p>El agente agrega el saludo, el enlace de operadores y la opción de baja. Guarda antes de visualizar.</p>
        <div className="agente-tarjetas">{plantillas.map(p=><form className="agente-tarjeta" key={p.canal+p.paso} onSubmit={e=>{e.preventDefault();void ejecutar(()=>agenteComercialApi.guardarPlantilla(p),'Plantilla guardada.');}}>
          <h4>{titulos[p.canal]} · {p.paso===1?'Invitación':'Seguimiento'}</h4>
          {p.canal==='CORREO'&&<label>Asunto<input required maxLength={160} value={p.asunto} disabled={ocupado} onChange={e=>setPlantillas(v=>v.map(x=>x.canal===p.canal&&x.paso===p.paso?{...x,asunto:e.target.value}:x))}/></label>}
          <label>Mensaje<textarea required maxLength={1200} value={p.texto} disabled={ocupado} onChange={e=>setPlantillas(v=>v.map(x=>x.canal===p.canal&&x.paso===p.paso?{...x,texto:e.target.value}:x))}/></label>
          <IonButton type="submit" disabled={ocupado}>Guardar plantilla</IonButton>
          <IonButton type="button" fill="outline" disabled={ocupado} onClick={()=>void ejecutar(async()=>{setVista(await agenteComercialApi.vistaPrevia(p));},'Vista previa de la plantilla guardada.')}>Vista previa</IonButton>
        </form>)}</div>
        {vista&&<div className="agente-tarjeta"><strong>{vista.asunto||'Mensaje WhatsApp'}</strong><p>{vista.texto}</p><IonButton fill="clear" onClick={()=>setVista(null)}>Cerrar vista previa</IonButton></div>}
      </section>
      <section className="agente-autorizacion">
        <h3>Investigación de fuentes públicas — OpenStreetMap</h3>
        <p>Coincidencias sugeridas para revisar, no autorizaciones de contacto. Fuente: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© colaboradores de OpenStreetMap</a>. Los sitios y redes pueden no estar disponibles o no corresponder al negocio.</p>
        <div className="agente-tabla"><table><thead><tr><th>Negocio</th><th>Resultado</th><th>Fuentes y enlaces</th><th>Consulta</th></tr></thead><tbody>
          {fuentes.map(f=><tr key={f.prospectoId}><td>{prospectos.find(p=>p.id===f.prospectoId)?.nombreNegocio??f.prospectoId}</td><td>{f.estado}</td><td>{([['Fuente OSM',f.fuente],['Sitio web',f.sitio],['Instagram',f.instagram],['Facebook',f.facebook]] as [string,string][]).filter(([,v])=>enlaceSeguro(v)).map(([nombre,v])=><p key={nombre}><a href={v} target="_blank" rel="noopener noreferrer">{nombre}</a></p>)}</td><td>{fechaLocal(f.fecha)}</td></tr>)}
        </tbody></table></div>
        {!fuentes.length&&<p>Sin consultas web registradas.</p>}
      </section>
      <InvestigacionWebPanel prospectos={prospectos} />
      <section className="agente-autorizacion">
        <h3>Solicitar autorización al negocio</h3>
        <p>Genera un enlace individual de un solo uso, válido durante siete días. Compártelo cuando el negocio lo solicite o por un medio permitido; no se envía automáticamente. El operador selecciona los canales que autoriza.</p>
        <label>Prospecto<select value={prospectoEnlace} disabled={ocupado} onChange={e=>{setProspectoEnlace(e.target.value);setEnlaceConsentimiento('');}}>
          <option value="">Selecciona un negocio</option>
          {prospectos.filter(p=>(!p.fechaConsentimiento||p.fechaRevocacion)&&!['DESCARTADO','VINCULADO'].includes(p.estado)).map(p=><option key={p.id} value={p.id}>{p.nombreNegocio}</option>)}
        </select></label>
        <IonButton type="button" disabled={ocupado||!prospectoEnlace} onClick={()=>void ejecutar(async()=>{setEnlaceConsentimiento((await agenteComercialApi.enlaceConsentimiento(prospectoEnlace)).url);},'Enlace generado. Guárdalo antes de cerrar el panel.')}>Generar enlace</IonButton>
        {enlaceConsentimiento&&<div><label>Enlace de autorización<input readOnly value={enlaceConsentimiento}/></label>
          <IonButton fill="outline" onClick={()=>void navigator.clipboard.writeText(enlaceConsentimiento).then(()=>setMensaje('Enlace copiado.')).catch(()=>setError('Copia el enlace desde el campo.'))}>Copiar enlace</IonButton></div>}
        <h4>Solicitudes pendientes de verificar</h4>
        {!solicitudes.length&&<p>No hay solicitudes pendientes.</p>}
        {solicitudes.map(sol=><div className="agente-tarjeta" key={sol.id}>
          <strong>{sol.nombre}</strong><p>{[sol.correo,sol.telefono].filter(Boolean).join(' · ')} · {fechaLocal(sol.fecha)}</p>
          <label>Cómo verificaste la identidad y el control de cada canal<textarea maxLength={350} disabled={ocupado} value={revisionConsentimiento[sol.id]??''} onChange={e=>setRevisionConsentimiento(v=>({...v,[sol.id]:e.target.value}))}/></label>
          <div><IonButton disabled={ocupado||!(revisionConsentimiento[sol.id]??'').trim()} onClick={()=>{
            if(!window.confirm('¿Confirmas que verificaste la identidad del negocio y la titularidad o control de todos los canales solicitados?'))return;
            void ejecutar(async()=>{await agenteComercialApi.decidirConsentimiento(sol.id,true,revisionConsentimiento[sol.id]);await alActualizar();},'Autorización comercial verificada y registrada.');
          }}>Aprobar autorización</IonButton>
          <IonButton fill="outline" color="danger" disabled={ocupado} onClick={()=>{if(window.confirm('¿Rechazar y eliminar los datos temporales?'))void ejecutar(()=>agenteComercialApi.decidirConsentimiento(sol.id,false,''),'Solicitud rechazada.');}}>Rechazar</IonButton></div>
        </div>)}
      </section>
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
      <div className="agente-tabla"><table><thead><tr><th>Fecha</th><th>Actividad</th><th>Estado</th><th>Procesados</th><th>Exitosos*</th><th>Detalle</th><th>Acciones</th></tr></thead>
        <tbody>{historial.map(h=><tr key={h.actividad+h.dia}><td>{h.dia}</td><td>{titulos[h.actividad]}</td><td>{h.estado}</td><td>{h.procesados}</td><td>{h.exitosos}</td><td>{h.detalle||'—'}</td><td>{h.estado==='FALLIDA'&&(h.actividad==='RNT'||h.actividad==='WEB')&&<IonButton size="small" fill="outline" disabled={ocupado||!config.some(c=>c.actividad===h.actividad&&c.activo&&c.disponible)||h.dia!==new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())} onClick={()=>{if(window.confirm('¿Reintentar esta investigación fallida de hoy? No se reenvían mensajes comerciales.'))void ejecutar(()=>agenteComercialApi.reintentar(h.actividad as 'RNT'|'WEB'),'Reintento en cola. Actualiza el historial después del siguiente ciclo.');}}>Reintentar</IonButton>}</td></tr>)}</tbody></table></div>
      <p>*En WEB, exitosos indica negocios con al menos una consulta exitosa, no identidad verificada.</p>
      {!historial.length&&<p>Sin ejecuciones registradas.</p>}
      <h3>Últimos intentos comerciales</h3>
      <p>Aceptado indica recepción por el proveedor, no entrega ni lectura. Las bajas por enlace de correo y respuestas directas de OpenWA se bloquean cuando el webhook está configurado. Revisa otras respuestas y bajas manualmente en el CRM.</p>
      <div className="agente-tabla"><table><thead><tr><th>Prospecto</th><th>Canal</th><th>Etapa</th><th>Estado</th><th>Fecha</th></tr></thead>
        <tbody>{envios.map(e=><tr key={e.prospectoId+e.canal+e.paso}><td>{prospectos.find(p=>p.id===e.prospectoId)?.nombreNegocio??e.prospectoId}</td><td>{titulos[e.canal]}</td><td>{e.paso===1?'Invitación':'Seguimiento'}</td><td>{e.estado}</td><td>{fechaLocal(e.fecha)}</td></tr>)}</tbody></table></div>
      {!envios.length&&<p>Sin intentos de envío.</p>}
    </>}
  </section>;
}
