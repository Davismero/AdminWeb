/**
 * Pestaña de Reportes de ventas, ocupación y exportación PDF/Excel (T-37, T-38, RF-35..RF-37).
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/auth.context';
import { Aviso } from '../../shared/components/Aviso';
import {
  descargarExportacionReporte,
  obtenerReporteOcupacion,
  obtenerReporteVentas,
} from './reports.service';
import type { ResumenReporteOcupacion, ResumenReporteVentas } from './types';

export function ReportsPage() {
  const { token } = useAuth();
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [ventas, setVentas] = useState<ResumenReporteVentas | null>(null);
  const [ocupacion, setOcupacion] = useState<ResumenReporteOcupacion | null>(
    null,
  );
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (fDesde: string, fHasta: string) => {
    setCargando(true);
    try {
      const filtro = {
        desde: fDesde || undefined,
        hasta: fHasta || undefined,
      };
      const [resVentas, resOcupacion] = await Promise.all([
        obtenerReporteVentas(filtro),
        obtenerReporteOcupacion(filtro),
      ]);
      setVentas(resVentas);
      setOcupacion(resOcupacion);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar los reportes.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const iniciar = async () => {
      try {
        const [resVentas, resOcupacion] = await Promise.all([
          obtenerReporteVentas({}),
          obtenerReporteOcupacion({}),
        ]);
        if (!activo) return;
        setVentas(resVentas);
        setOcupacion(resOcupacion);
        setError(null);
      } catch (err) {
        if (!activo) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los reportes.',
        );
      } finally {
        if (activo) setCargando(false);
      }
    };
    void iniciar();
    return () => {
      activo = false;
    };
  }, []);

  const exportar = async (
    tipo: 'ventas' | 'ocupacion',
    formato: 'csv' | 'pdf',
  ) => {
    try {
      const blob = await descargarExportacionReporte(
        tipo,
        formato,
        { desde: desde || undefined, hasta: hasta || undefined },
        token,
      );
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `reporte-${tipo}.${formato}`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al exportar reporte.',
      );
    }
  };

  return (
    <section aria-labelledby="titulo-reportes">
      <div className="tosabus-cabecera-seccion">
        <div>
          <h2 id="titulo-reportes" className="tosabus-subtitulo">
            Reportes de ventas y ocupación
          </h2>
          <p className="tosabus-texto-secundario">
            Consulta ingresos por ruta, ocupación por viaje y exporta en Excel
            (CSV) o PDF.
          </p>
        </div>
      </div>

      <div
        className="tosabus-tarjeta"
        style={{ marginBottom: 'var(--tosabus-espacio-2)' }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--tosabus-espacio-2)',
            alignItems: 'end',
          }}
        >
          <div>
            <label htmlFor="reporte-desde">Desde</label>
            <input
              id="reporte-desde"
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="reporte-hasta">Hasta</label>
            <input
              id="reporte-hasta"
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="tosabus-boton-primario"
            onClick={() => void cargar(desde, hasta)}
          >
            Consultar
          </button>
          <button
            type="button"
            className="tosabus-boton-secundario"
            onClick={() => void exportar('ventas', 'csv')}
          >
            Exportar ventas Excel (CSV)
          </button>
          <button
            type="button"
            className="tosabus-boton-secundario"
            onClick={() => void exportar('ventas', 'pdf')}
          >
            Exportar ventas PDF
          </button>
          <button
            type="button"
            className="tosabus-boton-secundario"
            onClick={() => void exportar('ocupacion', 'csv')}
          >
            Exportar ocupación Excel (CSV)
          </button>
          <button
            type="button"
            className="tosabus-boton-secundario"
            onClick={() => void exportar('ocupacion', 'pdf')}
          >
            Exportar ocupación PDF
          </button>
        </div>
      </div>

      {error && <Aviso tipo="error" mensaje={error} />}

      {cargando ? (
        <p className="tosabus-texto-secundario">Cargando reportes...</p>
      ) : (
        <div className="tosabus-rejilla">
          <article className="tosabus-tarjeta">
            <h3>Resumen de ventas</h3>
            <p>
              Boletos vendidos: <strong>{ventas?.totalBoletos ?? 0}</strong>
            </p>
            <p>
              Ingresos totales:{' '}
              <strong>
                {(ventas?.totalIngresos ?? 0).toFixed(2)}{' '}
                {ventas?.moneda ?? 'USD'}
              </strong>
            </p>
            {ventas && ventas.porRuta.length > 0 ? (
              <ul>
                {ventas.porRuta.map((r) => (
                  <li key={r.rutaId}>
                    {r.nombreRuta}: {r.boletosVendidos} boletos ·{' '}
                    {r.ingresosTotales.toFixed(2)} {r.moneda}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tosabus-texto-secundario">
                Sin ventas registradas en este periodo.
              </p>
            )}
          </article>

          <article className="tosabus-tarjeta">
            <h3>Ocupación por viaje</h3>
            <p>
              Viajes analizados: <strong>{ocupacion?.totalViajes ?? 0}</strong>
            </p>
            <p>
              Ocupación promedio:{' '}
              <strong>{ocupacion?.ocupacionPromedioPorcentaje ?? 0}%</strong>
            </p>
            {ocupacion && ocupacion.viajes.length > 0 ? (
              <ul>
                {ocupacion.viajes.map((v) => (
                  <li key={v.viajeId}>
                    {v.nombreRuta}: {v.asientosVendidos}/{v.capacidadAsientos} (
                    {v.porcentajeOcupacion}%)
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tosabus-texto-secundario">
                Sin viajes en este periodo.
              </p>
            )}
          </article>
        </div>
      )}
    </section>
  );
}
