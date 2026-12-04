/** Servicio de rutas y paradas del panel (T-08, RF-08). */

import { apiFetch } from '../../services/api';
import type { DatosParada, DatosRuta, Parada, Ruta } from './types';

export async function listarRutas(): Promise<Ruta[]> {
  return apiFetch<Ruta[]>('/routes');
}

export async function obtenerRuta(id: string): Promise<Ruta> {
  return apiFetch<Ruta>(`/routes/${encodeURIComponent(id)}`);
}

export async function crearRuta(datos: DatosRuta): Promise<Ruta> {
  return apiFetch<Ruta>('/routes', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function editarRuta(id: string, datos: DatosRuta): Promise<Ruta> {
  return apiFetch<Ruta>(`/routes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  });
}

export async function desactivarRuta(id: string): Promise<Ruta> {
  return apiFetch<Ruta>(`/routes/${encodeURIComponent(id)}/desactivar`, {
    method: 'PATCH',
  });
}

export async function anadirParada(
  rutaId: string,
  datos: DatosParada,
): Promise<Parada> {
  return apiFetch<Parada>(`/routes/${encodeURIComponent(rutaId)}/paradas`, {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}

export async function editarParada(
  rutaId: string,
  paradaId: string,
  datos: DatosParada,
): Promise<Parada> {
  return apiFetch<Parada>(
    `/routes/${encodeURIComponent(rutaId)}/paradas/${encodeURIComponent(paradaId)}`,
    { method: 'PATCH', body: JSON.stringify(datos) },
  );
}

export async function eliminarParada(
  rutaId: string,
  paradaId: string,
): Promise<void> {
  await apiFetch<void>(
    `/routes/${encodeURIComponent(rutaId)}/paradas/${encodeURIComponent(paradaId)}`,
    { method: 'DELETE' },
  );
}

export async function reordenarParadas(
  rutaId: string,
  idsEnOrden: string[],
): Promise<Ruta> {
  return apiFetch<Ruta>(
    `/routes/${encodeURIComponent(rutaId)}/paradas/reordenar`,
    { method: 'PATCH', body: JSON.stringify({ idsEnOrden }) },
  );
}
