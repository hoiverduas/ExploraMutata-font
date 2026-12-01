import { apiRequest } from './http';

export type TipoDocumento = 'TERMINOS' | 'TRATAMIENTO_DATOS' | 'COOKIES';
export interface DocumentoLegal {
  tipo: TipoDocumento;
  version: string;
  titulo: string;
  contenido: string;
  fecha: string;
}
export interface VersionLegal extends DocumentoLegal {
  vigente: boolean;
  fechaPublicacion: string | null;
  publicadoPor: string | null;
}
export interface PublicarDocumentos {
  version: string;
  terminos: string;
  tratamientoDatos: string;
  cookies: string;
  revisionConfirmada: boolean;
}
export const privacidadApi = {
  historial: () => apiRequest<VersionLegal[]>('/api/v1/admin/privacidad/documentos'),
  publicar: (datos: PublicarDocumentos) => apiRequest<void>('/api/v1/admin/privacidad/publicaciones', {
    method: 'POST', body: JSON.stringify(datos),
  }),
  documentos: () => apiRequest<DocumentoLegal[]>('/api/v1/public/privacidad/documentos', { public: true }),
};
