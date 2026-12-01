/** Listado y gestión de tarifas (T-08, RF-09). */

import { useEffect, useState, type FormEvent } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import { listarRutas } from '../routes/routes.service';
import type { Ruta } from '../routes/types';
import {
  consultarTramo,
  crearTarifa,
  desactivarTarifa,
  listarTarifas,
} from './fares.service';
import { fechaFutura, fechaHoy } from './fechas';
import type { DatosTarifa, PrecioTramo, Tarifa } from './types';

export function FaresPage() {
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [rutaId, setRutaId] = useState('');
  const [tarifas, setTarifas] = useState<Tarifa[] | null>(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [precio, setPrecio] = useState('');
  const [moneda, setMoneda] = useState('USD');
  const [vigenteDesde, setVigenteDesde] = useState(fechaFutura);
  const [vigenteHasta, setVigenteHasta] = useState('');
  const [origenId, setOrigenId] = useState('');
  const [destinoId, setDestinoId] = useState('');
  const [desactivarAnterior, setDesactivarAnterior] = useState(true);
  const [consulta, setConsulta] = useState({
    origenId: '',
    destinoId: '',
    fecha: fechaHoy(),
  });
  const [resultadoTramo, setResultadoTramo] = useState<PrecioTramo | null>(
    null,
  );

  const ruta = rutas.find((candidata) => candidata.id === rutaId) ?? null;
  const origenEfectivo = origenId || ruta?.paradas[0]?.id || '';
  const destinoEfectivo =
    destinoId || ruta?.paradas[ruta.paradas.length - 1]?.id || '';
  const consultaOrigen = consulta.origenId || origenEfectivo;
  const consultaDestino = consulta.destinoId || destinoEfectivo;

  useEffect(() => {
    let activo = true;
    void listarRutas()
      .then((respuesta) => {
        if (activo) {
          setRutas(respuesta);
          setRutaId(respuesta[0]?.id ?? '');
        }
      })
      .catch((fallo: unknown) =>
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No se pudieron cargar las rutas.',
        ),
      );
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!rutaId) {
      void Promise.resolve([] as Tarifa[]).then(setTarifas);
      return;
    }
    let activo = true;
    void listarTarifas(rutaId)
      .then((respuesta) => {
        if (activo) {
          setTarifas(respuesta);
          setError('');
        }
      })
      .catch((fallo: unknown) => {
        if (activo) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudieron cargar las tarifas.',
          );
        }
      });
    return () => {
      activo = false;
    };
  }, [rutaId]);

  function refrescar() {
    if (!rutaId) {
      return;
    }
    void listarTarifas(rutaId)
      .then(setTarifas)
      .catch((fallo: unknown) =>
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No se pudieron cargar las tarifas.',
        ),
      );
  }

  function cambiarRuta(id: string) {
    setRutaId(id);
    setOrigenId('');
    setDestinoId('');
    setConsulta({ origenId: '', destinoId: '', fecha: fechaHoy() });
    setResultadoTramo(null);
  }

  /** RF-09: crea una NUEVA tarifa con vigencia futura; nunca edita el precio de una vigente. */
  async function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setExito('');
    if (!rutaId || !origenEfectivo || !destinoEfectivo) {
      setError('Selecciona una ruta y las paradas de origen y destino.');
      return;
    }
    if (vigenteDesde <= fechaHoy()) {
      setError(
        'La vigencia debe empezar en una fecha futura para no afectar a reservas existentes (RF-09).',
      );
      return;
    }
    const datos: DatosTarifa = {
      rutaId,
      paradaOrigenId: origenEfectivo,
      paradaDestinoId: destinoEfectivo,
      precio: Number(precio),
      moneda,
      vigenteDesde,
      vigenteHasta: vigenteHasta || null,
    };
    try {
      await crearTarifa(datos);
      if (desactivarAnterior) {
        const anteriores = (tarifas ?? []).filter(
          (tarifa) =>
            tarifa.activa &&
            tarifa.paradaOrigenId === origenEfectivo &&
            tarifa.paradaDestinoId === destinoEfectivo,
        );
        for (const anterior of anteriores) {
          await desactivarTarifa(anterior.id);
        }
      }
      setExito(
        desactivarAnterior
          ? 'Tarifa nueva creada con vigencia futura; la tarifa anterior se desactivó. Las reservas nuevas usarán el nuevo precio (RF-09).'
          : 'Tarifa nueva creada con vigencia futura. Las reservas nuevas usarán el nuevo precio (RF-09).',
      );
      setPrecio('');
      refrescar();
    } catch (fallo) {
      setError(
        fallo instanceof Error ? fallo.message : 'No se pudo crear la tarifa.',
      );
    }
  }

  async function desactivar(tarifa: Tarifa) {
    setError('');
    try {
      await desactivarTarifa(tarifa.id);
      refrescar();
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo desactivar la tarifa.',
      );
    }
  }

  async function consultar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    if (!rutaId || !consultaOrigen || !consultaDestino || !consulta.fecha) {
      setError(
        'Completa la ruta, las paradas y la fecha para consultar el tramo.',
      );
      return;
    }
    try {
      setResultadoTramo(
        await consultarTramo({
          rutaId,
          origenId: consultaOrigen,
          destinoId: consultaDestino,
          fecha: consulta.fecha,
        }),
      );
    } catch (fallo) {
      setResultadoTramo(null);
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo consultar el tramo.',
      );
    }
  }

  const nombreParada = (id: string): string =>
    ruta?.paradas.find((parada) => parada.id === id)?.nombre ?? id;

  return (
    <section aria-labelledby="titulo-tarifas">
      <div className="tosabus-cabecera-seccion">
        <h2 id="titulo-tarifas">Tarifas</h2>
      </div>

      <Campo etiqueta="Ruta" htmlFor="ruta-tarifa">
        <select
          id="ruta-tarifa"
          value={rutaId}
          onChange={(evento) => cambiarRuta(evento.target.value)}
        >
          <option value="">Selecciona una ruta</option>
          {rutas.map((candidata) => (
            <option key={candidata.id} value={candidata.id}>
              {candidata.nombre}
            </option>
          ))}
        </select>
      </Campo>

      <form className="tosabus-formulario" onSubmit={crear}>
        <h3>Nueva tarifa (RF-09)</h3>
        <p className="tosabus-texto-secundario">
          Un cambio de tarifa solo afecta a las reservas nuevas: se crea una
          tarifa con vigencia futura, sin modificar el precio de la tarifa
          vigente.
        </p>
        <div className="tosabus-fila">
          <Campo etiqueta="Parada de origen" htmlFor="origen-tarifa">
            <select
              id="origen-tarifa"
              required
              value={origenEfectivo}
              onChange={(evento) => setOrigenId(evento.target.value)}
            >
              <option value="">Selecciona origen</option>
              {ruta?.paradas.map((parada) => (
                <option key={parada.id} value={parada.id}>
                  {parada.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Parada de destino" htmlFor="destino-tarifa">
            <select
              id="destino-tarifa"
              required
              value={destinoEfectivo}
              onChange={(evento) => setDestinoId(evento.target.value)}
            >
              <option value="">Selecciona destino</option>
              {ruta?.paradas.map((parada) => (
                <option key={parada.id} value={parada.id}>
                  {parada.nombre}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <div className="tosabus-fila">
          <Campo etiqueta="Precio" htmlFor="precio-tarifa">
            <input
              id="precio-tarifa"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={precio}
              onChange={(evento) => setPrecio(evento.target.value)}
            />
          </Campo>
          <Campo etiqueta="Moneda" htmlFor="moneda-tarifa">
            <input
              id="moneda-tarifa"
              maxLength={3}
              required
              value={moneda}
              onChange={(evento) =>
                setMoneda(evento.target.value.toUpperCase())
              }
            />
          </Campo>
        </div>
        <div className="tosabus-fila">
          <Campo
            etiqueta="Vigente desde (fecha futura)"
            htmlFor="vigente-desde-tarifa"
            pista="El nuevo precio solo aplica desde esta fecha; las reservas anteriores conservan el suyo."
          >
            <input
              id="vigente-desde-tarifa"
              type="date"
              required
              min={fechaFutura()}
              value={vigenteDesde}
              onChange={(evento) => setVigenteDesde(evento.target.value)}
            />
          </Campo>
          <Campo etiqueta="Vigente hasta" htmlFor="vigente-hasta-tarifa">
            <input
              id="vigente-hasta-tarifa"
              type="date"
              value={vigenteHasta}
              onChange={(evento) => setVigenteHasta(evento.target.value)}
            />
          </Campo>
        </div>
        <label className="tosabus-check">
          <input
            type="checkbox"
            checked={desactivarAnterior}
            onChange={(evento) => setDesactivarAnterior(evento.target.checked)}
          />
          Desactivar la tarifa anterior del mismo tramo
        </label>
        <button className="tosabus-boton-principal" type="submit">
          Crear tarifa
        </button>
      </form>

      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {exito ? <Aviso tipo="exito" mensaje={exito} /> : null}

      <form className="tosabus-formulario" onSubmit={consultar}>
        <h3>Consultar precio por tramo (RF-07)</h3>
        <div className="tosabus-fila">
          <Campo etiqueta="Origen" htmlFor="consulta-origen">
            <select
              id="consulta-origen"
              required
              value={consultaOrigen}
              onChange={(evento) =>
                setConsulta({ ...consulta, origenId: evento.target.value })
              }
            >
              <option value="">Selecciona origen</option>
              {ruta?.paradas.map((parada) => (
                <option key={parada.id} value={parada.id}>
                  {parada.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Destino" htmlFor="consulta-destino">
            <select
              id="consulta-destino"
              required
              value={consultaDestino}
              onChange={(evento) =>
                setConsulta({ ...consulta, destinoId: evento.target.value })
              }
            >
              <option value="">Selecciona destino</option>
              {ruta?.paradas.map((parada) => (
                <option key={parada.id} value={parada.id}>
                  {parada.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Fecha" htmlFor="consulta-fecha">
            <input
              id="consulta-fecha"
              type="date"
              required
              value={consulta.fecha}
              onChange={(evento) =>
                setConsulta({ ...consulta, fecha: evento.target.value })
              }
            />
          </Campo>
        </div>
        <button className="tosabus-boton-secundario" type="submit">
          Consultar precio
        </button>
        {resultadoTramo ? (
          <p className="tosabus-insignia-exito" role="status">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 8.5 6.5 12 13 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Precio vigente: {resultadoTramo.precio} {resultadoTramo.moneda}
          </p>
        ) : null}
      </form>

      {tarifas === null ? (
        <p className="tosabus-texto-secundario" role="status">
          Cargando tarifas…
        </p>
      ) : null}
      {tarifas?.length === 0 ? (
        <p className="tosabus-texto-secundario">Esta ruta no tiene tarifas.</p>
      ) : null}

      {tarifas && tarifas.length > 0 ? (
        <ul className="tosabus-lista-tarjetas">
          {tarifas.map((tarifa) => (
            <li key={tarifa.id} className="tosabus-tarjeta">
              <div className="tosabus-tarjeta-contenido">
                <h3>
                  {nombreParada(tarifa.paradaOrigenId)} →{' '}
                  {nombreParada(tarifa.paradaDestinoId)}
                </h3>
                <p>
                  {tarifa.precio} {tarifa.moneda}
                </p>
                <p className="tosabus-texto-secundario">
                  Vigencia: {tarifa.vigenteDesde ?? 'sin inicio'} —{' '}
                  {tarifa.vigenteHasta ?? 'sin fin'}
                </p>
                <span
                  className={
                    tarifa.activa
                      ? 'tosabus-insignia-exito'
                      : 'tosabus-insignia-inactiva'
                  }
                  role="status"
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3 8.5 6.5 12 13 4.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {tarifa.activa ? 'Activa' : 'Inactiva'}
                </span>
                {tarifa.activa ? (
                  <div className="tosabus-acciones">
                    <button
                      className="tosabus-boton-peligro"
                      type="button"
                      onClick={() => void desactivar(tarifa)}
                    >
                      Desactivar
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
