'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { register, type EstadoForm } from '@/app/auth/actions';
import { OccupationSearch } from '@/components/OccupationSearch';
import {
  ACTIVIDADES_PROVIDENCIA,
  COMO_SUPO_HUB,
  COMUNAS_RM,
  GENEROS,
} from '@/lib/constantes';
import { EDAD_MAX, EDAD_MIN, formatearCelular, formatearRut } from '@/lib/validacion';

const inicial: EstadoForm = {};

export function RegistroForm() {
  const [estado, action, pendiente] = useActionState(register, inicial);
  const valores = estado.valores ?? {};
  const errores = estado.errores ?? {};
  const [comoSupoHub, setComoSupoHub] = useState(valores.como_supo_hub ?? '');
  return (
    <form
      key={JSON.stringify(valores)}
      action={action}
      className="surface-raised aparecer space-y-7 p-5 sm:p-8"
      aria-describedby={estado.error ? 'error-global' : undefined}
    >
      {estado.error && (
        <p id="error-global" role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">
          {estado.aviso}
        </p>
      )}

      <fieldset className="space-y-5">
        <legend>
          <span className="eyebrow">01</span>
          <span className="mt-1 block text-xl font-bold tracking-tight text-ink">
            Datos personales
          </span>
          <span className="mt-1 block text-sm text-mute">
            Información básica para identificar tu cuenta.
          </span>
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rut" className="etiqueta">
            RUT *
          </label>
          <input
            id="rut"
            name="rut"
            className={`input ${errores.rut ? 'input-mal' : ''}`}
            placeholder="12.345.678-5"
            defaultValue={valores.rut ?? ''}
            onBlur={(e) => {
              if (e.target.value.trim()) e.target.value = formatearRut(e.target.value);
            }}
            aria-invalid={!!errores.rut}
            aria-describedby={errores.rut ? 'err-rut' : undefined}
          />
          {errores.rut && (
            <p id="err-rut" className="mt-1 text-xs text-bad">
              {errores.rut}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="nombre_completo" className="etiqueta">
            Nombre completo *
          </label>
          <input
            id="nombre_completo"
            name="nombre_completo"
            autoComplete="name"
            className={`input ${errores.nombre_completo ? 'input-mal' : ''}`}
            defaultValue={valores.nombre_completo ?? ''}
            aria-invalid={!!errores.nombre_completo}
            aria-describedby={errores.nombre_completo ? 'err-nombre' : undefined}
          />
          {errores.nombre_completo && (
            <p id="err-nombre" className="mt-1 text-xs text-bad">
              {errores.nombre_completo}
            </p>
          )}
        </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="correo" className="etiqueta">
            Correo electrónico *
          </label>
          <input
            id="correo"
            name="correo"
            type="email"
            autoComplete="email"
            className={`input ${errores.correo ? 'input-mal' : ''}`}
            placeholder="nombre@correo.cl"
            defaultValue={valores.correo ?? ''}
            aria-invalid={!!errores.correo}
            aria-describedby={errores.correo ? 'err-correo' : undefined}
          />
          {errores.correo && (
            <p id="err-correo" className="mt-1 text-xs text-bad">
              {errores.correo}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="celular" className="etiqueta">
            Celular *
          </label>
          <input
            id="celular"
            name="celular"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+56 9 XXXX XXXX"
            className={`input ${errores.celular ? 'input-mal' : ''}`}
            defaultValue={valores.celular ?? ''}
            onBlur={(e) => {
              if (e.target.value.trim()) e.target.value = formatearCelular(e.target.value);
            }}
            aria-invalid={!!errores.celular}
            aria-describedby={errores.celular ? 'err-celular' : undefined}
          />
          {errores.celular && (
            <p id="err-celular" className="mt-1 text-xs text-bad">
              {errores.celular}
            </p>
          )}
        </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5 border-t border-line pt-7">
        <legend>
          <span className="eyebrow">02</span>
          <span className="mt-1 block text-xl font-bold tracking-tight text-ink">
            Información para usar el Hub
          </span>
          <span className="mt-1 block text-sm text-mute">
            Nos ayuda a entender tu vínculo con Providencia.
          </span>
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="comuna" className="etiqueta">
            Comuna *
          </label>
          <input
            id="comuna"
            name="comuna"
            list="lista-comunas"
            className={`input ${errores.comuna ? 'input-mal' : ''}`}
            placeholder="Escribe o elige tu comuna"
            defaultValue={valores.comuna ?? ''}
            aria-invalid={!!errores.comuna}
            aria-describedby={errores.comuna ? 'err-comuna' : undefined}
          />
          <datalist id="lista-comunas">
            {COMUNAS_RM.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {errores.comuna && (
            <p id="err-comuna" className="mt-1 text-xs text-bad">
              {errores.comuna}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="actividad_providencia" className="etiqueta">
            ¿Qué actividad realizas en la comuna de Providencia? *
          </label>
          <select
            id="actividad_providencia"
            name="actividad_providencia"
            className={`input ${errores.actividad_providencia ? 'input-mal' : ''}`}
            defaultValue={valores.actividad_providencia ?? ''}
            aria-invalid={!!errores.actividad_providencia}
          >
            <option value="">Selecciona una opción</option>
            {ACTIVIDADES_PROVIDENCIA.map((a) => (
              <option key={a.valor} value={a.valor}>
                {a.etiqueta}
              </option>
            ))}
          </select>
          {errores.actividad_providencia && (
            <p className="mt-1 text-xs text-bad">{errores.actividad_providencia}</p>
          )}
        </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
        <OccupationSearch
          initialValue={valores.ocupacion}
          error={errores.ocupacion}
        />

        <div>
          <label htmlFor="genero" className="etiqueta">
            Género *
          </label>
          <select
            id="genero"
            name="genero"
            className={`input ${errores.genero ? 'input-mal' : ''}`}
            defaultValue={valores.genero ?? ''}
            aria-invalid={!!errores.genero}
          >
            <option value="">Selecciona una opción</option>
            {GENEROS.map((g) => (
              <option key={g.valor} value={g.valor}>
                {g.etiqueta}
              </option>
            ))}
          </select>
          {errores.genero && (
            <p className="mt-1 text-xs text-bad">{errores.genero}</p>
          )}
        </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edad" className="etiqueta">Edad *</label>
          <input
            id="edad"
            name="edad"
            type="number"
            inputMode="numeric"
            min={EDAD_MIN}
            max={EDAD_MAX}
            className={`input ${errores.edad ? 'input-mal' : ''}`}
            defaultValue={valores.edad ?? ''}
            aria-invalid={!!errores.edad}
          />
          {errores.edad && <p className="mt-1 text-xs text-bad">{errores.edad}</p>}
        </div>
        <div>
          <label htmlFor="como_supo_hub" className="etiqueta">¿Cómo supiste del Hub? *</label>
          <select
            id="como_supo_hub"
            name="como_supo_hub"
            className={`input ${errores.como_supo_hub ? 'input-mal' : ''}`}
            defaultValue={valores.como_supo_hub ?? ''}
            onChange={(event) => setComoSupoHub(event.currentTarget.value)}
            aria-invalid={!!errores.como_supo_hub}
          >
            <option value="">Selecciona una opción</option>
            {COMO_SUPO_HUB.map((c) => (
              <option key={c.valor} value={c.valor}>{c.etiqueta}</option>
            ))}
          </select>
          {errores.como_supo_hub && <p className="mt-1 text-xs text-bad">{errores.como_supo_hub}</p>}
        </div>
        </div>

      {comoSupoHub === 'otro' && (
        <div>
          <label htmlFor="como_supo_otro" className="etiqueta">Cuéntanos cómo supiste del Hub *</label>
          <input
            id="como_supo_otro"
            name="como_supo_otro"
            className={`input ${errores.como_supo_otro ? 'input-mal' : ''}`}
            defaultValue={valores.como_supo_otro ?? ''}
            aria-invalid={!!errores.como_supo_otro}
          />
          {errores.como_supo_otro && <p className="mt-1 text-xs text-bad">{errores.como_supo_otro}</p>}
        </div>
      )}
      </fieldset>

      <fieldset className="space-y-5 border-t border-line pt-7">
        <legend>
          <span className="eyebrow">03</span>
          <span className="mt-1 block text-xl font-bold tracking-tight text-ink">
            Acceso a tu cuenta
          </span>
          <span className="mt-1 block text-sm text-mute">
            Usa una contraseña segura que puedas recordar.
          </span>
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="password" className="etiqueta">
            Contraseña *
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            className={`input ${errores.password ? 'input-mal' : ''}`}
            aria-invalid={!!errores.password}
          />
          {errores.password && (
            <p className="mt-1 text-xs text-bad">{errores.password}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmar" className="etiqueta">
            Repite la contraseña *
          </label>
          <input
            id="confirmar"
            name="confirmar"
            type="password"
            autoComplete="new-password"
            className={`input ${errores.confirmar ? 'input-mal' : ''}`}
            aria-invalid={!!errores.confirmar}
          />
          {errores.confirmar && (
            <p className="mt-1 text-xs text-bad">{errores.confirmar}</p>
          )}
        </div>
        </div>
      </fieldset>

      <div className="border-t border-line pt-6">
        <button type="submit" className="btn w-full" disabled={pendiente}>
          {pendiente ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>

        <p className="mt-4 text-center text-sm text-mute">
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-brand-deep underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </form>
  );
}
