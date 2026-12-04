/** Composición raíz del panel de administración (T-08, RF-08 y RF-09). */

import { useState } from 'react';
import { LoginPage } from '../features/auth/LoginPage';
import { useAuth } from '../features/auth/auth.context';
import { ProveedorAuth } from '../features/auth/auth.store';
import type { Rol } from '../features/auth/types';
import { FaresPage } from '../features/fares/FaresPage';
import { LiveFleetPage } from '../features/fleet/LiveFleetPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { RoutesPage } from '../features/routes/RoutesPage';
import { SchedulesPage } from '../features/schedules/SchedulesPage';

/** RF-08/RF-09: solo el administrador puede gestionar tarifas. */
const PESTANAS = [
  { id: 'rutas', etiqueta: 'Rutas', componente: RoutesPage, roles: null },
  {
    id: 'horarios',
    etiqueta: 'Horarios',
    componente: SchedulesPage,
    roles: null,
  },
  {
    id: 'tarifas',
    etiqueta: 'Tarifas',
    componente: FaresPage,
    roles: ['administrador', 'superadministrador'] as Rol[],
  },
  {
    id: 'flota',
    etiqueta: 'Flota en vivo',
    componente: LiveFleetPage,
    roles: ['administrador', 'superadministrador'] as Rol[],
  },
  {
    id: 'reportes',
    etiqueta: 'Reportes',
    componente: ReportsPage,
    roles: ['administrador', 'superadministrador'] as Rol[],
  },
] as const;

type IdPestana = (typeof PESTANAS)[number]['id'];

function pestanasParaRol(rol: Rol | undefined) {
  return PESTANAS.filter(
    (pestana) =>
      pestana.roles === null ||
      (rol !== undefined && pestana.roles.includes(rol)),
  );
}

function Panel() {
  const { sesion, salir } = useAuth();
  const [pestana, setPestana] = useState<IdPestana>('rutas');
  const visibles = pestanasParaRol(sesion?.rol);
  const activa =
    visibles.find((candidata) => candidata.id === pestana) ?? visibles[0];
  const Contenido = activa.componente;

  return (
    <div className="tosabus-panel">
      <header className="tosabus-barra-superior">
        <div className="tosabus-barra-contenido">
          <div>
            <span className="tosabus-detalle-dorado" aria-hidden="true" />
            <h1 className="tosabus-titulo">
              Panel de administración de TosaBus
            </h1>
            <p className="tosabus-texto-secundario">
              Rol: {sesion?.rol ?? 'sin sesión'}
              {sesion?.companyId ? ` · Compañía: ${sesion.companyId}` : ''}
            </p>
          </div>
          <button
            className="tosabus-boton-secundario"
            type="button"
            onClick={() => void salir()}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <nav className="tosabus-pestanas" aria-label="Secciones del panel">
        {visibles.map((candidata) => (
          <button
            key={candidata.id}
            className={
              pestana === candidata.id
                ? 'tosabus-pestana tosabus-pestana--activa'
                : 'tosabus-pestana'
            }
            type="button"
            aria-current={pestana === candidata.id ? 'page' : undefined}
            onClick={() => setPestana(candidata.id)}
          >
            {candidata.etiqueta}
          </button>
        ))}
      </nav>

      <main className="tosabus-contenido">
        <Contenido />
      </main>
    </div>
  );
}

/** Si no hay sesión muestra el login; si la hay, muestra el panel con pestañas. */
export function App() {
  return (
    <ProveedorAuth>
      <SesionGateway />
    </ProveedorAuth>
  );
}

function SesionGateway() {
  const { sesion } = useAuth();
  return sesion ? <Panel /> : <LoginPage />;
}
