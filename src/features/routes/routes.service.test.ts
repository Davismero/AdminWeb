import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configurarProveedorToken } from '../../services/api';
import { crearRuta, listarRutas } from './routes.service';

function respuesta(datos: unknown, estado = 200): Response {
  return {
    ok: estado < 400,
    status: estado,
    json: () => Promise.resolve(datos),
  } as Response;
}

describe('routes.service — T-08 (RF-08)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    configurarProveedorToken(() => 'token-de-prueba');
  });

  it('lista rutas con sus paradas ordenadas', async () => {
    const rutas = [
      {
        id: 'r1',
        nombre: 'Tosagua–Chone',
        origen: 'Tosagua',
        destino: 'Chone',
        activa: true,
        paradas: [
          {
            id: 'p1',
            nombre: 'Terminal',
            direccion: 'Av. 24 de Mayo',
            latitud: -1.04,
            longitud: -80.15,
            orden: 1,
          },
          {
            id: 'p2',
            nombre: 'Chone',
            direccion: 'Av. Amazonas',
            latitud: -0.69,
            longitud: -80.35,
            orden: 2,
          },
        ],
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue(respuesta(rutas));
    vi.stubGlobal('fetch', fetchMock);

    const resultado = await listarRutas();

    expect(resultado).toEqual(rutas);
    expect(resultado[0].paradas.map((p) => p.orden)).toEqual([1, 2]);
  });

  it('crea una ruta sin incluir companyId en el cuerpo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta({ id: 'r2' }));
    vi.stubGlobal('fetch', fetchMock);

    await crearRuta({
      nombre: 'Tosagua–Junín',
      origen: 'Tosagua',
      destino: 'Junín',
    });

    const cuerpo = JSON.parse(
      fetchMock.mock.calls[0][1].body as string,
    ) as Record<string, unknown>;
    expect(Object.keys(cuerpo).sort()).toEqual(['destino', 'nombre', 'origen']);
    expect(cuerpo.companyId).toBeUndefined();
  });
});
