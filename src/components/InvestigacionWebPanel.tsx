import { useCallback, useEffect, useState } from 'react';
import { IonButton, IonSpinner } from '@ionic/react';
import { agenteComercialApi as api } from '../services/agenteComercialApi';
import type { TipoInvestigacion, ConsumoBrave, ProgresoBrave, CandidatoBrave, FuenteVerificada } from '../services/agenteComercialApi';
import type { Prospecto } from '../types/captacion';

const tipos: {id:TipoInvestigacion; titulo:string}[]=[
  {id:'SITIO',titulo:'Sitio web'},{id:'INSTAGRAM',titulo:'Instagram'},{id:'FACEBOOK',titulo:'Facebook'}
];
const linkSeguro=(v:string)=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}};
const fecha=(v:string)=>new Date(v).toLocaleString('es-CO',{timeZone:'America/Bogota'});
const mensaje=(e:unknown)=>e instanceof Error?e.message:'No se pudo completar la operación.';

export default function InvestigacionWebPanel({prospectos}:{prospectos:Prospecto[]}){
  const [consumo,setConsumo]=useState<ConsumoBrave|null>(null);
  const [progreso,setProgreso]=useState<ProgresoBrave[]>([]);
  const [verificadas,setVerificadas]=useState<FuenteVerificada[]>([]);
  const [id,setId]=useState('');
  const [tipo,setTipo]=useState<TipoInvestigacion>('SITIO');
  const [candidatos,setCandidatos]=useState<CandidatoBrave[]>([]);
  const [url,setUrl]=useState('');
  const [evidencia,setEvidencia]=useState('');
  const [confirmado,setConfirmado]=useState(false);
  const [ocupado,setOcupado]=useState(false);
  const [error,setError]=useState('');
  const [aviso,setAviso]=useState('');
  const [vencimiento,setVencimiento]=useState(0);
  const cargar=useCallback(async()=>{
    const [c,p,v]=await Promise.all([api.consumoBrave(),api.progresoBrave(),api.verificadas()]);
    setConsumo(c);setProgreso(p);setVerificadas(v);
  },[]);
  useEffect(()=>{void cargar().catch(e=>setError(mensaje(e)));},[cargar]);
  useEffect(()=>{
    if(!vencimiento)return;
    const timer=window.setTimeout(()=>{setCandidatos([]);setVencimiento(0);setAviso('Los candidatos temporales expiraron. Puedes realizar una consulta nueva.');},Math.max(0,vencimiento-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[vencimiento]);
  const limpiar=()=>{setCandidatos([]);setVencimiento(0);setUrl('');setEvidencia('');setConfirmado(false);setAviso('');setError('');};
  const ejecutar=async(fn:()=>Promise<void>)=>{
    setOcupado(true);setError('');setAviso('');
    try{await fn();}catch(e){setError(mensaje(e));}
    finally{try{await cargar();}catch(e){setError(mensaje(e));}setOcupado(false);}
  };
  const mostrar=(r:CandidatoBrave[])=>{
    setCandidatos(r);setVencimiento(r.length?Date.now()+2*60*1000:0);
    setAviso(r.length?'Candidatos temporales: verifica directamente la identidad del negocio.':'Sin candidatos disponibles. Puede no haber resultados o haber expirado la vista temporal.');
  };
  return <section className="agente-autorizacion">
    <div className="agente-cabecera"><div><h3>Investigación individual — Brave Search</h3><p>Consulta sitios web y perfiles comerciales públicos. Las coincidencias requieren verificación independiente y no conceden permiso comercial.</p></div><IonButton fill="outline" disabled={ocupado} onClick={()=>void ejecutar(cargar)}>Actualizar investigación</IonButton></div>
    {error&&<div className="notice-error" role="alert">{error}</div>}
    {aviso&&<div className="notice-success" role="status">{aviso}</div>}
    {ocupado&&<p role="status"><IonSpinner/> Procesando…</p>}
    {consumo&&<div className="agente-tarjeta">
      <strong>Consultas reservadas en el mes (UTC): {consumo.consultas} / {consumo.limite}</strong>
      <progress max={consumo.limite} value={consumo.consultas} style={{width:'100%'}}/>
      <p>{consumo.disponible?'Brave configurado':'Configura la API Key en AWS'} · {Math.max(0,consumo.limite-consumo.consultas)} disponibles. Incluye intentos fallidos del backend, no llamadas externas.</p>
    </div>}
    <label>Negocio<select value={id} disabled={ocupado} onChange={e=>{setId(e.target.value);limpiar();}}><option value="">Selecciona un negocio</option>{prospectos.filter(p=>!['DESCARTADO','VINCULADO'].includes(p.estado)).map(p=><option key={p.id} value={p.id}>{p.nombreNegocio}</option>)}</select></label>
    <label>Fuente<select value={tipo} disabled={ocupado} onChange={e=>{setTipo(e.target.value as TipoInvestigacion);limpiar();}}>{tipos.map(t=><option key={t.id} value={t.id}>{t.titulo}</option>)}</select></label>
    <div>
      <IonButton fill="outline" disabled={ocupado||!id} onClick={()=>void ejecutar(async()=>mostrar(await api.candidatosBrave(id,tipo)))}>Ver candidatos temporales</IonButton>
      <IonButton disabled={ocupado||!id||!consumo?.disponible||consumo.consultas>=consumo.limite} onClick={()=>{if(window.confirm('¿Realizar una consulta a Brave? Consume una solicitud del límite mensual.'))void ejecutar(async()=>mostrar(await api.buscarBrave(id,tipo)));}}>Buscar negocio</IonButton>
    </div>
    {!!candidatos.length&&<div className="agente-tarjeta">
      <h4>Resultados candidatos (temporales)</h4>
      {candidatos.filter(c=>linkSeguro(c.url)).map(c=><p key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.titulo||c.url}</a><br/><small>{c.url}</small></p>)}
      <p>Estos resultados no se almacenan en PostgreSQL. No copies resultados de Brave al CRM sin derechos de almacenamiento.</p>
    </div>}
    <form onSubmit={e=>{e.preventDefault();if(!id||!confirmado||!linkSeguro(url)||!evidencia.trim())return;void ejecutar(async()=>{await api.verificarFuente(id,tipo,url.trim(),evidencia.trim());limpiar();setAviso('Fuente independiente verificada y registrada.');});}}>
      <h4>Registrar una fuente verificada independientemente</h4>
      <p>Usa una fuente obtenida de manera independiente (p. ej., enlace entregado por el operador o su sitio oficial confirmado por otro canal) y registra cómo verificaste identidad y ubicación. No guardes resultados de Brave como tales.</p>
      <label>Enlace obtenido independientemente<input type="url" maxLength={500} required value={url} disabled={ocupado||!id} onChange={e=>setUrl(e.target.value)}/></label>
      <label>Evidencia de identidad, ubicación y origen independiente<textarea maxLength={500} required value={evidencia} disabled={ocupado||!id} onChange={e=>setEvidencia(e.target.value)}/></label>
      <label className="agente-check"><input type="checkbox" checked={confirmado} disabled={ocupado||!id} onChange={e=>setConfirmado(e.target.checked)}/>Confirmo la verificación independiente y que tengo derecho a conservar esta información.</label>
      <IonButton type="submit" disabled={ocupado||!id||!confirmado||!linkSeguro(url)||!evidencia.trim()}>Guardar fuente verificada</IonButton>
    </form>
    <h4>Fuentes verificadas</h4>
    <div className="agente-tabla"><table><thead><tr><th>Negocio</th><th>Fuente</th><th>Evidencia</th><th>Fecha</th></tr></thead><tbody>{verificadas.map(v=><tr key={v.prospectoId+v.tipo}><td>{prospectos.find(p=>p.id===v.prospectoId)?.nombreNegocio??v.prospectoId}</td><td>{linkSeguro(v.url)?<a href={v.url} target="_blank" rel="noopener noreferrer">{v.tipo}</a>:v.tipo}</td><td>{v.evidencia}</td><td>{fecha(v.fecha)}</td></tr>)}</tbody></table></div>
    {!verificadas.length&&<p>No hay fuentes independientes verificadas.</p>}
    <h4>Progreso y errores por negocio</h4>
    <div className="agente-tabla"><table><thead><tr><th>Negocio</th><th>Fuente</th><th>Estado</th><th>Detalle</th><th>Última consulta</th></tr></thead><tbody>{progreso.map(p=><tr key={p.prospectoId+p.tipo}><td>{prospectos.find(n=>n.id===p.prospectoId)?.nombreNegocio??p.prospectoId}</td><td>{p.tipo}</td><td>{p.estado}</td><td>{p.detalle||'—'}</td><td>{fecha(p.fecha)}</td></tr>)}</tbody></table></div>
    {!progreso.length&&<p>Sin consultas de Brave registradas.</p>}
  </section>;
}
