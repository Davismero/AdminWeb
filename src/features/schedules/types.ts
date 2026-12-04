/** Tipos del dominio Horario (T-08, RF-08). */

export interface Horario {
  id: string;
  rutaId: string;
  horaSalida: string;
  diasSemana: number[];
  activo: boolean;
  vigenteDesde: string | null;
  vigenteHasta: string | null;
}

export type DatosHorario = Pick<
  Horario,
  'rutaId' | 'horaSalida' | 'diasSemana' | 'vigenteDesde' | 'vigenteHasta'
>;
