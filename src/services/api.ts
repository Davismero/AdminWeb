/**
 * Cliente base de la API del panel de administración (T-08, RF-08 y RF-09).
 *
 * La compañía se toma del token en el servidor (RF-40), por lo que este cliente
 * nunca envía `companyId`; tampoco maneja datos de tarjeta (RF-22).
 * El token de acceso se guarda solo en memoria/sessionStorage (nunca en
 * localStorage persistente) y se inyecta aquí como Bearer.
 */

const urlBase = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

/** Proveedor del token de acceso; lo inyecta la capa de autenticación. */
type ProveedorToken = () => string | null;

let proveedorToken: ProveedorToken = () => null;

export function configurarProveedorToken(proveedor: ProveedorToken): void {
  proveedorToken = proveedor;
}

export function urlApi(ruta: string): string {
  return `${urlBase}${ruta.startsWith('/') ? ruta : `/${ruta}`}`;
}

/** Datos extraídos del cuerpo de error de la API. */
interface CuerpoError {
  mensaje?: unknown;
  message?: unknown;
  error?: unknown;
  statusCode?: unknown;
}

/** Convierte un cuerpo de error de NestJS en un mensaje legible en español. */
function mensajeDelCuerpo(cuerpo: CuerpoError | null, status: number): string {
  const texto = [cuerpo?.mensaje, cuerpo?.message, cuerpo?.error].find(
    (valor): valor is string => typeof valor === 'string' && valor.length > 0,
  );

  if (texto && !texto.startsWith('La fecha debe')) {
    return texto;
  }

  const mensajes: Record<number, string> = {
    401: 'Tu sesión ha expirado o no es válida. Vuelve a iniciar sesión.',
    403: 'No tienes permisos para realizar esta acción.',
    404: 'No se encontró el recurso solicitado.',
  };

  return mensajes[status] ?? `Error de la API (${status}). Inténtalo de nuevo.`;
}

/** Lee el cuerpo de un error; si no es JSON válido, devuelve null. */
async function leerCuerpoError(
  respuesta: Response,
): Promise<CuerpoError | null> {
  try {
    return (await respuesta.json()) as CuerpoError;
  } catch {
    return null;
  }
}

/** Error de la API con código HTTP y mensaje ya traducido al español. */
export class ErrorApi extends Error {
  readonly status: number;

  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.status = status;
  }
}

export async function apiFetch<T>(
  ruta: string,
  opciones: RequestInit = {},
): Promise<T> {
  const cabeceras = new Headers(opciones.headers);

  if (opciones.body !== undefined && !cabeceras.has('Content-Type')) {
    cabeceras.set('Content-Type', 'application/json');
  }

  const token = proveedorToken();
  if (token) {
    cabeceras.set('Authorization', `Bearer ${token}`);
  }

  const respuesta = await fetch(urlApi(ruta), {
    ...opciones,
    headers: cabeceras,
  });

  if (!respuesta.ok) {
    const cuerpo = await leerCuerpoError(respuesta);
    throw new ErrorApi(
      respuesta.status,
      mensajeDelCuerpo(cuerpo, respuesta.status),
    );
  }

  if (respuesta.status === 204) {
    return undefined as T;
  }

  return respuesta.json() as Promise<T>;
}

/** Construye una query string a partir de parámetros simples. */
export function queryString(parametros: Record<string, string>): string {
  const partes = Object.entries(parametros)
    .filter(([, valor]) => valor.length > 0)
    .map(
      ([clave, valor]) =>
        `${encodeURIComponent(clave)}=${encodeURIComponent(valor)}`,
    );
  return partes.length > 0 ? `?${partes.join('&')}` : '';
}
