import { apiRequest } from './http';

export type TipoDocumento = 'TERMINOS' | 'TRATAMIENTO_DATOS' | 'COOKIES';
export interface DocumentoLegal {
  tipo: TipoDocumento;
  version: string;
  titulo: string;
  contenido: string;
  fecha: string;
}
export const privacidadApi = {
  documentos: () => apiRequest<DocumentoLegal[]>('/api/v1/public/privacidad/documentos', { public: true }),
};
