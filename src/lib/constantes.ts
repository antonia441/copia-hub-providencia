// Constantes del formulario del Hub Providencia (textos y opciones oficiales).
// Zona horaria fija del sistema.
export const TZ = 'America/Santiago';

export const COMUNAS_RM: string[] = [
  'Alhué', 'Buin', 'Cerrillos', 'Cerro Navia', 'Colina', 'Conchalí',
  'Curacaví', 'El Bosque', 'El Monte', 'Estación Central', 'Huechuraba',
  'Independencia', 'Isla de Maipo', 'La Cisterna', 'La Florida', 'La Granja',
  'La Pintana', 'La Reina', 'Lampa', 'Las Condes', 'Lo Barnechea',
  'Lo Espejo', 'Lo Prado', 'Macul', 'María Pinto', 'Maipú', 'Melipilla',
  'Ñuñoa', 'Padre Hurtado', 'Pedro Aguirre Cerda', 'Paine', 'Peñaflor',
  'Peñalolén', 'Pirque', 'Providencia', 'Pudahuel', 'Puente Alto',
  'Quilicura', 'Quinta Normal', 'Recoleta', 'Renca', 'San Bernardo',
  'San Joaquín', 'San José de Maipo', 'San Miguel', 'San Pedro',
  'San Ramón', 'Santiago', 'Talagante', 'Til Til', 'Vitacura',
];

export const ACTIVIDADES_PROVIDENCIA: { valor: string; etiqueta: string }[] = [
  { valor: 'trabajo', etiqueta: 'Trabajo' },
  { valor: 'estudio', etiqueta: 'Estudio' },
  { valor: 'vivo', etiqueta: 'Vivo' },
  {
    valor: 'emprendimiento',
    etiqueta: 'Tengo mi emprendimiento patentado en la comuna',
  },
  {
    valor: 'tramites',
    etiqueta: 'Realizo trámites o actividades puntuales en la comuna',
  },
  {
    valor: 'cowork',
    etiqueta: 'Solo utilizo el espacio de cowork',
  },
];

export const OCUPACIONES: { valor: string; etiqueta: string; descripcion: string }[] = [
  { valor: 'academia', etiqueta: 'Academia, docencia e investigación', descripcion: 'Universidades, institutos, centros de estudio e investigación.' },
  { valor: 'ingenieria', etiqueta: 'Profesional de la ingeniería, tecnología y ciencias físicas, matemáticas y de la información', descripcion: 'Ingeniería, computación, datos, matemáticas y ciencias.' },
  { valor: 'salud', etiqueta: 'Salud, medicina, bienestar y deporte', descripcion: 'Medicina, enfermería, terapias, actividad física y bienestar.' },
  { valor: 'administracion', etiqueta: 'Administración, finanzas, contabilidad y negocios', descripcion: 'Gestión empresarial, contabilidad, finanzas y negocios.' },
  { valor: 'ventas', etiqueta: 'Ventas, comercio, retail y servicios al cliente', descripcion: 'Comercio, atención al cliente y ventas.' },
  { valor: 'construccion', etiqueta: 'Construcción, minería, industria y logística', descripcion: 'Obras, minería, producción industrial y transporte.' },
  { valor: 'derecho', etiqueta: 'Derecho, gestión pública, defensa y seguridad', descripcion: 'Abogacía, servicio público, defensa y seguridad.' },
  { valor: 'oficios', etiqueta: 'Oficios técnicos, reparaciones y mantenimiento', descripcion: 'Electricidad, mecánica, reparaciones y mantención.' },
  { valor: 'turismo', etiqueta: 'Turismo, transporte, gastronomía y hotelería', descripcion: 'Servicios turísticos, transporte, cocina y hospedaje.' },
  { valor: 'agricultura', etiqueta: 'Agricultura, ganadería, pesca y medio ambiente', descripcion: 'Producción agropecuaria, pesca y cuidado ambiental.' },
  { valor: 'emprendimiento_ind', etiqueta: 'Emprendimiento y trabajo independiente', descripcion: 'Iniciativas propias y trabajo autónomo.' },
  { valor: 'estudiante', etiqueta: 'Estudiante', descripcion: 'Formación escolar o superior.' },
  { valor: 'no_remunerado', etiqueta: 'Labores del hogar, cesantes, jubilados o no remunerados', descripcion: 'Trabajo doméstico, búsqueda laboral o jubilación.' },
  { valor: 'ciencias_sociales', etiqueta: 'Ciencias sociales, humanidades y gestión pública', descripcion: 'Psicología, sociología, historia, humanidades y gestión pública.' },
  { valor: 'arquitectura', etiqueta: 'Arquitectura, diseño y planificación', descripcion: 'Arquitectura, diseño gráfico/interior y urbanismo.' },
  { valor: 'artes', etiqueta: 'Artes, comunicaciones y entretenimiento', descripcion: 'Artes escénicas/visuales, medios y entretenimiento.' },
  { valor: 'consultoria', etiqueta: 'Consultoría, asesoría y formación continua', descripcion: 'Asesorías profesionales y capacitación.' },
];

export const COMO_SUPO_HUB: { valor: string; etiqueta: string }[] = [
  { valor: 'redes_sociales', etiqueta: 'Redes sociales' },
  { valor: 'recomendacion', etiqueta: 'Recomendación de alguien' },
  { valor: 'municipalidad', etiqueta: 'Municipalidad' },
  { valor: 'pase_por_el_edificio', etiqueta: 'Pasé por el edificio' },
  { valor: 'busqueda_internet', etiqueta: 'Búsqueda en internet' },
  { valor: 'otro', etiqueta: 'Otro' },
];

export const GENEROS: { valor: string; etiqueta: string }[] = [
  { valor: 'mujer', etiqueta: 'Mujer' },
  { valor: 'hombre', etiqueta: 'Hombre' },
  { valor: 'no_binario', etiqueta: 'No binario' },
  { valor: 'prefiero_no_especificar', etiqueta: 'Prefiero no especificar' },
];

export const ESTADOS_RESERVA = [
  'pendiente',
  'pendiente_aprobacion',
  'rechazada',
  'en_uso',
  'checkout_automatico',
  'confirmada',
  'checkin',
  'expirada',
  'cancelada',
  'finalizada',
] as const;
export type EstadoReserva = (typeof ESTADOS_RESERVA)[number];

export const ETIQUETAS_ESTADO: Record<EstadoReserva, string> = {
  pendiente: 'Pendiente',
  pendiente_aprobacion: 'Pendiente de aprobación',
  rechazada: 'Rechazada',
  en_uso: 'En uso',
  checkout_automatico: 'Salida automática',
  confirmada: 'Confirmada',
  checkin: 'En uso',
  expirada: 'Expirada',
  cancelada: 'Cancelada',
  finalizada: 'Finalizada',
};

// Horarios del cowork (America/Santiago)
export const HORARIO = {
  apertura: '08:30',
  cierreSemana: '18:00',
  cierreViernes: '17:00',
  bloqueMinutos: 30,
};
