/** Servicio de horarios del panel (T-08, RF-08). */

import { apiFetch, queryString } from '../../services/api';
import type { DatosHorario, Horario } from './types';

export async function listarHorarios(
  rutaId: string,
  fecha: string,
): Promise<Horario[]> {
  return apiFetch<Horario[]>(`/schedules${queryString({ rutaId, fecha })}`);
}

export async function crearHorario(datos: DatosHorario): Promise<Horario> {
  return apiFetch<Horario>('/schedules', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function editarHorario(
  id: string,
  datos: Omit<DatosHorario, 'rutaId'>,
): Promise<Horario> {
  return apiFetch<Horario>(`/schedules/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  });
}

export async function desactivarHorario(id: string): Promise<Horario> {
  return apiFetch<Horario>(`/schedules/${encodeURIComponent(id)}/desactivar`, {
    method: 'PATCH',
  });
}
