import { apiRequest } from './http';
import type { ContactoProspecto, CrearProspecto, EstadoProspecto, Prospecto, OperadorRnt, ResultadoImportacionRnt } from '../types/captacion';
const ruta = '/api/v1/admin/captacion/prospectos';

export const captacionApi = {
  importarRnt: (codigosRnt: string[]) => apiRequest<ResultadoImportacionRnt[]>('/api/v1/admin/captacion/investigacion/rnt/importar', { method: 'POST', body: JSON.stringify({ codigosRnt }) }),
  investigarRnt: (pagina = 0, limite = 100) => apiRequest<OperadorRnt[]>('/api/v1/admin/captacion/investigacion/rnt?' + new URLSearchParams({ pagina: String(pagina), limite: String(limite) }).toString()),
  listar: (estado: EstadoProspecto | '', pagina: number, limite = 50) => {
    const query = new URLSearchParams({ pagina: String(pagina), limite: String(limite) });
    if (estado) query.set('estado', estado);
    return apiRequest<Prospecto[]>(ruta + '?' + query.toString());
  },
  crear: (datos: CrearProspecto) => apiRequest<Prospecto>(ruta, { method: 'POST', body: JSON.stringify(datos) }),
  actualizarEstado: (id: string, estado: EstadoProspecto) => apiRequest<Prospecto>(ruta + '/' + encodeURIComponent(id) + '/estado', { method: 'PATCH', body: JSON.stringify({ estado }) }),
  autorizar: (id: string, datos: ContactoProspecto) => apiRequest<Prospecto>(ruta + '/' + encodeURIComponent(id) + '/autorizar-contacto', { method: 'PATCH', body: JSON.stringify(datos) }),
  revocar: (id: string) => apiRequest<Prospecto>(ruta + '/' + encodeURIComponent(id) + '/revocar-contacto', { method: 'PATCH' }),
};
