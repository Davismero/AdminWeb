/**
 * Mapa y monitoreo de flota en vivo para administradores (T-27, RF-27).
 * Usa exclusivamente tokens de `src/styles/tokens.css` y clases de `tema.css`.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { obtenerFlotaEnVivo } from './fleet.service';
import type { ElementoFlotaEnVivo } from './types';

interface PropsLiveFleetPage {
  intervaloMs?: number;
}

interface PuntoMapa {
  item: ElementoFlotaEnVivo;
  x: number;
  y: number;
}

const ANCHO_MAPA = 760;
const ALTO_MAPA = 360;
const MARGEN_MAPA = 48;

function proyectarPuntos(elementos: ElementoFlotaEnVivo[]): PuntoMapa[] {
  const conGps = elementos.filter(
    (e) => typeof e.latitud === 'number' && typeof e.longitud === 'number',
  );
  if (conGps.length === 0) return [];

  const lats = conGps.map((e) => e.latitud as number);
  const lngs = conGps.map((e) => e.longitud as number);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const rangoLat = Math.max(maxLat - minLat, 0.02);
  const rangoLng = Math.max(maxLng - minLng, 0.02);
  const anchoUtil = ANCHO_MAPA - MARGEN_MAPA * 2;
  const altoUtil = ALTO_MAPA - MARGEN_MAPA * 2;

  return conGps.map((item) => {
    const lat = item.latitud as number;
    const lng = item.longitud as number;
    const x =
      conGps.length === 1
        ? ANCHO_MAPA / 2
        : MARGEN_MAPA + ((lng - minLng) / rangoLng) * anchoUtil;
    const y =
      conGps.length === 1
        ? ALTO_MAPA / 2
        : ALTO_MAPA - MARGEN_MAPA - ((lat - minLat) / rangoLat) * altoUtil;
    return { item, x, y };
  });
}

function formatearHora(iso: string | null): string {
  if (!iso) return 'Sin registro';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleTimeString('es-EC', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function LiveFleetPage({ intervaloMs = 5000 }: PropsLiveFleetPage) {
  const [flota, setFlota] = useState<ElementoFlotaEnVivo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    try {
      const datos = await obtenerFlotaEnVivo();
      setFlota(datos);
      setError(null);
      setSeleccionadoId((actual) => {
        if (actual && datos.some((d) => d.viajeId === actual)) {
          return actual;
        }
        return datos[0]?.viajeId ?? null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la flota en vivo.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const sincronizar = async () => {
      try {
        const datos = await obtenerFlotaEnVivo();
        if (!activo) return;
        setFlota(datos);
        setError(null);
        setSeleccionadoId((actual) => {
          if (actual && datos.some((d) => d.viajeId === actual)) {
            return actual;
          }
          return datos[0]?.viajeId ?? null;
        });
      } catch (err) {
        if (!activo) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la flota en vivo.',
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    void sincronizar();
    const id = window.setInterval(() => {
      void sincronizar();
    }, intervaloMs);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, [intervaloMs]);

  const puntos = useMemo(() => proyectarPuntos(flota), [flota]);
  const conSenal = puntos.length;
  const seleccionado =
    flota.find((item) => item.viajeId === seleccionadoId) ?? null;

  return (
    <section aria-labelledby="titulo-flota-en-vivo">
      <div className="tosabus-cabecera-seccion">
        <div>
          <h2 id="titulo-flota-en-vivo" className="tosabus-subtitulo">
            Flota en vivo
          </h2>
          <p className="tosabus-texto-secundario">
            {flota.length} viaje(s) en curso · {conSenal} con señal GPS activa
          </p>
        </div>
        <button
          type="button"
          className="tosabus-boton-secundario"
          onClick={() => void cargar()}
        >
          Actualizar ahora
        </button>
      </div>

      {error && <Aviso tipo="error" mensaje={error} />}

      {cargando ? (
        <p className="tosabus-texto-secundario">Cargando flota en vivo...</p>
      ) : flota.length === 0 ? (
        <div className="tosabus-tarjeta">
          <p className="tosabus-texto-secundario">
            No hay buses en curso en este momento.
          </p>
        </div>
      ) : (
        <div className="tosabus-rejilla">
          <div className="tosabus-tarjeta" style={{ gridColumn: '1 / -1' }}>
            <svg
              viewBox={`0 0 ${ANCHO_MAPA} ${ALTO_MAPA}`}
              role="img"
              aria-label="Mapa de flota en vivo"
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: '360px',
                backgroundColor: 'var(--tosabus-crema)',
                border: '1px solid var(--tosabus-borde)',
                borderRadius: 'var(--tosabus-radio)',
                display: 'block',
              }}
            >
              {[1, 2, 3].map((i) => (
                <line
                  key={`h-${i}`}
                  x1={0}
                  y1={(ALTO_MAPA / 4) * i}
                  x2={ANCHO_MAPA}
                  y2={(ALTO_MAPA / 4) * i}
                  stroke="var(--tosabus-borde)"
                  strokeDasharray="4 4"
                />
              ))}
              {[1, 2, 3, 4].map((i) => (
                <line
                  key={`v-${i}`}
                  x1={(ANCHO_MAPA / 5) * i}
                  y1={0}
                  x2={(ANCHO_MAPA / 5) * i}
                  y2={ALTO_MAPA}
                  stroke="var(--tosabus-borde)"
                  strokeDasharray="4 4"
                />
              ))}

              {puntos.length === 0 ? (
                <text
                  x={ANCHO_MAPA / 2}
                  y={ALTO_MAPA / 2}
                  textAnchor="middle"
                  fill="var(--tosabus-texto-secundario)"
                  fontSize="14"
                >
                  Viajes en curso sin señal GPS todavía
                </text>
              ) : (
                puntos.map(({ item, x, y }) => {
                  const esActivo = item.viajeId === seleccionadoId;
                  return (
                    <g
                      key={item.viajeId}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSeleccionadoId(item.viajeId)}
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={esActivo ? 16 : 12}
                        fill={
                          esActivo
                            ? 'var(--tosabus-dorado)'
                            : 'var(--tosabus-verde)'
                        }
                        stroke="var(--tosabus-verde-oscuro)"
                        strokeWidth={esActivo ? 3 : 2}
                      />
                      <text
                        x={x}
                        y={y + 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill={
                          esActivo
                            ? 'var(--tosabus-texto)'
                            : 'var(--tosabus-blanco)'
                        }
                      >
                        Bus
                      </text>
                      <text
                        x={x}
                        y={y + 30}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="600"
                        fill="var(--tosabus-texto)"
                      >
                        {item.nombreRuta}
                      </text>
                    </g>
                  );
                })
              )}
            </svg>

            {seleccionado &&
              seleccionado.latitud !== null &&
              seleccionado.longitud !== null && (
                <p
                  className="tosabus-texto-secundario"
                  style={{ marginTop: 'var(--tosabus-espacio-1)' }}
                >
                  Bus seleccionado: <strong>{seleccionado.nombreRuta}</strong> ·{' '}
                  {seleccionado.latitud.toFixed(5)},{' '}
                  {seleccionado.longitud.toFixed(5)} ·{' '}
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${seleccionado.latitud}&mlon=${seleccionado.longitud}#map=15/${seleccionado.latitud}/${seleccionado.longitud}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver en OpenStreetMap
                  </a>
                </p>
              )}
          </div>

          {flota.map((item) => {
            const tieneGps = item.latitud !== null && item.longitud !== null;
            const esActivo = item.viajeId === seleccionadoId;
            return (
              <article
                key={item.viajeId}
                className="tosabus-tarjeta"
                style={{
                  borderColor: esActivo
                    ? 'var(--tosabus-verde)'
                    : 'var(--tosabus-borde)',
                }}
              >
                <div className="tosabus-fila-cabecera">
                  <h3>{item.nombreRuta}</h3>
                  <span className="tosabus-texto-secundario">
                    {tieneGps ? 'En vivo' : 'Esperando GPS'}
                  </span>
                </div>
                <p className="tosabus-texto-secundario">
                  Bus: {item.busId} · Conductor: {item.conductorId}
                </p>
                {tieneGps ? (
                  <p>
                    Velocidad:{' '}
                    {item.velocidadKmh !== null
                      ? `${Math.round(item.velocidadKmh)} km/h`
                      : 'N/D'}{' '}
                    · Último reporte: {formatearHora(item.registradoEn)}
                  </p>
                ) : (
                  <p className="tosabus-texto-secundario">
                    Sin coordenadas registradas todavía.
                  </p>
                )}
                <button
                  type="button"
                  className="tosabus-boton-secundario"
                  onClick={() => setSeleccionadoId(item.viajeId)}
                >
                  {esActivo ? 'Seleccionado' : 'Ubicar en el mapa'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
