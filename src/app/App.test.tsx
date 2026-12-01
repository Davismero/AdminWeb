import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

interface RespuestaFalsa {
  ok: boolean;
  status?: number;
  json: () => Promise<unknown>;
}

function respuesta(datos: unknown, estado = 200): RespuestaFalsa {
  return {
    ok: estado < 400,
    status: estado,
    json: () => Promise.resolve(datos),
  };
}

function sesionAdmin() {
  return {
    accessToken: 'token-de-prueba',
    refreshToken: 'refresh-de-prueba',
    rol: 'administrador',
    companyId: 'compania-de-prueba',
    expiraEn: '2030-01-01T00:00:00.000Z',
  };
}

describe('App — T-08 (RF-08 y RF-09)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('muestra el formulario de inicio de sesión cuando no hay sesión', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión', level: 1 }),
    ).toBeTruthy();
    expect(screen.getByLabelText('Correo electrónico')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).toBeNull();
  });

  it('inicia sesión, guarda el token en sessionStorage y muestra el panel con el rol', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta(sesionAdmin()));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'admin@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'ClaveSegura123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Cerrar sesión' }),
      ).toBeTruthy();
    });
    expect(screen.getByText(/Rol: administrador/)).toBeTruthy();
    expect(sessionStorage.getItem('tosabus.sesion')).toContain(
      'token-de-prueba',
    );

    const cuerpo = JSON.parse(
      fetchMock.mock.calls[0][1].body as string,
    ) as Record<string, unknown>;
    expect(cuerpo).toEqual({
      correo: 'admin@ejemplo.com',
      contrasena: 'ClaveSegura123',
    });
    expect(cuerpo.companyId).toBeUndefined();
  });

  it('muestra las tres secciones y lista rutas tras iniciar sesión', async () => {
    const rutas = [
      {
        id: 'ruta-1',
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
        ],
      },
    ];
    const fetchMock = vi.fn<
      (url: string, opciones?: RequestInit) => Promise<RespuestaFalsa>
    >(async (url) => {
      const ruta = String(url);
      if (ruta.includes('/auth/login')) {
        return respuesta(sesionAdmin());
      }
      if (ruta.includes('/routes')) {
        return respuesta(rutas);
      }
      return respuesta([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    sessionStorage.setItem('tosabus.sesion', JSON.stringify(sesionAdmin()));
    render(<App />);

    expect(screen.getByRole('button', { name: 'Rutas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Horarios' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tarifas' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('Tosagua–Chone')).toBeTruthy();
    });
    expect(screen.getByText('1 parada')).toBeTruthy();

    const lladaRutas = fetchMock.mock.calls.find((llamada) =>
      String(llamada[0]).includes('/routes'),
    );
    const cabeceras = lladaRutas?.[1]?.headers as Headers | undefined;
    expect(cabeceras?.get('Authorization')).toBe('Bearer token-de-prueba');
  });

  it('sin token no muestra datos protegidos ni llama a endpoints protegidos', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuesta([], 401));
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeTruthy();
    expect(screen.queryByText('Tosagua–Chone')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('si el token expira (401) muestra el error y no muestra los datos', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('/routes')) {
        return respuesta({ mensaje: 'Tu sesión ha expirado' }, 401);
      }
      return respuesta([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    sessionStorage.setItem('tosabus.sesion', JSON.stringify(sesionAdmin()));
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });
    expect(screen.queryByText('Tosagua–Chone')).toBeNull();
  });
});
