/** Servicio de monitoreo de flota en vivo (T-27, RF-27). */

import { apiFetch } from '../../services/api';
import type { ElementoFlotaEnVivo } from './types';

export async function obtenerFlotaEnVivo(): Promise<ElementoFlotaEnVivo[]> {
  return apiFetch<ElementoFlotaEnVivo[]>('/tracking/flota');
}
