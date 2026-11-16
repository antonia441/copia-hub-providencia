'use client';

import { useEffect, useState } from 'react';

const CLAVE = 'hub-providencia-tema';

export function ThemeToggle() {
  const [oscuro, setOscuro] = useState<boolean | null>(null);

  useEffect(() => {
    const guardado = window.localStorage.getItem(CLAVE);
    const prefiere = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setOscuro(guardado ? guardado === 'oscuro' : prefiere);
  }, []);

  function alternar() {
    const siguiente = !(oscuro ?? false);
    document.documentElement.classList.toggle('dark', siguiente);
    try {
      window.localStorage.setItem(CLAVE, siguiente ? 'oscuro' : 'claro');
    } catch {
      /* sin almacenamiento disponible */
    }
    setOscuro(siguiente);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      className="theme-toggle"
      aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      {oscuro ? '☀️ Claro' : '🌙 Oscuro'}
    </button>
  );
}
