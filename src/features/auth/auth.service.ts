/** Servicio de autenticación del panel (T-08, RF-02 y RF-40). */

import { apiFetch } from '../../services/api';
import type { Credenciales, Sesion } from './types';

/** Inicia sesión con correo y contraseña. Nunca envía `companyId`: lo fija el servidor (RF-40). */
export async function iniciarSesion(
  credenciales: Credenciales,
): Promise<Sesion> {
  return apiFetch<Sesion>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      correo: credenciales.correo,
      contrasena: credenciales.contrasena,
    }),
  });
}

/** Cierra la sesión en el servidor; el errores se ignoran para limpiar siempre el cliente. */
export async function cerrarSesion(): Promise<void> {
  try {
    await apiFetch<void>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  } catch {
    // La sesión local se limpia de todas formas.
  }
}
