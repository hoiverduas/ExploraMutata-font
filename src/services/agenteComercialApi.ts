import { apiRequest } from './http';
export type ActividadAgente = 'RNT' | 'WEB' | 'CORREO' | 'WHATSAPP';
export type CanalAgente = Exclude<ActividadAgente, 'RNT' | 'WEB'>;
export interface ConfiguracionAgente {
  actividad: ActividadAgente;
  activo: boolean;
  hora: string;
  limite: number;
  seguimientoDias: number;
  disponible: boolean;
}
export interface EjecucionAgente {
  actividad: ActividadAgente;
  dia: string;
  estado: string;
  procesados: number;
  exitosos: number;
  detalle?: string;
}
export interface EnvioAgente {
  prospectoId: string;
  canal: CanalAgente;
  paso: number;
  estado: string;
  fecha: string;
}
export interface AutorizacionAgente { prospectoId: string; canal: CanalAgente; }
export interface ResumenAgente { prospectos:number; vinculados:number; autorizados:number; aceptados:number; inciertos:number; fuentes:number; bajas:number; respuestas:number; }
export interface FuenteAgente { prospectoId:string; estado:string; fuente:string; sitio:string; instagram:string; facebook:string; fecha:string; }
export interface PlantillaAgente { canal:CanalAgente; paso:number; asunto:string; texto:string; }
export interface VistaPreviaAgente { asunto:string; texto:string; }
export interface SolicitudConsentimiento { id:string; prospectoId:string; nombre:string; correo:string; telefono:string; fecha:string; }
export type TipoInvestigacion = 'SITIO' | 'INSTAGRAM' | 'FACEBOOK';
export interface ConsumoBrave { mes:string; consultas:number; limite:number; disponible:boolean; }
export interface ProgresoBrave { prospectoId:string; tipo:TipoInvestigacion; estado:string; detalle:string; fecha:string; }
export interface CandidatoBrave { titulo:string; url:string; }
export interface FuenteVerificada { prospectoId:string; tipo:TipoInvestigacion; url:string; evidencia:string; fecha:string; }
export interface ElegibilidadInvitacion { prospectoId:string; nombre:string; canal:CanalAgente; estado:string; }
export interface EstadoCanalInvitacion { habilitado:boolean; restantes:number; limite:number; }
export interface ColaInvitacion { id:string; lote:string; prospectoId:string; nombre:string; canal:CanalAgente; estado:string; detalle:string; fecha:string; }
export interface SeleccionInvitacion { lote:string; prospectos:string[]; canales:CanalAgente[]; confirmar:boolean; }
export interface HallazgoContacto { prospectoId:string; canal:CanalAgente; valor:string; origen:'OSM'|'SITIO_OFICIAL'; fuente:string; fecha:string; }
export interface CandidatosContacto { prospectoId:string; candidatos:CandidatoBrave[]; }
export interface ProgresoContacto { prospectoId:string; estado:string; detalle:string; fecha:string; }
export interface FuenteContacto { prospectoId:string; url:string; lecturaPermitida:boolean; }
const ruta = '/api/v1/admin/captacion/agente';
export const agenteComercialApi = {
  candidatosContacto: () => apiRequest<CandidatosContacto[]>(ruta+'/contactos/candidatos',{cache:'no-store'}),
  hallazgosContacto: () => apiRequest<HallazgoContacto[]>(ruta+'/contactos/hallazgos'),
  progresoContacto: () => apiRequest<ProgresoContacto[]>(ruta+'/contactos/progreso'),
  fuentesContacto: () => apiRequest<FuenteContacto[]>(ruta+'/contactos/fuentes'),
  investigarContactos: (prospectos:string[]) => apiRequest<{encolados:number}>(ruta+'/contactos/investigar',{method:'POST',body:JSON.stringify({prospectos})}),
  permitirLecturaContacto: (id:string,evidencia:string) => apiRequest<void>(ruta+'/contactos/fuentes/'+encodeURIComponent(id)+'/lectura',{method:'PUT',body:JSON.stringify({evidencia,confirmar:true})}),
  revocarLecturaContacto: (id:string) => apiRequest<void>(ruta+'/contactos/fuentes/'+encodeURIComponent(id)+'/lectura',{method:'DELETE'}),
  elegibilidadInvitacion: () => apiRequest<ElegibilidadInvitacion[]>(ruta+'/invitaciones/elegibilidad'),
  canalesInvitacion: () => apiRequest<Record<CanalAgente,EstadoCanalInvitacion>>(ruta+'/invitaciones/canales'),
  historialInvitacion: () => apiRequest<ColaInvitacion[]>(ruta+'/invitaciones/historial'),
  encolarInvitacion: (x:SeleccionInvitacion) => apiRequest<{lote:string;solicitudes:number}>(ruta+'/invitaciones',{method:'POST',body:JSON.stringify(x)}),
  cancelarInvitacion: (lote:string) => apiRequest<void>(ruta+'/invitaciones/'+encodeURIComponent(lote)+'/cancelar',{method:'POST'}),
  reintentar: (actividad:'RNT'|'WEB') => apiRequest<EjecucionAgente>(ruta+'/reintentar/'+actividad,{method:'POST'}),
  consumoBrave: () => apiRequest<ConsumoBrave>(ruta+'/web/consumo'),
  progresoBrave: () => apiRequest<ProgresoBrave[]>(ruta+'/web/progreso'),
  candidatosBrave: (id:string,tipo:TipoInvestigacion) => apiRequest<CandidatoBrave[]>(ruta+'/web/candidatos/'+encodeURIComponent(id)+'/'+tipo),
  buscarBrave: (id:string,tipo:TipoInvestigacion) => apiRequest<CandidatoBrave[]>(ruta+'/web/buscar/'+encodeURIComponent(id)+'/'+tipo,{method:'POST'}),
  verificadas: () => apiRequest<FuenteVerificada[]>(ruta+'/web/verificadas'),
  verificarFuente: (id:string,tipo:TipoInvestigacion,url:string,evidencia:string) => apiRequest<void>(ruta+'/web/verificadas/'+encodeURIComponent(id)+'/'+tipo,{method:'PUT',body:JSON.stringify({url,evidencia,verificacionIndependiente:true})}),
  consentimientos: () => apiRequest<SolicitudConsentimiento[]>(ruta+'/consentimientos'),
  enlaceConsentimiento: (id:string) => apiRequest<{url:string}>(ruta+'/consentimientos/'+encodeURIComponent(id)+'/enlace',{method:'POST'}),
  decidirConsentimiento: (id:string,aprobar:boolean,evidencia:string) => apiRequest<void>(ruta+'/consentimientos/'+encodeURIComponent(id)+'/decision',{method:'POST',body:JSON.stringify({aprobar,evidencia})}),
  resumen: () => apiRequest<ResumenAgente>(ruta + '/resumen'),
  fuentes: () => apiRequest<FuenteAgente[]>(ruta + '/fuentes'),
  plantillas: () => apiRequest<PlantillaAgente[]>(ruta + '/plantillas'),
  guardarPlantilla: (p:PlantillaAgente) => apiRequest<void>(ruta+'/plantillas/'+p.canal+'/'+p.paso,{method:'PUT',body:JSON.stringify({asunto:p.asunto,texto:p.texto})}),
  vistaPrevia: (p:PlantillaAgente) => apiRequest<VistaPreviaAgente>(ruta+'/plantillas/'+p.canal+'/'+p.paso+'/vista-previa'),
  ejecutar: (actividad:ActividadAgente) => apiRequest<EjecucionAgente>(ruta+'/ejecutar/'+actividad,{method:'POST'}),
  pruebas: () => apiRequest<Record<CanalAgente,boolean>>(ruta+'/pruebas'),
  probar: (canal:CanalAgente) => apiRequest<{estado:string}>(ruta+'/pruebas/'+canal,{method:'POST'}),
  configuraciones: () => apiRequest<ConfiguracionAgente[]>(ruta + '/configuracion'),
  configurar: (c: ConfiguracionAgente) => apiRequest<ConfiguracionAgente>(ruta + '/configuracion/' + c.actividad, {
    method: 'PUT', body: JSON.stringify({ activo: c.activo, hora: c.hora, limite: c.limite, seguimientoDias: c.seguimientoDias }),
  }),
  historial: () => apiRequest<EjecucionAgente[]>(ruta + '/historial'),
  envios: () => apiRequest<EnvioAgente[]>(ruta + '/envios'),
  autorizaciones: () => apiRequest<AutorizacionAgente[]>(ruta + '/autorizaciones'),
  autorizar: (id: string, canal: CanalAgente, evidencia: string) => apiRequest<void>(ruta + '/autorizaciones/' + encodeURIComponent(id) + '/' + canal, {
    method: 'PUT', body: JSON.stringify({ evidencia }),
  }),
  revocar: (id: string, canal: CanalAgente) => apiRequest<void>(ruta + '/autorizaciones/' + encodeURIComponent(id) + '/' + canal, { method: 'DELETE' }),
};
