'use client';

import { useState } from 'react';
import { OCUPACIONES } from '@/lib/constantes';

interface OccupationSearchProps {
  initialValue?: string;
  error?: string;
}

const OTRA_OCUPACION = 'otra_ocupacion';

function normalizarBusqueda(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function OccupationSearch({
  initialValue = '',
  error,
}: OccupationSearchProps) {
  const opcionInicial = OCUPACIONES.find((item) => item.valor === initialValue);
  const esPersonalizada = !!initialValue && !opcionInicial;
  const [seleccion, setSeleccion] = useState(
    esPersonalizada ? OTRA_OCUPACION : (opcionInicial?.valor ?? ''),
  );
  const [busqueda, setBusqueda] = useState(
    opcionInicial?.etiqueta ?? (esPersonalizada ? initialValue : ''),
  );
  const [otraOcupacion, setOtraOcupacion] = useState(
    esPersonalizada ? initialValue : '',
  );
  const [abierto, setAbierto] = useState(false);

  const opcionSeleccionada = OCUPACIONES.find((item) => item.valor === seleccion);
  const coincidencias = OCUPACIONES.filter((ocupacion) => {
    const termino = normalizarBusqueda(busqueda);
    if (!termino) return true;
    return [ocupacion.etiqueta, ...(ocupacion.aliases ?? [])].some((texto) =>
      normalizarBusqueda(texto).includes(termino),
    );
  })
    .sort((a, b) => {
      const termino = normalizarBusqueda(busqueda);
      const prioridad = (ocupacion: (typeof OCUPACIONES)[number]) =>
        [ocupacion.etiqueta, ...(ocupacion.aliases ?? [])].some(
          (texto) => normalizarBusqueda(texto).startsWith(termino),
        )
          ? 0
          : 1;
      return prioridad(a) - prioridad(b);
    })
    .slice(0, 8);

  function seleccionar(valor: string) {
    const opcion = OCUPACIONES.find((item) => item.valor === valor);
    if (!opcion) return;
    setSeleccion(opcion.valor);
    setBusqueda(opcion.etiqueta);
    setAbierto(false);
  }

  const valorEnviado =
    seleccion === OTRA_OCUPACION ? otraOcupacion.trim() : seleccion;

  return (
    <div>
      <label htmlFor="ocupacion" className="etiqueta">
        ¿A qué se dedica? *
      </label>
      <div className="relative">
        <input
          id="ocupacion"
          type="search"
          className={`input ${error ? 'input-mal' : ''}`}
          placeholder="Escribe una carrera o profesión"
          value={busqueda}
          onFocus={() => setAbierto(true)}
          onBlur={() => setAbierto(false)}
          onChange={(event) => {
            const texto = event.currentTarget.value;
            setBusqueda(texto);
            setAbierto(true);
            const opcion = OCUPACIONES.find((item) =>
              [item.etiqueta, ...(item.aliases ?? [])].some(
                (opcion) => normalizarBusqueda(opcion) === normalizarBusqueda(texto),
              ),
            );
            setSeleccion(opcion?.valor ?? '');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setAbierto(false);
            if (event.key === 'Enter' && abierto && coincidencias[0]) {
              event.preventDefault();
              seleccionar(coincidencias[0].valor);
            }
          }}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={abierto}
          aria-controls="lista-ocupaciones"
          aria-invalid={!!error}
          aria-describedby="desc-ocupacion"
        />
        {abierto && (
          <div
            id="lista-ocupaciones"
            role="listbox"
            className="absolute z-10 mt-2 max-h-72 w-full overflow-y-auto rounded-control border border-edge bg-surface-raised p-1 shadow-lift"
          >
            {coincidencias.length > 0 ? (
              coincidencias.map((ocupacion) => (
                <button
                  key={ocupacion.valor}
                  type="button"
                  role="option"
                  aria-selected={seleccion === ocupacion.valor}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-brandbg ${
                    seleccion === ocupacion.valor
                      ? 'bg-brandbg font-semibold text-brand-deep'
                      : 'text-ink'
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => seleccionar(ocupacion.valor)}
                >
                  <span className="block">{ocupacion.etiqueta}</span>
                  <span className="block text-xs text-mute">{ocupacion.descripcion}</span>
                </button>
              ))
            ) : (
              <p className="px-3 py-3 text-sm text-mute">
                No encontramos coincidencias. Puedes elegir “Otra carrera u ocupación”.
              </p>
            )}
          </div>
        )}
      </div>
      <input type="hidden" name="ocupacion" value={valorEnviado} />

      {seleccion === OTRA_OCUPACION && (
        <div className="mt-3">
          <label htmlFor="ocupacion_otra" className="etiqueta">
            Indica tu carrera u ocupación *
          </label>
          <input
            id="ocupacion_otra"
            type="text"
            maxLength={120}
            className={`input ${error ? 'input-mal' : ''}`}
            placeholder="Ej.: Técnico en administración"
            value={otraOcupacion}
            onChange={(event) => setOtraOcupacion(event.currentTarget.value)}
          />
        </div>
      )}

      <p id="desc-ocupacion" className="mt-1 min-h-5 text-xs text-mute">
        {opcionSeleccionada?.descripcion ??
          (seleccion === OTRA_OCUPACION
            ? 'Escribe la carrera, profesión o situación que mejor te describa.'
            : 'Selecciona una opción sugerida para continuar.')}
      </p>
      {error && <p className="mt-1 text-xs text-bad">{error}</p>}
    </div>
  );
}
