import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configurarProveedorToken } from '../../services/api';
import { fechaFutura } from './fechas';
import { FaresPage } from './FaresPage';

function respuesta(datos: unknown, estado = 200): Response {
  return {
    ok: estado < 400,
    status: estado,
    json: () => Promise.resolve(datos),
  } as Response;
}

const rutaConDosParadas = [
  {
    id: 'ruta-1',
    nombre: 'Tosagua–Chone',
    origen: 'Tosagua',
    destino: 'Chone',
    activa: true,
    paradas: [
      {
        id: 'p1',
        nombre: 'Terminal de Tosagua',
        direccion: 'Av. 24 de Mayo',
        latitud: -1.0436,
        longitud: -80.1581,
        orden: 1,
      },
      {
        id: 'p2',
        nombre: 'Parada de Chone',
        direccion: 'Av. Amazonas',
        latitud: -0.6917,
        longitud: -80.3553,
        orden: 2,
      },
    ],
  },
];

describe('FaresPage — RF-09', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    configurarProveedorToken(() => 'token-de-prueba');
  });

  it('crea una NUEVA tarifa con vigencia futura y desactiva la anterior', async () => {
    const tarifaVigente = {
      id: 'tarifa-vieja',
      rutaId: 'ruta-1',
      paradaOrigenId: 'p1',
      paradaDestinoId: 'p2',
      precio: 3.5,
      moneda: 'USD',
      activa: true,
      vigenteDesde: '2026-01-01',
      vigenteHasta: null,
    };
    const fetchMock = vi.fn(async (url: string, opciones?: RequestInit) => {
      const destino = String(url);
      const metodo = opciones?.method ?? 'GET';
      if (destino.endsWith('/routes')) {
        return respuesta(rutaConDosParadas);
      }
      if (destino.includes('/fares/tramo')) {
        return respuesta({ precio: 3.5, moneda: 'USD' });
      }
      if (destino.includes('/fares') && metodo === 'GET') {
        return respuesta([tarifaVigente]);
      }
      if (destino.includes('/fares') && metodo === 'POST') {
        return respuesta({ ...tarifaVigente, id: 'tarifa-nueva', precio: 4 });
      }
      if (destino.includes('/fares/tarifa-vieja/desactivar')) {
        return respuesta({ ...tarifaVigente, activa: false });
      }
      return respuesta([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<FaresPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Parada de Chone/).length).toBeGreaterThan(0);
    });

    fireEvent.change(screen.getByLabelText('Precio'), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear tarifa' }));

    await waitFor(() => {
      const POST = fetchMock.mock.calls.find(
        (llamada) =>
          llamada[1]?.method === 'POST' &&
          String(llamada[0]).includes('/fares'),
      );
      expect(POST).toBeDefined();
      const cuerpo = JSON.parse(POST![1]!.body as string) as Record<
        string,
        unknown
      >;
      expect(cuerpo.precio).toBe(4);
      expect(cuerpo.companyId).toBeUndefined();
      expect(typeof cuerpo.vigenteDesde).toBe('string');
      expect(
        String(cuerpo.vigenteDesde) > new Date().toISOString().slice(0, 10),
      ).toBe(true);
      expect(fechaFutura() > new Date().toISOString().slice(0, 10)).toBe(true);
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Tarifa nueva creada con vigencia futura/),
      ).toBeTruthy();
    });

    // RF-09: se desactiva la tarifa anterior, nunca se muta su precio.
    const desactivar = fetchMock.mock.calls.find((llamada) =>
      String(llamada[0]).includes('/fares/tarifa-vieja/desactivar'),
    );
    expect(desactivar).toBeDefined();
    const editarPrecio = fetchMock.mock.calls.find(
      (llamada) =>
        llamada[1]?.method === 'PATCH' &&
        String(llamada[0]) ===
          String(desactivar?.[0]).replace('/desactivar', ''),
    );
    expect(editarPrecio).toBeUndefined();
  });
});
