import { apiRequest } from './http';
export type ActividadAgente = 'RNT' | 'CORREO' | 'WHATSAPP';
export type CanalAgente = Exclude<ActividadAgente, 'RNT'>;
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
const ruta = '/api/v1/admin/captacion/agente';
export const agenteComercialApi = {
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
