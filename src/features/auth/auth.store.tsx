/**
 * Estado de sesión del panel (T-08, RF-02 y RF-40).
 *
 * El token de acceso vive en memoria y, como respaldo ante recargas, en
 * `sessionStorage` (se borra al cerrar el navegador). Nunca se usa
 * `localStorage` persistente. El `companyId` se guarda solo para mostrarlo,
 * jamás se envía al servidor (RF-40).
 */

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { configurarProveedorToken } from '../../services/api';
import { ContextoSesion, type ContextoAuth } from './auth.context';
import { cerrarSesion, iniciarSesion } from './auth.service';
import type { Credenciales, Sesion } from './types';

const CLAVE_SESION = 'tosabus.sesion';

function leerSesion(): Sesion | null {
  try {
    const guardado = sessionStorage.getItem(CLAVE_SESION);
    return guardado ? (JSON.parse(guardado) as Sesion) : null;
  } catch {
    return null;
  }
}

export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leerSesion);

  const token = sesion?.accessToken ?? null;

  // Se configura durante el renderizado: los efectos de las páginas hijas se
  // ejecutan antes que los del proveedor, así que el token debe estar listo
  // antes de que ellas hagan su primera petición (RF-08).
  configurarProveedorToken(() => token);

  const iniciar = useCallback(async (credenciales: Credenciales) => {
    const nuevaSesion = await iniciarSesion(credenciales);
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(nuevaSesion));
    setSesion(nuevaSesion);
  }, []);

  const salir = useCallback(async () => {
    await cerrarSesion();
    sessionStorage.removeItem(CLAVE_SESION);
    setSesion(null);
  }, []);

  const valor = useMemo<ContextoAuth>(
    () => ({ sesion, iniciar, salir, token }),
    [sesion, iniciar, salir, token],
  );

  return (
    <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
  );
}
