/** Listado y gestión de horarios (T-08, RF-08). */

import { useEffect, useState, type FormEvent } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import { listarRutas } from '../routes/routes.service';
import type { Ruta } from '../routes/types';
import {
  crearHorario,
  desactivarHorario,
  editarHorario,
  listarHorarios,
} from './schedules.service';
import type { DatosHorario, Horario } from './types';

const DIAS: Array<{ valor: number; etiqueta: string }> = [
  { valor: 1, etiqueta: 'Dom' },
  { valor: 2, etiqueta: 'Lun' },
  { valor: 3, etiqueta: 'Mar' },
  { valor: 4, etiqueta: 'Mié' },
  { valor: 5, etiqueta: 'Jue' },
  { valor: 6, etiqueta: 'Vie' },
  { valor: 7, etiqueta: 'Sáb' },
];

function fechaHoy(): string {
  return new Date().toISOString().slice(0, 10);
}

export function SchedulesPage() {
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [rutaId, setRutaId] = useState('');
  const [fecha, setFecha] = useState(fechaHoy);
  const [horarios, setHorarios] = useState<Horario[] | null>(null);
  const [error, setError] = useState('');
  const [editando, setEditando] = useState<string | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [datos, setDatos] = useState<Omit<DatosHorario, 'rutaId'>>({
    horaSalida: '06:00',
    diasSemana: [1, 2, 3, 4, 5, 6, 7],
    vigenteDesde: '',
    vigenteHasta: '',
  });

  useEffect(() => {
    listarRutas()
      .then((respuesta) => {
        setRutas(respuesta);
        setRutaId(respuesta[0]?.id ?? '');
      })
      .catch((fallo: unknown) =>
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No se pudieron cargar las rutas.',
        ),
      );
  }, []);

  useEffect(() => {
    if (!rutaId || !fecha) {
      void Promise.resolve([] as Horario[]).then(setHorarios);
      return;
    }
    let activo = true;
    void listarHorarios(rutaId, fecha)
      .then((respuesta) => {
        if (activo) {
          setHorarios(respuesta);
          setError('');
        }
      })
      .catch((fallo: unknown) => {
        if (activo) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudieron cargar los horarios.',
          );
        }
      });
    return () => {
      activo = false;
    };
  }, [rutaId, fecha]);

  /** Recarga los horarios después de crear, editar o desactivar. */
  function refrescar() {
    if (!rutaId || !fecha) {
      return;
    }
    void listarHorarios(rutaId, fecha)
      .then(setHorarios)
      .catch((fallo: unknown) =>
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No se pudieron cargar los horarios.',
        ),
      );
  }

  function alternarDia(valor: number) {
    setDatos((anteriores) => ({
      ...anteriores,
      diasSemana: anteriores.diasSemana.includes(valor)
        ? anteriores.diasSemana.filter((dia) => dia !== valor)
        : [...anteriores.diasSemana, valor].sort((a, b) => a - b),
    }));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    try {
      const cuerpo = {
        ...datos,
        vigenteDesde: datos.vigenteDesde || null,
        vigenteHasta: datos.vigenteHasta || null,
      };
      if (editando) {
        await editarHorario(editando, cuerpo);
      } else {
        await crearHorario({ ...cuerpo, rutaId });
      }
      setMostrarFormulario(false);
      setEditando(null);
      refrescar();
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo guardar el horario.',
      );
    }
  }

  function iniciarEdicion(horario: Horario) {
    setEditando(horario.id);
    setMostrarFormulario(true);
    setDatos({
      horaSalida: horario.horaSalida,
      diasSemana: horario.diasSemana,
      vigenteDesde: horario.vigenteDesde ?? '',
      vigenteHasta: horario.vigenteHasta ?? '',
    });
  }

  async function desactivar(horario: Horario) {
    setError('');
    try {
      await desactivarHorario(horario.id);
      refrescar();
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo desactivar el horario.',
      );
    }
  }

  const nombreRuta = rutas.find((ruta) => ruta.id === rutaId)?.nombre ?? '';

  return (
    <section aria-labelledby="titulo-horarios">
      <div className="tosabus-cabecera-seccion">
        <h2 id="titulo-horarios">Horarios</h2>
        <button
          className="tosabus-boton-principal"
          type="button"
          disabled={!rutaId}
          onClick={() => {
            setEditando(null);
            setDatos({
              horaSalida: '06:00',
              diasSemana: [1, 2, 3, 4, 5, 6, 7],
              vigenteDesde: '',
              vigenteHasta: '',
            });
            setMostrarFormulario(true);
          }}
        >
          Nuevo horario
        </button>
      </div>

      <div className="tosabus-fila">
        <Campo etiqueta="Ruta" htmlFor="ruta-horario">
          <select
            id="ruta-horario"
            value={rutaId}
            onChange={(evento) => setRutaId(evento.target.value)}
          >
            <option value="">Selecciona una ruta</option>
            {rutas.map((ruta) => (
              <option key={ruta.id} value={ruta.id}>
                {ruta.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fecha de consulta" htmlFor="fecha-horario">
          <input
            id="fecha-horario"
            type="date"
            value={fecha}
            onChange={(evento) => setFecha(evento.target.value)}
          />
        </Campo>
      </div>

      {mostrarFormulario ? (
        <form className="tosabus-formulario" onSubmit={guardar}>
          <h3>
            {editando ? 'Editar horario' : `Nuevo horario — ${nombreRuta}`}
          </h3>
          <Campo etiqueta="Hora de salida" htmlFor="hora-salida">
            <input
              id="hora-salida"
              type="time"
              required
              value={datos.horaSalida}
              onChange={(evento) =>
                setDatos({ ...datos, horaSalida: evento.target.value })
              }
            />
          </Campo>
          <fieldset className="tosabus-campo">
            <legend>Días de la semana</legend>
            <div className="tosabus-dias">
              {DIAS.map((dia) => (
                <label key={dia.valor}>
                  <input
                    type="checkbox"
                    checked={datos.diasSemana.includes(dia.valor)}
                    onChange={() => alternarDia(dia.valor)}
                  />
                  {dia.etiqueta}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="tosabus-fila">
            <Campo etiqueta="Vigente desde" htmlFor="vigente-desde-horario">
              <input
                id="vigente-desde-horario"
                type="date"
                value={datos.vigenteDesde ?? ''}
                onChange={(evento) =>
                  setDatos({ ...datos, vigenteDesde: evento.target.value })
                }
              />
            </Campo>
            <Campo etiqueta="Vigente hasta" htmlFor="vigente-hasta-horario">
              <input
                id="vigente-hasta-horario"
                type="date"
                value={datos.vigenteHasta ?? ''}
                onChange={(evento) =>
                  setDatos({ ...datos, vigenteHasta: evento.target.value })
                }
              />
            </Campo>
          </div>
          <div className="tosabus-acciones">
            <button className="tosabus-boton-principal" type="submit">
              {editando ? 'Guardar cambios' : 'Crear horario'}
            </button>
            <button
              className="tosabus-boton-secundario"
              type="button"
              onClick={() => {
                setMostrarFormulario(false);
                setEditando(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}

      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {horarios === null ? (
        <p className="tosabus-texto-secundario" role="status">
          Cargando horarios…
        </p>
      ) : null}
      {horarios?.length === 0 ? (
        <p className="tosabus-texto-secundario">
          No hay horarios activos para esta ruta en la fecha seleccionada.
        </p>
      ) : null}

      {horarios && horarios.length > 0 ? (
        <ul className="tosabus-lista-tarjetas">
          {horarios.map((horario) => (
            <li key={horario.id} className="tosabus-tarjeta">
              <div className="tosabus-tarjeta-contenido">
                <h3>{horario.horaSalida}</h3>
                <p className="tosabus-texto-secundario">
                  Días:{' '}
                  {horario.diasSemana
                    .map(
                      (valor) =>
                        DIAS.find((dia) => dia.valor === valor)?.etiqueta ?? '',
                    )
                    .join(', ')}
                </p>
                <p className="tosabus-texto-secundario">
                  Vigencia: {horario.vigenteDesde ?? 'sin inicio'} —{' '}
                  {horario.vigenteHasta ?? 'sin fin'}
                </p>
                <div className="tosabus-acciones">
                  <button
                    className="tosabus-boton-secundario"
                    type="button"
                    onClick={() => iniciarEdicion(horario)}
                  >
                    Editar
                  </button>
                  <button
                    className="tosabus-boton-peligro"
                    type="button"
                    onClick={() => void desactivar(horario)}
                  >
                    Desactivar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
