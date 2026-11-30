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
const ruta = '/api/v1/admin/captacion/agente';
export const agenteComercialApi = {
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
