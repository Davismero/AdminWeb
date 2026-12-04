import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  apiFetch,
  configurarProveedorToken,
  ErrorApi,
  queryString,
  urlApi,
} from './api';

function respuesta(datos: unknown, estado = 200): Response {
  return {
    ok: estado < 400,
    status: estado,
    statusText: estado === 401 ? 'Unauthorized' : 'OK',
    json: () => Promise.resolve(datos),
  } as Response;
}

describe('apiFetch — T-08', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    configurarProveedorToken(() => null);
  });

  it('compone la URL con el prefijo configurado', () => {
    expect(urlApi('/routes')).toContain('/routes');
  });

  it('añade el Bearer cuando hay sesión y nunca envía companyId', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta([]));
    vi.stubGlobal('fetch', fetchMock);
    configurarProveedorToken(() => 'token-de-prueba');

    await apiFetch<unknown[]>('/routes');

    const cabeceras = fetchMock.mock.calls[0][1].headers as Headers;
    expect(cabeceras.get('Authorization')).toBe('Bearer token-de-prueba');
    expect(cabeceras.get('companyId')).toBeNull();
  });

  it('no añade Authorization cuando no hay token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta([]));
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch<unknown[]>('/routes');

    const cabeceras = fetchMock.mock.calls[0][1].headers as Headers;
    expect(cabeceras.has('Authorization')).toBe(false);
  });

  it('traduce errores 401, 403 y 404 al español', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta({}, 401));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/routes')).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining('sesión'),
    });

    fetchMock.mockResolvedValue(respuesta({}, 403));
    await expect(apiFetch('/routes')).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining('permisos'),
    });

    fetchMock.mockResolvedValue(respuesta({}, 404));
    await expect(apiFetch('/routes')).rejects.toBeInstanceOf(ErrorApi);

    fetchMock.mockResolvedValue(respuesta({}, 404));
    await expect(apiFetch('/routes')).rejects.toMatchObject({
      message: expect.stringContaining('No se encontró'),
    });
  });

  it('codifica los parámetros de consulta', () => {
    expect(queryString({ rutaId: 'abc', fecha: '2026-12-01' })).toBe(
      '?rutaId=abc&fecha=2026-12-01',
    );
  });
});
