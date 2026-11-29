export const estadosProspecto = ['IDENTIFICADO','CONTACTADO','INTERESADO','VINCULADO','DESCARTADO'] as const;
export const origenesProspecto = ['MANUAL','REFERIDO','FORMULARIO','CAMPANA'] as const;
export const categoriasProspecto = ['HOSPEDAJE','RESTAURANTE','AVENTURA','VIDA_NOCTURNA','GUIA','TRANSPORTE','OTRO'] as const;
export type EstadoProspecto = typeof estadosProspecto[number];
export type OrigenProspecto = typeof origenesProspecto[number];
export type CategoriaProspecto = typeof categoriasProspecto[number];

export interface ContactoProspecto {
  correo: string | null;
  telefono: string | null;
  evidenciaConsentimiento: string | null;
}
export interface CrearProspecto extends ContactoProspecto {
  nombreNegocio: string;
  municipio: string;
  categoria: CategoriaProspecto;
  origen: OrigenProspecto;
}
export interface Prospecto extends CrearProspecto {
  id: string;
  estado: EstadoProspecto;
  fechaConsentimiento: string | null;
  fechaRevocacion: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface OperadorRnt {
  codigoRnt: string;
  nombreNegocio: string;
  municipio: string;
  categoriaRnt: string;
  subcategoriaRnt: string;
  categoriaSugerida: CategoriaProspecto;
  estadoRnt: string;
}
