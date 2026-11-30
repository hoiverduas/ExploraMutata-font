import { useCallback, useEffect, useMemo, useState } from 'react';
import { IonButton, IonSpinner } from '@ionic/react';
import { agenteComercialApi as api } from '../services/agenteComercialApi';
import type { CanalAgente, ElegibilidadInvitacion, EstadoCanalInvitacion, ColaInvitacion, PlantillaAgente } from '../services/agenteComercialApi';

const canales:CanalAgente[]=['CORREO','WHATSAPP'];
const etiqueta:Record<string,string>={LISTO:'Contacto autorizado',SIN_CONTACTO_AUTORIZADO:'Sin contacto autorizado',SIN_PERMISO:'Sin permiso comercial',CONTACTO_INVALIDO:'Contacto inválido',BLOQUEADO:'Baja o respuesta registrada',INVITACION_PREVIA:'Invitación previa o intento incierto',EN_COLA:'En cola',ESTADO_NO_ELEGIBLE:'Estado no elegible',PENDIENTE:'Pendiente',EN_CURSO:'En curso',ACEPTADO:'Aceptado por proveedor',INCIERTO:'Resultado incierto',OMITIDO:'Omitido',CANCELADO:'Cancelado'};
const nombreCanal=(c:CanalAgente)=>c==='CORREO'?'Correo':'WhatsApp';
const msg=(e:unknown)=>e instanceof Error?e.message:'No se pudo completar la solicitud.';
type Negocio={id:string;nombre:string;estados:Partial<Record<CanalAgente,string>>};

