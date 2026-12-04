/** Utilidades de fecha para tarifas (T-08, RF-09). */

/** Fecha de mañana en YYYY-MM-DD: RF-09 exige que el cambio solo afecte a reservas nuevas. */
export function fechaFutura(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 1);
  return fecha.toISOString().slice(0, 10);
}

/** Fecha de hoy en YYYY-MM-DD. */
export function fechaHoy(): string {
  return new Date().toISOString().slice(0, 10);
}
