import { useCallback, useEffect, useMemo, useState } from 'react';
import { IonButton, IonSpinner } from '@ionic/react';
import { agenteComercialApi as api } from '../services/agenteComercialApi';
import type { CanalAgente, ElegibilidadInvitacion, EstadoCanalInvitacion, ColaInvitacion, PlantillaAgente, HallazgoContacto, ProgresoContacto, FuenteContacto, CandidatosContacto, ConsumoBrave } from '../services/agenteComercialApi';

const canales:CanalAgente[]=['CORREO','WHATSAPP'];
const etiqueta:Record<string,string>={LISTO:'Contacto autorizado',SIN_CONTACTO_AUTORIZADO:'Sin contacto autorizado',SIN_PERMISO:'Sin permiso comercial',CONTACTO_INVALIDO:'Contacto inválido',BLOQUEADO:'Baja o respuesta registrada',INVITACION_PREVIA:'Invitación previa o intento incierto',EN_COLA:'En cola',ESTADO_NO_ELEGIBLE:'Estado no elegible',PENDIENTE:'Pendiente',EN_CURSO:'En curso',ACEPTADO:'Aceptado por proveedor',INCIERTO:'Resultado incierto',OMITIDO:'Omitido',CANCELADO:'Cancelado'};
const nombreCanal=(c:CanalAgente)=>c==='CORREO'?'Correo':'WhatsApp';
const msg=(e:unknown)=>e instanceof Error?e.message:'No se pudo completar la solicitud.';
type Negocio={id:string;nombre:string;estados:Partial<Record<CanalAgente,string>>};

