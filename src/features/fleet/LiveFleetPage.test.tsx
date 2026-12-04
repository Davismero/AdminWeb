import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LiveFleetPage } from './LiveFleetPage';
import * as fleetService from './fleet.service';
import type { ElementoFlotaEnVivo } from './types';

const flotaDemo: ElementoFlotaEnVivo[] = [
  {
    viajeId: 'viaje-1',
    rutaId: 'ruta-1',
    nombreRuta: 'Tosagua - Calceta',
    busId: 'bus-101',
    conductorId: 'cond-1',
    fechaHoraSalida: '2026-12-10T08:00:00.000Z',
    fechaHoraLlegada: '2026-12-10T10:00:00.000Z',
    latitud: -0.784,
    longitud: -80.236,
    velocidadKmh: 52,
    registradoEn: '2026-12-10T08:15:00.000Z',
  },
  {
    viajeId: 'viaje-2',
    rutaId: 'ruta-2',
    nombreRuta: 'Tosagua - Chone',
    busId: 'bus-102',
    conductorId: 'cond-2',
    fechaHoraSalida: '2026-12-10T08:30:00.000Z',
    fechaHoraLlegada: '2026-12-10T10:30:00.000Z',
    latitud: null,
    longitud: null,
    velocidadKmh: null,
    registradoEn: null,
  },
];

describe('LiveFleetPage — T-27 (RF-27)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('muestra los viajes en curso en el mapa y distingue señal GPS activa', async () => {
    vi.spyOn(fleetService, 'obtenerFlotaEnVivo').mockResolvedValue(flotaDemo);

    render(<LiveFleetPage intervaloMs={60000} />);

    await waitFor(() => {
      expect(
        screen.getByText('2 viaje(s) en curso · 1 con señal GPS activa'),
      ).toBeTruthy();
    });

    expect(
      screen.getByRole('img', { name: 'Mapa de flota en vivo' }),
    ).toBeTruthy();
    expect(screen.getByText('En vivo')).toBeTruthy();
    expect(screen.getByText('Esperando GPS')).toBeTruthy();
    expect(screen.getByText(/Velocidad: 52 km\/h/)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Ver en OpenStreetMap' }),
    ).toBeTruthy();
  });

  it('muestra aviso de error cuando falla la consulta de flota', async () => {
    vi.spyOn(fleetService, 'obtenerFlotaEnVivo').mockRejectedValue(
      new Error('Error de red'),
    );

    render(<LiveFleetPage intervaloMs={60000} />);

    await waitFor(() => {
      expect(screen.getByText('Error de red')).toBeTruthy();
    });
  });

  it('permite actualizar manualmente la flota en vivo', async () => {
    const spy = vi
      .spyOn(fleetService, 'obtenerFlotaEnVivo')
      .mockResolvedValue([]);

    render(<LiveFleetPage intervaloMs={60000} />);

    await waitFor(() => {
      expect(
        screen.getByText('No hay buses en curso en este momento.'),
      ).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar ahora' }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(2);
    });
  });
});
