/** Servicio de tarifas del panel (T-08, RF-09). */

import { apiFetch, queryString } from '../../services/api';
import type { DatosTarifa, PrecioTramo, Tarifa } from './types';

export async function listarTarifas(rutaId: string): Promise<Tarifa[]> {
  return apiFetch<Tarifa[]>(`/fares${queryString({ rutaId })}`);
}

/** Crea una tarifa nueva; RF-09 exige vigencia futura para no afectar reservas pasadas. */
export async function crearTarifa(datos: DatosTarifa): Promise<Tarifa> {
  return apiFetch<Tarifa>('/fares', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function desactivarTarifa(id: string): Promise<Tarifa> {
  return apiFetch<Tarifa>(`/fares/${encodeURIComponent(id)}/desactivar`, {
    method: 'PATCH',
  });
}

export async function consultarTramo(parametros: {
  rutaId: string;
  origenId: string;
  destinoId: string;
  fecha: string;
}): Promise<PrecioTramo> {
  return apiFetch<PrecioTramo>(`/fares/tramo${queryString(parametros)}`);
}
