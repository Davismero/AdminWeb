/** Tipos del dominio Tarifa (T-08, RF-09). */

export interface Tarifa {
  id: string;
  rutaId: string;
  paradaOrigenId: string;
  paradaDestinoId: string;
  precio: number;
  moneda: string;
  activa: boolean;
  vigenteDesde: string | null;
  vigenteHasta: string | null;
}

export type DatosTarifa = Pick<
  Tarifa,
  | 'rutaId'
  | 'paradaOrigenId'
  | 'paradaDestinoId'
  | 'precio'
  | 'moneda'
  | 'vigenteDesde'
  | 'vigenteHasta'
>;

/** Respuesta de `GET /fares/tramo` (RF-07). */
export interface PrecioTramo {
  precio: number;
  moneda: string;
  vigenteDesde: string | null;
  vigenteHasta: string | null;
}