export default function InvitacionesComercialesPanel({plantillas}:{plantillas:PlantillaAgente[]}){
  const [datos,setDatos]=useState<ElegibilidadInvitacion[]>([]);
  const [estado,setEstado]=useState<Partial<Record<CanalAgente,EstadoCanalInvitacion>>>({});
  const [historial,setHistorial]=useState<ColaInvitacion[]>([]);
  const [seleccion,setSeleccion]=useState<string[]>([]);
  const [filtro,setFiltro]=useState('');
  const [soloListos,setSoloListos]=useState(false);
  const [elegidos,setElegidos]=useState<CanalAgente[]>(['CORREO','WHATSAPP']);
  const [ocupado,setOcupado]=useState(false);
  const [error,setError]=useState('');
  const [aviso,setAviso]=useState('');
  const cargar=useCallback(async()=>{
    const [d,e,h]=await Promise.all([api.elegibilidadInvitacion(),api.canalesInvitacion(),api.historialInvitacion()]);
    setDatos(d);setEstado(e);setHistorial(h);
    const ids=new Set(d.map(x=>x.prospectoId));
    setSeleccion(v=>v.filter(id=>ids.has(id)));
  },[]);
  useEffect(()=>{void cargar().catch(e=>setError(msg(e)));},[cargar]);
  const ejecutar=async(f:()=>Promise<void>)=>{
    setOcupado(true);setError('');setAviso('');
    try{await f();await cargar();}catch(e){setError(msg(e));}finally{setOcupado(false);}
  };
  const negocios=useMemo(()=>{
    const m=new Map<string,Negocio>();
    for(const d of datos){const n=m.get(d.prospectoId)??{id:d.prospectoId,nombre:d.nombre,estados:{}};n.estados[d.canal]=d.estado;m.set(n.id,n);}
    return Array.from(m.values());
  },[datos]);
  const disponibles=elegidos.filter(c=>estado[c]?.habilitado);
  const visibles=negocios.filter(n=>n.nombre.toLocaleLowerCase('es').includes(filtro.trim().toLocaleLowerCase('es'))&&(!soloListos||disponibles.some(c=>n.estados[c]==='LISTO')));
  const listos=negocios.filter(n=>disponibles.some(c=>n.estados[c]==='LISTO'));
  const conteos=canales.map(c=>{
    const potenciales=negocios.filter(n=>seleccion.includes(n.id)&&n.estados[c]==='LISTO').length;
    return {canal:c,potenciales,previstos:disponibles.includes(c)?Math.min(potenciales,estado[c]?.restantes??0):0};
  });
  const previstos=conteos.reduce((n,x)=>n+x.previstos,0);
  const lotesPendientes=Array.from(new Set(historial.filter(h=>h.estado==='PENDIENTE').map(h=>h.lote)));
  const marcar=(id:string,si:boolean)=>setSeleccion(v=>si?Array.from(new Set([...v,id])):v.filter(x=>x!==id));
  const alternarCanal=(c:CanalAgente,si:boolean)=>setElegidos(v=>si?Array.from(new Set([...v,c])):v.filter(x=>x!==c));
  return <section className="agente-autorizacion">
    <div className="agente-cabecera"><div><span className="eyebrow">CAPTACIÓN COMERCIAL</span><h3>Invitar negocios seleccionados</h3><p>Selecciona uno, varios o todos los negocios. Solo se encolan canales con consentimiento vigente y sin bajas ni intentos previos.</p></div><IonButton fill="outline" disabled={ocupado} onClick={()=>void ejecutar(cargar)}>Actualizar invitaciones</IonButton></div>
    {error&&<div className="notice-error" role="alert">{error}</div>}{aviso&&<div className="notice-success" role="status">{aviso}</div>}
    {ocupado&&<p role="status"><IonSpinner/> Procesando…</p>}
    <div className="agente-tarjetas">{canales.map(c=><article className="agente-tarjeta" key={c}>
      <h4>{nombreCanal(c)}</h4><label className="agente-check"><input type="checkbox" checked={elegidos.includes(c)} disabled={ocupado||!estado[c]?.habilitado} onChange={e=>alternarCanal(c,e.target.checked)}/>Incluir canal</label>
      <p>{estado[c]?.habilitado?'Habilitado para invitaciones':'Pendiente de habilitación comercial verificada en servidor'}</p>
      <p>Cupos estimados hoy: {estado[c]?.restantes??0} / {estado[c]?.limite??0}</p>
    </article>)}</div>
    <label>Buscar negocio<input type="search" value={filtro} disabled={ocupado} onChange={e=>setFiltro(e.target.value)} placeholder="Nombre del negocio"/></label>
    <label className="agente-check"><input type="checkbox" checked={soloListos} disabled={ocupado} onChange={e=>setSoloListos(e.target.checked)}/>Mostrar solo elegibles en canales habilitados</label>
    <div>
      <IonButton fill="outline" disabled={ocupado||!negocios.length} onClick={()=>setSeleccion(negocios.map(n=>n.id))}>Seleccionar todos ({negocios.length})</IonButton>
      <IonButton fill="outline" disabled={ocupado||!listos.length} onClick={()=>setSeleccion(listos.map(n=>n.id))}>Seleccionar elegibles ({listos.length})</IonButton>
      <IonButton fill="clear" disabled={ocupado||!seleccion.length} onClick={()=>setSeleccion([])}>Limpiar selección</IonButton>
    </div>
    <p>{seleccion.length} negocios seleccionados · {visibles.length} visibles. El listado incluye hasta 500 prospectos no descartados ni vinculados.</p>
    <div className="agente-tabla"><table><thead><tr><th>Seleccionar</th><th>Negocio</th><th>Correo</th><th>WhatsApp</th></tr></thead><tbody>
      {visibles.map(n=><tr key={n.id}><td><input type="checkbox" aria-label={'Seleccionar '+n.nombre} checked={seleccion.includes(n.id)} disabled={ocupado} onChange={e=>marcar(n.id,e.target.checked)}/></td><td>{n.nombre}</td>{canales.map(c=><td key={c}>{etiqueta[n.estados[c]??'']??'No disponible'}</td>)}</tr>)}
    </tbody></table></div>
    {!visibles.length&&<p>No hay negocios con este filtro.</p>}
    <div className="agente-tarjeta">
      <h4>Vista previa y alcance de la invitación</h4>
      {conteos.map(x=><p key={x.canal}>{nombreCanal(x.canal)}: hasta {x.previstos} invitaciones de {x.potenciales} contactos autorizados seleccionados.</p>)}
      <p>La estimación puede reducirse por destinos duplicados, límites diarios o cambios de consentimiento. Los no elegibles se omiten, sin reenvío automático al día siguiente.</p>
      {plantillas.filter(t=>t.paso===1&&disponibles.includes(t.canal)).map(t=><article key={t.canal}><strong>{nombreCanal(t.canal)} · {t.asunto||'Invitación'}</strong><p>Hola, {negocios.find(n=>seleccion.includes(n.id))?.nombre??'[nombre del negocio]'}. Somos Explora Mutatá. {t.texto} Conoce nuestra propuesta en https://exploramutata.com/operadores. {t.canal==='CORREO'?'Se agrega enlace individual de baja.':'Si no deseas recibir más mensajes comerciales, responde BAJA.'}</p></article>)}
      <IonButton disabled={ocupado||!previstos} onClick={()=>{
        if(!window.confirm('¿Encolar hasta '+previstos+' invitaciones a los canales autorizados de los '+seleccion.length+' negocios seleccionados? Los mensajes se enviarán en el siguiente ciclo.'))return;
        void ejecutar(async()=>{const x=await api.encolarInvitacion({lote:crypto.randomUUID(),prospectos:seleccion,canales:disponibles,confirmar:true});setAviso(x.solicitudes+' invitaciones encoladas. Revisa el historial; no significa envío ni entrega.');setSeleccion([]);});
      }}>Enviar invitaciones a seleccionados</IonButton>
      {!previstos&&<p>No hay invitaciones elegibles. Registra los permisos reales mediante el formulario de autorización del agente y comprueba la habilitación del canal.</p>}
    </div>
    <h4>Historial de invitaciones seleccionadas</h4>
    {lotesPendientes.map(l=><IonButton key={l} fill="outline" color="danger" disabled={ocupado} onClick={()=>{if(window.confirm('¿Cancelar los mensajes todavía pendientes de este lote?'))void ejecutar(async()=>{await api.cancelarInvitacion(l);setAviso('Cancelación solicitada para pendientes.');});}}>Cancelar pendientes · {l.slice(0,8)}</IonButton>)}
    <div className="agente-tabla"><table><thead><tr><th>Negocio</th><th>Canal</th><th>Estado</th><th>Detalle</th><th>Fecha</th></tr></thead><tbody>{historial.map(h=><tr key={h.id}><td>{h.nombre}</td><td>{nombreCanal(h.canal)}</td><td>{etiqueta[h.estado]??h.estado}</td><td>{h.detalle||'—'}</td><td>{new Date(h.fecha).toLocaleString('es-CO',{timeZone:'America/Bogota'})}</td></tr>)}</tbody></table></div>
    {!historial.length&&<p>Sin invitaciones encoladas.</p>}
    <p>La investigación web no sustituye el consentimiento. El seguimiento se habilita por separado después de verificar respuestas y bajas.</p>
  </section>;
}
