/** Gestión de buses (incluyendo cupo de pie) y programación de viajes (T-13, RF-32, RF-34). */

import { useEffect, useState } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import { listarRutas } from '../routes/routes.service';
import type { Ruta } from '../routes/types';
import {
  actualizarBus,
  crearBus,
  crearViaje,
  desactivarBus,
  desactivarViaje,
  listarBuses,
  listarConductores,
  listarViajes,
} from './fleet.service';
import type { Bus, Conductor, Viaje } from './types';

function fechaLocalPorDefecto(horasExtra: number): string {
  const fecha = new Date(Date.now() + horasExtra * 3_600_000);
  const offset = fecha.getTimezoneOffset() * 60_000;
  return new Date(fecha.getTime() - offset).toISOString().slice(0, 16);
}

export function BusesTripsPage() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [rutas, setRutas] = useState<Ruta[]>([]);
  const [conductores, setConductores] = useState<Conductor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  const [editandoBusId, setEditandoBusId] = useState<string | null>(null);
  const [placa, setPlaca] = useState('');
  const [modelo, setModelo] = useState('');
  const [capacidad, setCapacidad] = useState('40');
  const [capacidadDePie, setCapacidadDePie] = useState('10');

  const [rutaId, setRutaId] = useState('');
  const [busId, setBusId] = useState('');
  const [conductorId, setConductorId] = useState('');
  const [salida, setSalida] = useState(() => fechaLocalPorDefecto(1));
  const [llegada, setLlegada] = useState(() => fechaLocalPorDefecto(2));
  const [precio, setPrecio] = useState('1.25');

  async function recargar() {
    setError(null);
    try {
      const [listaBuses, listaViajes, listaRutas, listaConductores] =
        await Promise.all([
          listarBuses(),
          listarViajes(),
          listarRutas(),
          listarConductores(),
        ]);
      setBuses(listaBuses);
      setViajes(listaViajes);
      setRutas(listaRutas);
      setConductores(listaConductores);
      setRutaId((actual) => actual || listaRutas[0]?.id || '');
      const busActivo = listaBuses.find((b) => b.estado === 'activo');
      setBusId((actual) => actual || busActivo?.id || '');
      const conductorActivo = listaConductores.find((c) => c.activo);
      setConductorId((actual) => actual || conductorActivo?.id || '');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'No se pudo cargar flota y viajes.',
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    let activo = true;
    async function inicializar() {
      try {
        const [listaBuses, listaViajes, listaRutas, listaConductores] =
          await Promise.all([
            listarBuses(),
            listarViajes(),
            listarRutas(),
            listarConductores(),
          ]);
        if (!activo) return;
        setBuses(listaBuses);
        setViajes(listaViajes);
        setRutas(listaRutas);
        setConductores(listaConductores);
        if (listaRutas.length > 0) setRutaId(listaRutas[0].id);
        const busActivo = listaBuses.find((b) => b.estado === 'activo');
        if (busActivo) setBusId(busActivo.id);
        const conductorActivo = listaConductores.find((c) => c.activo);
        if (conductorActivo) setConductorId(conductorActivo.id);
      } catch (e) {
        if (!activo) return;
        setError(
          e instanceof Error ? e.message : 'No se pudo cargar flota y viajes.',
        );
      } finally {
        if (activo) setCargando(false);
      }
    }
    void inicializar();
    return () => {
      activo = false;
    };
  }, []);

  async function manejarGuardarBus(evento: React.FormEvent) {
    evento.preventDefault();
    setError(null);
    setExito(null);
    try {
      const datos = {
        placa: placa.trim().toUpperCase(),
        modelo: modelo.trim(),
        capacidad: Number(capacidad),
        capacidadDePie: Number(capacidadDePie),
      };
      if (editandoBusId) {
        await actualizarBus(editandoBusId, datos);
        setExito(`Bus ${datos.placa} actualizado.`);
      } else {
        await crearBus(datos);
        setExito(`Bus ${datos.placa} registrado.`);
      }
      setEditandoBusId(null);
      setPlaca('');
      setModelo('');
      setCapacidad('40');
      setCapacidadDePie('10');
      await recargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar el bus.');
    }
  }

  async function manejarCrearViaje(evento: React.FormEvent) {
    evento.preventDefault();
    setError(null);
    setExito(null);
    try {
      await crearViaje({
        rutaId,
        busId,
        conductorId,
        fechaHoraSalida: new Date(salida).toISOString(),
        fechaHoraLlegada: new Date(llegada).toISOString(),
        precio: Number(precio),
        moneda: 'USD',
      });
      setExito('Viaje programado correctamente.');
      await recargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al programar viaje.');
    }
  }

  return (
    <div className="tosabus-rejilla">
      <section className="tosabus-tarjeta">
        <h2 className="tosabus-subtitulo">
          {editandoBusId ? 'Editar bus' : 'Registrar bus (asientos y de pie)'}
        </h2>
        {error ? <Aviso tipo="error" mensaje={error} /> : null}
        {exito ? <Aviso tipo="exito" mensaje={exito} /> : null}

        <form className="tosabus-formulario" onSubmit={manejarGuardarBus}>
          <Campo
            etiqueta="Placa"
            id="bus-placa"
            value={placa}
            onChange={(e) => setPlaca(e.target.value)}
            placeholder="MBN-0102"
            required
          />
          <Campo
            etiqueta="Modelo"
            id="bus-modelo"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
            placeholder="Mercedes-Benz OF 1721"
            required
          />
          <Campo
            etiqueta="Asientos"
            id="bus-capacidad"
            type="number"
            min={1}
            max={100}
            value={capacidad}
            onChange={(e) => setCapacidad(e.target.value)}
            required
          />
          <Campo
            etiqueta="Cupo máximo de pie"
            id="bus-capacidad-pie"
            type="number"
            min={0}
            max={50}
            value={capacidadDePie}
            onChange={(e) => setCapacidadDePie(e.target.value)}
            required
          />
          <div className="tosabus-acciones">
            <button className="tosabus-boton-primario" type="submit">
              {editandoBusId ? 'Guardar cambios' : 'Registrar bus'}
            </button>
            {editandoBusId ? (
              <button
                className="tosabus-boton-secundario"
                type="button"
                onClick={() => {
                  setEditandoBusId(null);
                  setPlaca('');
                  setModelo('');
                  setCapacidad('40');
                  setCapacidadDePie('10');
                }}
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </form>

        <h3 className="tosabus-subtitulo" style={{ marginTop: 24 }}>
          Flota registrada ({buses.length})
        </h3>
        {cargando ? (
          <p className="tosabus-texto-secundario">Cargando...</p>
        ) : (
          <ul className="tosabus-lista">
            {buses.map((bus) => (
              <li className="tosabus-elemento" key={bus.id}>
                <div>
                  <strong>{bus.placa}</strong> · {bus.modelo}
                  <p className="tosabus-texto-secundario">
                    {bus.capacidad} asientos · {bus.capacidadDePie} de pie ·{' '}
                    {bus.estado}
                  </p>
                </div>
                <div className="tosabus-acciones">
                  <button
                    className="tosabus-boton-secundario"
                    type="button"
                    onClick={() => {
                      setEditandoBusId(bus.id);
                      setPlaca(bus.placa);
                      setModelo(bus.modelo);
                      setCapacidad(String(bus.capacidad));
                      setCapacidadDePie(String(bus.capacidadDePie ?? 0));
                    }}
                  >
                    Editar
                  </button>
                  {bus.estado === 'activo' ? (
                    <button
                      className="tosabus-boton-peligro"
                      type="button"
                      onClick={() => void desactivarBus(bus.id).then(recargar)}
                    >
                      Desactivar
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tosabus-tarjeta">
        <h2 className="tosabus-subtitulo">Programar nuevo viaje</h2>
        <form className="tosabus-formulario" onSubmit={manejarCrearViaje}>
          <div className="tosabus-campo">
            <label htmlFor="viaje-ruta">Ruta</label>
            <select
              id="viaje-ruta"
              value={rutaId}
              onChange={(e) => setRutaId(e.target.value)}
              required
            >
              {rutas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="tosabus-campo">
            <label htmlFor="viaje-bus">Bus</label>
            <select
              id="viaje-bus"
              value={busId}
              onChange={(e) => setBusId(e.target.value)}
              required
            >
              {buses
                .filter((b) => b.estado === 'activo')
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.placa} ({b.capacidad} asientos / {b.capacidadDePie} pie)
                  </option>
                ))}
            </select>
          </div>
          <div className="tosabus-campo">
            <label htmlFor="viaje-conductor">Conductor</label>
            <select
              id="viaje-conductor"
              value={conductorId}
              onChange={(e) => setConductorId(e.target.value)}
              required
            >
              {conductores
                .filter((c) => c.activo)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.licencia})
                  </option>
                ))}
            </select>
          </div>
          <Campo
            etiqueta="Salida"
            id="viaje-salida"
            type="datetime-local"
            value={salida}
            onChange={(e) => setSalida(e.target.value)}
            required
          />
          <Campo
            etiqueta="Llegada estimada"
            id="viaje-llegada"
            type="datetime-local"
            value={llegada}
            onChange={(e) => setLlegada(e.target.value)}
            required
          />
          <Campo
            etiqueta="Precio (USD)"
            id="viaje-precio"
            type="number"
            step="0.05"
            min={0}
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            required
          />
          <button className="tosabus-boton-primario" type="submit">
            Programar viaje
          </button>
        </form>

        <h3 className="tosabus-subtitulo" style={{ marginTop: 24 }}>
          Viajes programados ({viajes.length})
        </h3>
        <ul className="tosabus-lista">
          {viajes.slice(0, 10).map((viaje) => {
            const ruta = rutas.find((r) => r.id === viaje.rutaId);
            const bus = buses.find((b) => b.id === viaje.busId);
            return (
              <li className="tosabus-elemento" key={viaje.id}>
                <div>
                  <strong>{ruta?.nombre ?? viaje.rutaId}</strong>
                  <p className="tosabus-texto-secundario">
                    Bus: {bus?.placa ?? viaje.busId} · $
                    {Number(viaje.precio).toFixed(2)} · {viaje.estado}
                  </p>
                  <p className="tosabus-texto-secundario">
                    Salida: {new Date(viaje.fechaHoraSalida).toLocaleString()}
                  </p>
                </div>
                {viaje.estado === 'programado' ? (
                  <button
                    className="tosabus-boton-peligro"
                    type="button"
                    onClick={() =>
                      void desactivarViaje(viaje.id).then(recargar)
                    }
                  >
                    Cancelar viaje
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
