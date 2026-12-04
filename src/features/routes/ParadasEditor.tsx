/** Editor de paradas de una ruta: alta, edición, baja y reorden (T-08, RF-08). */

import { useState, type FormEvent } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import {
  anadirParada,
  editarParada,
  eliminarParada,
  obtenerRuta,
  reordenarParadas,
} from './routes.service';
import type { DatosParada, Parada, Ruta } from './types';

interface ParadasEditorProps {
  ruta: Ruta;
  onRutaActualizada: (ruta: Ruta) => void;
}

const PARADA_VACIA: DatosParada = {
  nombre: '',
  direccion: '',
  latitud: 0,
  longitud: 0,
};

export function ParadasEditor({ ruta, onRutaActualizada }: ParadasEditorProps) {
  const [datos, setDatos] = useState<DatosParada>(PARADA_VACIA);
  const [editando, setEditando] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  function valorNumerico(valor: string): number {
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : 0;
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      if (editando) {
        await editarParada(ruta.id, editando, datos);
      } else {
        await anadirParada(ruta.id, datos);
      }
      setDatos(PARADA_VACIA);
      setEditando(null);
      onRutaActualizada(await obtenerRuta(ruta.id));
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo guardar la parada.',
      );
    } finally {
      setCargando(false);
    }
  }

  function iniciarEdicion(parada: Parada) {
    setEditando(parada.id);
    setDatos({
      nombre: parada.nombre,
      direccion: parada.direccion,
      latitud: parada.latitud,
      longitud: parada.longitud,
    });
  }

  async function borrar(parada: Parada) {
    setError('');
    try {
      await eliminarParada(ruta.id, parada.id);
      onRutaActualizada(await obtenerRuta(ruta.id));
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo eliminar la parada.',
      );
    }
  }

  async function mover(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion;
    if (destino < 0 || destino >= ruta.paradas.length) {
      return;
    }
    const ordenadas = [...ruta.paradas];
    [ordenadas[indice], ordenadas[destino]] = [
      ordenadas[destino],
      ordenadas[indice],
    ];
    const idsEnOrden = ordenadas.map((parada) => parada.id);
    setError('');
    try {
      const actualizada = await reordenarParadas(ruta.id, idsEnOrden);
      onRutaActualizada(actualizada);
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo reordenar las paradas.',
      );
    }
  }

  return (
    <section className="tosabus-seccion" aria-labelledby={`paradas-${ruta.id}`}>
      <h3 id={`paradas-${ruta.id}`}>Paradas de {ruta.nombre}</h3>

      {ruta.paradas.length === 0 ? (
        <p className="tosabus-texto-secundario">
          Esta ruta todavía no tiene paradas.
        </p>
      ) : (
        <ol className="tosabus-lista-paradas">
          {ruta.paradas.map((parada, indice) => (
            <li key={parada.id}>
              <span className="tosabus-orden">{parada.orden}</span>
              <span>
                <strong>{parada.nombre}</strong>
                <small className="tosabus-texto-secundario">
                  {parada.direccion} · {parada.latitud}, {parada.longitud}
                </small>
              </span>
              <span className="tosabus-acciones">
                <button
                  className="tosabus-boton-secundario"
                  type="button"
                  onClick={() => mover(indice, -1)}
                  aria-label={`Subir ${parada.nombre}`}
                >
                  ↑
                </button>
                <button
                  className="tosabus-boton-secundario"
                  type="button"
                  onClick={() => mover(indice, 1)}
                  aria-label={`Bajar ${parada.nombre}`}
                >
                  ↓
                </button>
                <button
                  className="tosabus-boton-secundario"
                  type="button"
                  onClick={() => iniciarEdicion(parada)}
                >
                  Editar
                </button>
                <button
                  className="tosabus-boton-peligro"
                  type="button"
                  onClick={() => void borrar(parada)}
                >
                  Eliminar
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}

      <form className="tosabus-formulario" onSubmit={guardar}>
        <h4>{editando ? 'Editar parada' : 'Nueva parada'}</h4>
        <Campo etiqueta="Nombre" htmlFor={`nombre-parada-${ruta.id}`}>
          <input
            id={`nombre-parada-${ruta.id}`}
            required
            value={datos.nombre}
            onChange={(evento) =>
              setDatos({ ...datos, nombre: evento.target.value })
            }
          />
        </Campo>
        <Campo etiqueta="Dirección" htmlFor={`direccion-parada-${ruta.id}`}>
          <input
            id={`direccion-parada-${ruta.id}`}
            required
            value={datos.direccion}
            onChange={(evento) =>
              setDatos({ ...datos, direccion: evento.target.value })
            }
          />
        </Campo>
        <div className="tosabus-fila">
          <Campo etiqueta="Latitud" htmlFor={`latitud-parada-${ruta.id}`}>
            <input
              id={`latitud-parada-${ruta.id}`}
              type="number"
              step="any"
              required
              value={datos.latitud}
              onChange={(evento) =>
                setDatos({
                  ...datos,
                  latitud: valorNumerico(evento.target.value),
                })
              }
            />
          </Campo>
          <Campo etiqueta="Longitud" htmlFor={`longitud-parada-${ruta.id}`}>
            <input
              id={`longitud-parada-${ruta.id}`}
              type="number"
              step="any"
              required
              value={datos.longitud}
              onChange={(evento) =>
                setDatos({
                  ...datos,
                  longitud: valorNumerico(evento.target.value),
                })
              }
            />
          </Campo>
        </div>
        {error ? <Aviso tipo="error" mensaje={error} /> : null}
        <div className="tosabus-acciones">
          <button
            className="tosabus-boton-principal"
            type="submit"
            disabled={cargando}
          >
            {editando ? 'Guardar parada' : 'Agregar parada'}
          </button>
          {editando ? (
            <button
              className="tosabus-boton-secundario"
              type="button"
              onClick={() => {
                setEditando(null);
                setDatos(PARADA_VACIA);
              }}
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
