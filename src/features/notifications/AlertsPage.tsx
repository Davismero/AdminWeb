/** Envío de avisos operativos a pasajeros (retrasos, cambios de horario, cancelaciones) (T-35, RF-30). */

import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { Aviso } from '../../shared/components/Aviso';
import { listarViajes } from '../fleet/fleet.service';
import type { Viaje } from '../fleet/types';
import { listarRutas } from '../routes/routes.service';
import type { Ruta } from '../routes/types';

type TipoNovedad = 'retraso' | 'cambio_horario' | 'cancelacion';

export function AlertsPage() {
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [viajeId, setViajeId] = useState('');
  const [tipoNovedad, setTipoNovedad] = useState<TipoNovedad>('retraso');
  const [detalle, setDetalle] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const [listaViajes, listaRutas] = await Promise.all([
          listarViajes(),
          listarRutas(),
        ]);
        if (!activo) return;
        setViajes(listaViajes);
        setRutas(listaRutas);
        if (listaViajes.length > 0) setViajeId(listaViajes[0].id);
      } catch (e) {
        if (!activo) return;
        setError(
          e instanceof Error ? e.message : 'No se pudieron cargar los viajes.',
        );
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargar();
    return () => {
      activo = false;
    };
  }, []);

  async function manejarEnvio(evento: React.FormEvent) {
    evento.preventDefault();
    if (!viajeId || !detalle.trim()) return;
    setEnviando(true);
    setError(null);
    setExito(null);
    try {
      const res = await apiFetch<{ pasajerosNotificados?: number }>(
        `/notifications/viajes/${encodeURIComponent(viajeId)}/novedades`,
        {
          method: 'POST',
          body: JSON.stringify({ tipoNovedad, detalle: detalle.trim() }),
        },
      );
      setExito(
        `Aviso enviado (${res.pasajerosNotificados ?? 0} pasajero(s) notificados).`,
      );
      setDetalle('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el aviso.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tosabus-tarjeta">
      <h2 className="tosabus-subtitulo">Avisos operativos a pasajeros</h2>
      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {exito ? <Aviso tipo="exito" mensaje={exito} /> : null}

      {cargando ? (
        <p className="tosabus-texto-secundario">Cargando viajes...</p>
      ) : viajes.length === 0 ? (
        <p className="tosabus-texto-secundario">
          No hay viajes registrados para enviar avisos.
        </p>
      ) : (
        <form className="tosabus-formulario" onSubmit={manejarEnvio}>
          <div className="tosabus-campo">
            <label htmlFor="aviso-viaje">Viaje afectado</label>
            <select
              id="aviso-viaje"
              value={viajeId}
              onChange={(e) => setViajeId(e.target.value)}
              required
            >
              {viajes.map((v) => {
                const ruta = rutas.find((r) => r.id === v.rutaId);
                return (
                  <option key={v.id} value={v.id}>
                    {ruta?.nombre ?? v.rutaId} ·{' '}
                    {new Date(v.fechaHoraSalida).toLocaleString()}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="tosabus-campo">
            <label htmlFor="aviso-tipo">Tipo de novedad</label>
            <select
              id="aviso-tipo"
              value={tipoNovedad}
              onChange={(e) => setTipoNovedad(e.target.value as TipoNovedad)}
            >
              <option value="retraso">Retraso</option>
              <option value="cambio_horario">Cambio de horario</option>
              <option value="cancelacion">Cancelación</option>
            </select>
          </div>

          <div className="tosabus-campo">
            <label htmlFor="aviso-detalle">Mensaje para los pasajeros</label>
            <textarea
              id="aviso-detalle"
              rows={3}
              value={detalle}
              onChange={(e) => setDetalle(e.target.value)}
              placeholder="Ej. Salida retrasada 15 minutos por tráfico en la vía."
              required
            />
          </div>

          <button
            className="tosabus-boton-primario"
            type="submit"
            disabled={enviando || !viajeId}
          >
            {enviando ? 'Enviando aviso...' : 'Enviar aviso'}
          </button>
        </form>
      )}
    </section>
  );
}
