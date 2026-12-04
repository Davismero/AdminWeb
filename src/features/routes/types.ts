/** Tipos del dominio Ruta y Parada (T-08, RF-08). */

export interface Parada {
  id: string;
  nombre: string;
  direccion: string;
  latitud: number;
  longitud: number;
  orden: number;
}

export interface Ruta {
  id: string;
  nombre: string;
  origen: string;
  destino: string;
  activa: boolean;
  paradas: Parada[];
}

export type DatosRuta = Pick<Ruta, 'nombre' | 'origen' | 'destino'>;

export type DatosParada = Pick<
  Parada,
  'nombre' | 'direccion' | 'latitud' | 'longitud'
>;