export default function InvitacionesComercialesPanel({plantillas}:{plantillas:PlantillaAgente[]}){
  const [hallazgos,setHallazgos]=useState<HallazgoContacto[]>([]);
  const [progreso,setProgreso]=useState<ProgresoContacto[]>([]);
  const [candidatos,setCandidatos]=useState<CandidatosContacto[]>([]);
  const [consumo,setConsumo]=useState<ConsumoBrave|null>(null);
  const [registro,setRegistro]=useState<{id:string;nombre:string;url:string;evidencia:string;lectura:string;confirmado:boolean}|null>(null);
  const [fuentes,setFuentes]=useState<FuenteContacto[]>([]);
  const [enlace,setEnlace]=useState<{nombre:string;url:string}|null>(null);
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
    const [d,e,h,co,pr,fu,ca,cu]=await Promise.all([api.elegibilidadInvitacion(),api.canalesInvitacion(),api.historialInvitacion(),api.hallazgosContacto(),api.progresoContacto(),api.fuentesContacto(),api.candidatosContacto(),api.consumoBrave()]);
    setCandidatos(ca);setConsumo(cu);
    setHallazgos(co);setProgreso(pr);setFuentes(fu);
    setDatos(d);setEstado(e);setHistorial(h);
    const ids=new Set(d.map(x=>x.prospectoId));
    setSeleccion(v=>v.filter(id=>ids.has(id)));
  },[]);
  useEffect(()=>{void cargar().catch(e=>setError(msg(e)));},[cargar]);
  const investigando=progreso.some(x=>x.estado==='PENDIENTE'||x.estado==='EN_CURSO');
  const hayCandidatos=candidatos.length>0;
  useEffect(()=>{
    if(!investigando&&!hayCandidatos)return;
    const id=window.setInterval(()=>{void cargar().catch(e=>setError(msg(e)));},15000);
    return ()=>window.clearInterval(id);
  },[investigando,hayCandidatos,cargar]);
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
  const contactosNegocios=new Set(hallazgos.map(h=>h.prospectoId)).size;
  const conProgreso=new Map(progreso.map(p=>[p.prospectoId,p]));
  const fuentesPorNegocio=new Map(fuentes.map(f=>[f.prospectoId,f]));
  const fuenteSegura=(url:string)=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
  const candidatosPorNegocio=new Map(candidatos.map(c=>[c.prospectoId,c.candidatos]));
  const investigar=(ids:string[])=>{
    const max=ids.filter(id=>!fuentesPorNegocio.get(id)?.lecturaPermitida).length;
    if(max&&!window.confirm('Se pueden consumir hasta '+max+' consultas de Brave para localizar sitios (se reutilizan los resultados temporales). Las fuentes con permiso se consultan directamente. ¿Continuar?'))return;
    setSoloListos(false);
    void ejecutar(async()=>{
      const r=await api.investigarContactos(ids);setAviso(r.encolados+' negocios encolados. Los recientes o ya en curso se omiten; actualización cada 15 segundos.');
    });
  };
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
    <div className="agente-tarjeta">
      <h4>Investigación de contactos para invitaciones</h4>
      <p>{contactosNegocios} negocios con candidatos de contacto · {hallazgos.filter(h=>h.canal==='CORREO').length} buzones comerciales · {hallazgos.filter(h=>h.canal==='WHATSAPP').length} canales WhatsApp · {progreso.filter(p=>p.estado==='PENDIENTE'||p.estado==='EN_CURSO').length} pendientes o en curso.</p>
      <p>Brave Search localiza sitios candidatos cuando no existe una fuente oficial con permiso de lectura. Los resultados de Brave son temporales; se reutilizan mientras estén vigentes. OpenStreetMap ya no bloquea la investigación. Solo se conservan contactos de fuentes independientes permitidas; caducan a los 30 días y no autorizan envíos.</p>
      {consumo&&<p>Brave: {consumo.consultas} / {consumo.limite} consultas reservadas este mes (UTC) · {Math.max(0,consumo.limite-consumo.consultas)} disponibles · {consumo.disponible?'Configurado':'Sin configuración'}.</p>}
      <p>{candidatos.length} negocios con sitios candidatos temporales disponibles para revisión.</p>
      <IonButton disabled={ocupado||!negocios.length} onClick={()=>investigar(negocios.map(n=>n.id))}>Investigar contactos de todos</IonButton>
      <IonButton fill="outline" disabled={ocupado||!seleccion.length} onClick={()=>investigar(seleccion)}>Investigar seleccionados ({seleccion.length})</IonButton>
      <p>Para extraer contactos, registra una fuente oficial obtenida y verificada independientemente, con evidencia del permiso de lectura. No guardes resultados de Brave como tales. El permiso de lectura no equivale a consentimiento comercial.</p>
      <p>Datos OSM: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors (ODbL)</a>.</p>
    </div>
    <p>{seleccion.length} negocios seleccionados · {visibles.length} visibles. El listado incluye hasta 500 prospectos no descartados ni vinculados.</p>
    <div className="agente-tabla"><table><thead><tr><th>Seleccionar</th><th>Negocio</th><th>Correo</th><th>WhatsApp</th><th>Investigación de contactos</th><th>Autorización</th></tr></thead><tbody>
      {visibles.map(n=><tr key={n.id}><td><input type="checkbox" aria-label={'Seleccionar '+n.nombre} checked={seleccion.includes(n.id)} disabled={ocupado} onChange={e=>marcar(n.id,e.target.checked)}/></td><td>{n.nombre}</td>{canales.map(c=><td key={c}>
        <strong>{etiqueta[n.estados[c]??'']??'No disponible'}</strong>
        {hallazgos.filter(h=>h.prospectoId===n.id&&h.canal===c).map(h=><p key={h.origen+'-'+h.valor}>{h.valor} · Candidato {fuenteSegura(h.fuente)?<a href={h.fuente} target="_blank" rel="noopener noreferrer">{h.origen==='OSM'?'OSM':'Sitio oficial'}</a>:h.origen}</p>)}
      </td>)}<td>
        <strong>{conProgreso.get(n.id)?.estado?.replaceAll('_',' ')??'Sin investigar'}</strong>
        <p>{conProgreso.get(n.id)?.detalle}</p>
        {(candidatosPorNegocio.get(n.id)??[]).filter(c=>fuenteSegura(c.url)).map(c=><p key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.titulo||c.url}</a><br/><small>Brave · candidato temporal</small></p>)}
        {!fuentesPorNegocio.has(n.id)&&<IonButton size="small" fill="outline" disabled={ocupado} onClick={()=>setRegistro({id:n.id,nombre:n.nombre,url:'',evidencia:'',lectura:'',confirmado:false})}>Registrar sitio independiente</IonButton>}
        {fuentesPorNegocio.has(n.id)&&<><p>Sitio oficial verificado: {fuentesPorNegocio.get(n.id)?.lecturaPermitida?'lectura permitida':'lectura pendiente'}</p>
          {fuentesPorNegocio.get(n.id)?.lecturaPermitida?
            <IonButton size="small" fill="clear" disabled={ocupado} onClick={()=>void ejecutar(async()=>{await api.revocarLecturaContacto(n.id);setAviso('Permiso de lectura retirado.');})}>Retirar permiso de lectura</IonButton>:
            <IonButton size="small" fill="outline" disabled={ocupado} onClick={()=>{
              const evidencia=window.prompt('Registra evidencia de que el sitio permite la lectura automatizada y el almacenamiento de estos contactos comerciales.');
              if(!evidencia?.trim())return;
              void ejecutar(async()=>{await api.permitirLecturaContacto(n.id,evidencia.trim());setAviso('Lectura permitida. Investigación encolada si no había una en curso.');});
            }}>Confirmar permiso de lectura</IonButton>}
        </>}
      </td><td><IonButton size="small" fill="outline" disabled={ocupado||n.estados.CORREO==='LISTO'||n.estados.WHATSAPP==='LISTO'} onClick={()=>{
        void ejecutar(async()=>{const r=await api.enlaceConsentimiento(n.id);setEnlace({nombre:n.nombre,url:r.url});});
      }}>Obtener enlace de consentimiento</IonButton></td></tr>)}
    </tbody></table></div>
    {!visibles.length&&<p>No hay negocios con este filtro. Desmarca «Mostrar solo elegibles» para consultar los prospectos.</p>}
    {registro&&<form className="agente-tarjeta" onSubmit={e=>{
      e.preventDefault();
      if(!registro.confirmado||!fuenteSegura(registro.url)||!registro.evidencia.trim()||!registro.lectura.trim())return;
      const r=registro;
      void ejecutar(async()=>{
        await api.verificarFuente(r.id,'SITIO',r.url.trim(),r.evidencia.trim());
        await api.permitirLecturaContacto(r.id,r.lectura.trim());
        setRegistro(null);setAviso('Fuente independiente registrada y lectura encolada.');
      });
    }}>
      <h4>Registrar fuente independiente: {registro.nombre}</h4>
      <p>Registra una dirección obtenida por un canal independiente, por ejemplo entregada por el operador. No copies los resultados de Brave al registro.</p>
      <label>URL oficial HTTPS<input type="url" required maxLength={500} value={registro.url} disabled={ocupado} onChange={e=>setRegistro({...registro,url:e.target.value})}/></label>
      <label>Evidencia de identidad y origen independiente<textarea required maxLength={500} value={registro.evidencia} disabled={ocupado} onChange={e=>setRegistro({...registro,evidencia:e.target.value})}/></label>
      <label>Evidencia de permiso de lectura y almacenamiento<textarea required maxLength={500} value={registro.lectura} disabled={ocupado} onChange={e=>setRegistro({...registro,lectura:e.target.value})}/></label>
      <label className="agente-check"><input type="checkbox" checked={registro.confirmado} disabled={ocupado} onChange={e=>setRegistro({...registro,confirmado:e.target.checked})}/>Confirmo la verificación independiente y el permiso de lectura.</label>
      <IonButton type="submit" disabled={ocupado||!registro.confirmado||!fuenteSegura(registro.url)||!registro.evidencia.trim()||!registro.lectura.trim()}>Guardar e investigar contactos</IonButton>
      <IonButton fill="clear" disabled={ocupado} onClick={()=>setRegistro(null)}>Cancelar</IonButton>
    </form>}
    {enlace&&<div className="agente-tarjeta">
      <h4>Formulario de autorización: {enlace.nombre}</h4>
      <p>Compártelo mediante un canal permitido, por ejemplo durante una visita, una solicitud entrante o un código QR. No se envía automáticamente a candidatos.</p>
      <input aria-label="Enlace de consentimiento" readOnly value={enlace.url}/>
      <IonButton fill="outline" onClick={()=>void navigator.clipboard.writeText(enlace.url).then(()=>setAviso('Enlace copiado.')).catch(e=>setError(msg(e)))}>Copiar enlace</IonButton>
      <IonButton fill="clear" onClick={()=>setEnlace(null)}>Cerrar</IonButton>
    </div>}
    <div className="agente-tarjeta">
      <h4>Vista previa y alcance de la invitación</h4>
      {conteos.map(x=><p key={x.canal}>{nombreCanal(x.canal)}: hasta {x.previstos} invitaciones de {x.potenciales} contactos autorizados seleccionados.</p>)}
      <p>La estimación puede reducirse por destinos duplicados, límites diarios o cambios de consentimiento. Los no elegibles se omiten, sin reenvío automático al día siguiente.</p>
      {plantillas.filter(t=>t.paso===1&&disponibles.includes(t.canal)).map(t=><article key={t.canal}><strong>{nombreCanal(t.canal)} · {t.asunto||'Invitación'}</strong><p>Hola, {negocios.find(n=>seleccion.includes(n.id))?.nombre??'[nombre del negocio]'}. Somos Explora Mutatá. {t.texto} Conoce nuestra propuesta en https://exploramutata.com/operadores. {t.canal==='CORREO'?'Se agrega enlace individual de baja.':'Si no deseas recibir más mensajes comerciales, responde BAJA.'}</p></article>)}
      <IonButton disabled={ocupado||!previstos} onClick={()=>{
        if(!window.confirm('¿Encolar hasta '+previstos+' invitaciones a los canales autorizados de los '+seleccion.length+' negocios seleccionados? Los mensajes se enviarán en el siguiente ciclo.'))return;
        void ejecutar(async()=>{const x=await api.encolarInvitacion({lote:crypto.randomUUID(),prospectos:seleccion,canales:disponibles,confirmar:true});setAviso(x.solicitudes+' invitaciones encoladas. Revisa el historial; no significa envío ni entrega.');setSeleccion([]);});
      }}>Enviar invitaciones a seleccionados</IonButton>
      {!previstos&&<p>No hay invitaciones elegibles. Investiga los contactos, obtén la autorización del negocio mediante el enlace y revisa la solicitud en el agente. Verifica además la habilitación de los canales.</p>}
    </div>
    <h4>Historial de invitaciones seleccionadas</h4>
    {lotesPendientes.map(l=><IonButton key={l} fill="outline" color="danger" disabled={ocupado} onClick={()=>{if(window.confirm('¿Cancelar los mensajes todavía pendientes de este lote?'))void ejecutar(async()=>{await api.cancelarInvitacion(l);setAviso('Cancelación solicitada para pendientes.');});}}>Cancelar pendientes · {l.slice(0,8)}</IonButton>)}
    <div className="agente-tabla"><table><thead><tr><th>Negocio</th><th>Canal</th><th>Estado</th><th>Detalle</th><th>Fecha</th></tr></thead><tbody>{historial.map(h=><tr key={h.id}><td>{h.nombre}</td><td>{nombreCanal(h.canal)}</td><td>{etiqueta[h.estado]??h.estado}</td><td>{h.detalle||'—'}</td><td>{new Date(h.fecha).toLocaleString('es-CO',{timeZone:'America/Bogota'})}</td></tr>)}</tbody></table></div>
    {!historial.length&&<p>Sin invitaciones encoladas.</p>}
    <p>La investigación web no sustituye el consentimiento. El seguimiento se habilita por separado después de verificar respuestas y bajas.</p>
  </section>;
}
