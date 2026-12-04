/** Servicio de reportes y exportación PDF/Excel en AdminWeb (T-37, T-38, RF-35..RF-37). */

import { apiFetch, urlApi } from '../../services/api';
import type {
  FiltroFechasReporte,
  ResumenReporteOcupacion,
  ResumenReporteVentas,
} from './types';

function construirQuery(
  filtro: FiltroFechasReporte,
  extra?: Record<string, string>,
): string {
  const params = new URLSearchParams();
  if (filtro.desde) params.set('desde', `${filtro.desde}T00:00:00.000Z`);
  if (filtro.hasta) params.set('hasta', `${filtro.hasta}T23:59:59.999Z`);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      params.set(k, v);
    }
  }
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

export async function obtenerReporteVentas(
  filtro: FiltroFechasReporte = {},
): Promise<ResumenReporteVentas> {
  return apiFetch<ResumenReporteVentas>(
    `/reports/ventas${construirQuery(filtro)}`,
  );
}

export async function obtenerReporteOcupacion(
  filtro: FiltroFechasReporte = {},
): Promise<ResumenReporteOcupacion> {
  return apiFetch<ResumenReporteOcupacion>(
    `/reports/ocupacion${construirQuery(filtro)}`,
  );
}

export async function descargarExportacionReporte(
  tipo: 'ventas' | 'ocupacion',
  formato: 'csv' | 'pdf',
  filtro: FiltroFechasReporte,
  token: string | null,
): Promise<Blob> {
  const url = urlApi(
    `/reports/${tipo}/exportar${construirQuery(filtro, { formato })}`,
  );
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`No se pudo exportar el reporte (${res.status}).`);
  }
  return res.blob();
}
