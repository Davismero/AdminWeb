/** Tipos para el monitoreo de flota en vivo en el panel web (T-27, RF-27). */

export interface ElementoFlotaEnVivo {
  viajeId: string;
  rutaId: string;
  nombreRuta: string;
  busId: string;
  conductorId: string;
  fechaHoraSalida: string;
  fechaHoraLlegada: string;
  latitud: number | null;
  longitud: number | null;
  velocidadKmh: number | null;
  registradoEn: string | null;
}

export interface Conductor {
  id: string;
  nombre: string;
  licencia: string;
  telefono: string | null;
  usuarioId?: string | null;
  correo?: string | null;
  activo: boolean;
}

export interface DatosConductor {
  nombre: string;
  licencia: string;
  telefono?: string | null;
  usuarioId?: string | null;
}

export interface DatosCuentaConductor {
  correo: string;
  contrasena: string;
}

export interface CuentaConductorCreada {
  id: string;
  correo: string;
  rol: string;
}
