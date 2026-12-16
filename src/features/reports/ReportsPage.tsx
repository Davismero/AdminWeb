/** Reportes de ventas, ocupación (sentados/de pie) y conciliación de efectivo (T-37, T-38). */

import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../services/api';
import { Aviso } from '../../shared/components/Aviso';
import { listarConductores, listarViajes } from '../fleet/fleet.service';
import type { Conductor, Viaje } from '../fleet/types';
import { listarRutas } from '../routes/routes.service';
import type { Ruta } from '../routes/types';

interface BoletoReporte {
  id: string;
  viajeId: string;
  numeroAsiento: number | null;
  tipoUbicacion?: 'asiento' | 'de_pie';
  numeroDePie?: number;
  etiquetaUbicacion?: string;
  estado: string;
  metodoPago?: 'tarjeta' | 'efectivo';
  aprobadoPorConductorId?: string;
  creadoEn: string;
}

export function ReportsPage() {
  const [boletos, setBoletos] = useState<BoletoReporte[]>([]);
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function cargar() {
      setCargando(true);
      setError(null);
      try {
        const [listaBoletos, listaViajes, listaRutas, listaConductores] =
          await Promise.all([
            apiFetch<BoletoReporte[]>('/bookings'),
            listarViajes(),
            listarRutas(),
            listarConductores(),
          ]);
        setBoletos(listaBoletos);
        setViajes(listaViajes);
        setRutas(listaRutas);
        setConductores(listaConductores);
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'No se pudieron cargar los reportes.',
        );
      } finally {
        setCargando(false);
      }
    }
    void cargar();
  }, []);

  const resumen = useMemo(() => {
    const mapaViajes = new Map(viajes.map((v) => [v.id, v]));
    const activos = boletos.filter(
      (b) => b.estado !== 'cancelado' && b.estado !== 'expirado',
    );
    const pagados = activos.filter(
      (b) =>
        b.estado === 'emitido' || b.estado === 'pagado' || b.estado === 'usado',
    );
    const dePie = activos.filter((b) => b.tipoUbicacion === 'de_pie');
    const vouchersPendientes = activos.filter(
      (b) => b.estado === 'pendiente_efectivo',
    );
    const efectivoAprobado = activos.filter(
      (b) => b.metodoPago === 'efectivo' && b.estado === 'usado',
    );

    const totalIngresos = pagados.reduce((acc, b) => {
      const viaje = mapaViajes.get(b.viajeId);
      return acc + Number(viaje?.precio ?? 0);
    }, 0);

    const cajaPorConductor = new Map<
      string,
      { cantidad: number; monto: number }
    >();
    for (const b of efectivoAprobado) {
      const id = b.aprobadoPorConductorId ?? 'sin-conductor';
      const viaje = mapaViajes.get(b.viajeId);
      const actual = cajaPorConductor.get(id) ?? { cantidad: 0, monto: 0 };
      cajaPorConductor.set(id, {
        cantidad: actual.cantidad + 1,
        monto: actual.monto + Number(viaje?.precio ?? 0),
      });
    }

    return {
      totalActivos: activos.length,
      totalPagados: pagados.length,
      totalDePie: dePie.length,
      vouchersPendientes: vouchersPendientes.length,
      efectivoAprobado: efectivoAprobado.length,
      totalIngresos,
      cajaPorConductor,
    };
  }, [boletos, viajes]);

  function exportarCsv() {
    const mapaViajes = new Map(viajes.map((v) => [v.id, v]));
    const mapaRutas = new Map(rutas.map((r) => [r.id, r.nombre]));
    const filas = [
      [
        'ID',
        'Ruta',
        'Ubicación',
        'Estado',
        'Método pago',
        'Precio USD',
        'Fecha',
      ],
      ...boletos.map((b) => {
        const viaje = mapaViajes.get(b.viajeId);
        const nombreRuta = viaje ? (mapaRutas.get(viaje.rutaId) ?? '-') : '-';
        const ubicacion =
          b.etiquetaUbicacion ??
          (b.tipoUbicacion === 'de_pie'
            ? `De pie #${b.numeroDePie ?? 1}`
            : `Asiento ${b.numeroAsiento ?? '-'}`);
        return [
          b.id,
          nombreRuta,
          ubicacion,
          b.estado,
          b.metodoPago ?? 'tarjeta',
          viaje ? Number(viaje.precio).toFixed(2) : '0.00',
          new Date(b.creadoEn).toLocaleString(),
        ];
      }),
    ];
    const contenido =
      '\uFEFF' +
      filas
        .map((f) =>
          f
            .map((celda) => `"${String(celda).replaceAll('"', '""')}"`)
            .join(','),
        )
        .join('\n');
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `reporte-tosabus-${new Date().toISOString().slice(0, 10)}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="tosabus-rejilla">
      <section className="tosabus-tarjeta">
        <div className="tosabus-cabecera-seccion">
          <h2 className="tosabus-subtitulo">Resumen de ventas y ocupación</h2>
          <button
            className="tosabus-boton-primario"
            type="button"
            onClick={exportarCsv}
            disabled={cargando || boletos.length === 0}
          >
            Exportar CSV (Excel)
          </button>
        </div>

        {error ? <Aviso tipo="error" mensaje={error} /> : null}

        {cargando ? (
          <p className="tosabus-texto-secundario">Cargando métricas...</p>
        ) : (
          <div className="tosabus-kpis">
            <div className="tosabus-kpi">
              <span className="tosabus-texto-secundario">
                Ingresos confirmados
              </span>
              <strong>${resumen.totalIngresos.toFixed(2)} USD</strong>
            </div>
            <div className="tosabus-kpi">
              <span className="tosabus-texto-secundario">
                Boletos pagados/usados
              </span>
              <strong>{resumen.totalPagados}</strong>
            </div>
            <div className="tosabus-kpi">
              <span className="tosabus-texto-secundario">Pasajeros de pie</span>
              <strong>{resumen.totalDePie}</strong>
            </div>
            <div className="tosabus-kpi">
              <span className="tosabus-texto-secundario">
                Vouchers efectivo pendientes
              </span>
              <strong>{resumen.vouchersPendientes}</strong>
            </div>
          </div>
        )}
      </section>

      <section className="tosabus-tarjeta">
        <h2 className="tosabus-subtitulo">
          Conciliación de efectivo por conductor
        </h2>
        {resumen.cajaPorConductor.size === 0 ? (
          <p className="tosabus-texto-secundario">
            Todavía no hay cobros en efectivo aprobados por conductores.
          </p>
        ) : (
          <ul className="tosabus-lista">
            {Array.from(resumen.cajaPorConductor.entries()).map(
              ([conductorId, datos]) => {
                const conductor = conductores.find(
                  (c) => c.id === conductorId || c.usuarioId === conductorId,
                );
                return (
                  <li className="tosabus-elemento" key={conductorId}>
                    <div>
                      <strong>{conductor?.nombre ?? conductorId}</strong>
                      <p className="tosabus-texto-secundario">
                        {datos.cantidad} boleto(s) cobrados en efectivo
                      </p>
                    </div>
                    <strong>${datos.monto.toFixed(2)} USD</strong>
                  </li>
                );
              },
            )}
          </ul>
        )}
      </section>
    </div>
  );
}
