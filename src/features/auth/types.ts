/** Tipos de la sesión del panel (T-08, RF-02). */

export type Rol =
  'pasajero' | 'conductor' | 'administrador' | 'superadministrador';

export interface Sesion {
  accessToken: string;
  refreshToken: string;
  rol: Rol;
  companyId: string;
  expiraEn: string;
}

export interface Credenciales {
  correo: string;
  contrasena: string;
}
