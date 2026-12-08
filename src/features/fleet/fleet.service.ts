/** Servicio de monitoreo de flota en vivo (T-27, RF-27). */

import { apiFetch } from '../../services/api';
import type {
  Conductor,
  CuentaConductorCreada,
  DatosConductor,
  DatosCuentaConductor,
  ElementoFlotaEnVivo,
} from './types';

export async function obtenerFlotaEnVivo(): Promise<ElementoFlotaEnVivo[]> {
  return apiFetch<ElementoFlotaEnVivo[]>('/tracking/flota');
}

export async function listarConductores(): Promise<Conductor[]> {
  return apiFetch<Conductor[]>('/drivers');
}

export async function crearCuentaConductor(
  datos: DatosCuentaConductor,
): Promise<CuentaConductorCreada> {
  return apiFetch<CuentaConductorCreada>('/auth/conductores', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function crearConductor(
  datos: DatosConductor,
): Promise<Conductor> {
  return apiFetch<Conductor>('/drivers', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function desactivarConductor(id: string): Promise<void> {
  await apiFetch(`/drivers/${encodeURIComponent(id)}/desactivar`, {
    method: 'PATCH',
  });
}

export async function restablecerContrasenaConductor(
  usuarioId: string,
  contrasena: string,
): Promise<void> {
  await apiFetch(
    `/auth/conductores/${encodeURIComponent(usuarioId)}/contrasena`,
    {
      method: 'PATCH',
      body: JSON.stringify({ contrasena }),
    },
  );
}
