/** Tipos de reportes de ventas y ocupación en AdminWeb (T-37, T-38, RF-35..RF-37). */

export interface FilaReporteVentas {
  rutaId: string;
  nombreRuta: string;
  boletosVendidos: number;
  ingresosTotales: number;
  moneda: string;
}

export interface ResumenReporteVentas {
  desde?: string;
  hasta?: string;
  totalBoletos: number;
  totalIngresos: number;
  moneda: string;
  porRuta: FilaReporteVentas[];
}

export interface FilaReporteOcupacion {
  viajeId: string;
  rutaId: string;
  nombreRuta: string;
  fechaHoraSalida: string;
  capacidadAsientos: number;
  asientosVendidos: number;
  porcentajeOcupacion: number;
}

export interface ResumenReporteOcupacion {
  desde?: string;
  hasta?: string;
  totalViajes: number;
  ocupacionPromedioPorcentaje: number;
  viajes: FilaReporteOcupacion[];
}

export interface FiltroFechasReporte {
  desde?: string;
  hasta?: string;
}
