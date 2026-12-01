export type Rol = 'TURISTA' | 'OPERADOR' | 'ADMIN' | 'SUPER_ADMIN';
export type EstadoUsuario = 'ACTIVO' | 'INACTIVO' | 'BLOQUEADO';

export interface UsuarioResponse {
  id: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string | null;
  estado: EstadoUsuario;
  roles: Rol[];
  fechaCreacion: string;
}

export interface DatosRegistroTurista {
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  contrasena: string;
}

export interface RegistroTuristaRequest extends DatosRegistroTurista {
  aceptaTerminos: boolean;
  aceptaTratamientoDatos: boolean;
  versionTerminos: string;
  versionTratamientoDatos: string;
  autorizaCorreoComercial: boolean;
  autorizaWhatsappComercial: boolean;
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
}

export interface AceptarInvitacionRequest {
  tokenInvitacion: string;
  contrasena: string;
}

export interface InvitarAdministradorRequest {
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
}

export interface InvitacionAdministradorResponse {
  correo: string;
  tokenInvitacion: string; // El backend actual lo devuelve solo para pruebas locales; no mostrarlo en pantalla.
  venceEn: string;
}
