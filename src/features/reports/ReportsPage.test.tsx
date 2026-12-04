import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContextoSesion } from '../auth/auth.context';
import { ReportsPage } from './ReportsPage';
import * as reportsService from './reports.service';

describe('ReportsPage — T-37 y T-38 (RF-35..RF-37)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  function renderConSesion() {
    return render(
      <ContextoSesion.Provider
        value={{
          sesion: {
            accessToken: 'tok-1',
            refreshToken: 'ref-1',
            rol: 'administrador',
            companyId: 'comp-1',
            expiraEn: '2030-01-01T00:00:00.000Z',
          },
          token: 'tok-1',
          iniciar: async () => {},
          salir: async () => {},
        }}
      >
        <ReportsPage />
      </ContextoSesion.Provider>,
    );
  }

  it('muestra resumen de ventas, ocupación y botones de exportación PDF/Excel', async () => {
    vi.spyOn(reportsService, 'obtenerReporteVentas').mockResolvedValue({
      totalBoletos: 8,
      totalIngresos: 20,
      moneda: 'USD',
      porRuta: [
        {
          rutaId: 'r-1',
          nombreRuta: 'Tosagua - Chone',
          boletosVendidos: 8,
          ingresosTotales: 20,
          moneda: 'USD',
        },
      ],
    });
    vi.spyOn(reportsService, 'obtenerReporteOcupacion').mockResolvedValue({
      totalViajes: 1,
      ocupacionPromedioPorcentaje: 50,
      viajes: [
        {
          viajeId: 'v-1',
          rutaId: 'r-1',
          nombreRuta: 'Tosagua - Chone',
          fechaHoraSalida: '2026-12-10T08:00:00.000Z',
          capacidadAsientos: 40,
          asientosVendidos: 20,
          porcentajeOcupacion: 50,
        },
      ],
    });

    renderConSesion();

    await waitFor(() => {
      expect(screen.getByText(/Tosagua - Chone: 8 boletos/)).toBeTruthy();
    });

    expect(screen.getByText(/Tosagua - Chone: 20\/40 \(50%\)/)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Exportar ventas Excel (CSV)' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Exportar ventas PDF' }),
    ).toBeTruthy();
  });
});
