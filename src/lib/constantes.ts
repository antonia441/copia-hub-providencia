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

export const OCUPACIONES: {
  valor: string;
  etiqueta: string;
  descripcion: string;
  aliases?: string[];
}[] = [
  { valor: 'ensenanza_basica', etiqueta: 'Enseñanza básica completa', descripcion: 'Educación básica finalizada.', aliases: ['básica', 'enseñanza básica', 'educación básica'] },
  { valor: 'ensenanza_media', etiqueta: 'Enseñanza media completa', descripcion: 'Educación secundaria finalizada.', aliases: ['media', 'enseñanza media', 'educación media', 'secundaria'] },
  { valor: 'estudiante_basica_media', etiqueta: 'Estudiante de enseñanza básica o media', descripcion: 'Formación escolar en curso.', aliases: ['colegio', 'escolar', 'estudiante colegio'] },
  { valor: 'sin_actividad_laboral', etiqueta: 'Sin actividad laboral actualmente', descripcion: 'No estoy trabajando actualmente.', aliases: ['sin trabajo', 'desempleado', 'cesante', 'no trabaja'] },
  { valor: 'busqueda_empleo', etiqueta: 'Buscando empleo', descripcion: 'En búsqueda activa de trabajo.', aliases: ['buscar trabajo', 'busco empleo', 'desempleado'] },
  { valor: 'jubilado_pensionado', etiqueta: 'Jubilado o pensionado', descripcion: 'Persona jubilada o pensionada.', aliases: ['jubilado', 'pensionado', 'retiro'] },
  { valor: 'labores_hogar', etiqueta: 'Labores del hogar', descripcion: 'Trabajo doméstico o cuidado en el hogar.', aliases: ['hogar', 'ama de casa', 'cuidador'] },
  { valor: 'otra_ocupacion', etiqueta: 'Otra carrera u ocupación', descripcion: 'Escribe la opción que mejor te describa.', aliases: ['otra', 'otro'] },
  { valor: 'ingenieria_civil', etiqueta: 'Ingeniería Civil', descripcion: 'Ingeniería, computación, datos, matemáticas y ciencias.' },
  { valor: 'ingenieria_comercial', etiqueta: 'Ingeniería Comercial', descripcion: 'Gestión empresarial, contabilidad, finanzas y negocios.' },
  { valor: 'ingenieria_informatica', etiqueta: 'Ingeniería Informática', descripcion: 'Ingeniería, computación, datos, matemáticas y ciencias.' },
  { valor: 'ingenieria_civil_informatica', etiqueta: 'Ingeniería Civil Informática', descripcion: 'Ingeniería, computación, datos, matemáticas y ciencias.' },
  { valor: 'ingenieria_industrial', etiqueta: 'Ingeniería Industrial', descripcion: 'Ingeniería, procesos, operaciones y gestión.' },
  { valor: 'ingenieria_electronica', etiqueta: 'Ingeniería Electrónica', descripcion: 'Electrónica, automatización y sistemas.' },
  { valor: 'ingenieria_mecanica', etiqueta: 'Ingeniería Mecánica', descripcion: 'Máquinas, energía y manufactura.' },
  { valor: 'ingenieria_civil_ambiental', etiqueta: 'Ingeniería Civil Ambiental', descripcion: 'Medio ambiente, sustentabilidad y recursos naturales.' },
  { valor: 'arquitectura_carrera', etiqueta: 'Arquitectura', descripcion: 'Arquitectura, diseño y planificación urbana.' },
  { valor: 'diseno', etiqueta: 'Diseño', descripcion: 'Diseño gráfico, industrial, interior y audiovisual.' },
  { valor: 'medicina', etiqueta: 'Medicina', descripcion: 'Medicina, salud y atención clínica.' },
  { valor: 'enfermeria', etiqueta: 'Enfermería', descripcion: 'Salud, cuidados y atención clínica.' },
  { valor: 'kinesiologia', etiqueta: 'Kinesiología', descripcion: 'Rehabilitación, movimiento y bienestar.' },
  { valor: 'nutricion', etiqueta: 'Nutrición y Dietética', descripcion: 'Alimentación, salud y bienestar.' },
  { valor: 'odontologia', etiqueta: 'Odontología', descripcion: 'Salud oral y atención clínica.' },
  { valor: 'psicologia', etiqueta: 'Psicología', descripcion: 'Psicología, bienestar y salud mental.' },
  { valor: 'terapia_ocupacional', etiqueta: 'Terapia Ocupacional', descripcion: 'Rehabilitación y autonomía cotidiana.' },
  { valor: 'derecho_carrera', etiqueta: 'Derecho', descripcion: 'Abogacía, justicia y normativa.' },
  { valor: 'contador_auditor', etiqueta: 'Contador Auditor', descripcion: 'Contabilidad, auditoría y finanzas.' },
  { valor: 'administracion_publica', etiqueta: 'Administración Pública', descripcion: 'Gestión pública y servicio estatal.' },
  { valor: 'trabajo_social', etiqueta: 'Trabajo Social', descripcion: 'Intervención social y comunidades.' },
  { valor: 'pedagogia', etiqueta: 'Pedagogía', descripcion: 'Docencia y formación educativa.' },
  { valor: 'educacion_parvularia', etiqueta: 'Educación Parvularia', descripcion: 'Educación inicial y desarrollo infantil.' },
  { valor: 'periodismo', etiqueta: 'Periodismo', descripcion: 'Comunicación, medios y información.' },
  { valor: 'comunicacion_audiovisual', etiqueta: 'Comunicación Audiovisual', descripcion: 'Cine, televisión, video y contenidos digitales.' },
  { valor: 'publicidad', etiqueta: 'Publicidad', descripcion: 'Comunicación, marketing y campañas.' },
  { valor: 'marketing', etiqueta: 'Marketing', descripcion: 'Mercado, estrategia comercial y comunicación.' },
  { valor: 'gestion_rrhh', etiqueta: 'Gestión de Personas', descripcion: 'Recursos humanos y desarrollo organizacional.' },
  { valor: 'gastronomia', etiqueta: 'Gastronomía', descripcion: 'Cocina, restaurantes y servicios gastronómicos.' },
  { valor: 'turismo_carrera', etiqueta: 'Turismo', descripcion: 'Servicios turísticos, viajes y hotelería.' },
  { valor: 'biologia', etiqueta: 'Biología', descripcion: 'Ciencias naturales, investigación y biodiversidad.' },
  { valor: 'quimica', etiqueta: 'Química', descripcion: 'Química, laboratorio e investigación.' },
  { valor: 'geologia', etiqueta: 'Geología', descripcion: 'Geociencias, minería y recursos naturales.' },
  { valor: 'matematica', etiqueta: 'Matemática', descripcion: 'Matemáticas, datos y análisis.' },
  { valor: 'artes_visuales', etiqueta: 'Artes Visuales', descripcion: 'Artes plásticas, pintura, escultura y fotografía.' },
  { valor: 'musica', etiqueta: 'Música', descripcion: 'Interpretación, composición y producción musical.' },
  { valor: 'actuacion', etiqueta: 'Actuación', descripcion: 'Teatro, cine y artes escénicas.' },
  { valor: 'emprendimiento_ind', etiqueta: 'Emprendimiento y trabajo independiente', descripcion: 'Iniciativas propias y trabajo autónomo.', aliases: ['emprendedor', 'freelance', 'autónomo', 'independiente'] },
  { valor: 'estudiante', etiqueta: 'Estudiante', descripcion: 'Formación escolar o superior.', aliases: ['estudiante', 'universitario', 'bachiller'] },
  { valor: 'academia', etiqueta: 'Academia, docencia e investigación', descripcion: 'Universidades, institutos, centros de estudio e investigación.', aliases: ['docente', 'profesor', 'investigador', 'academia'] },
  { valor: 'ingenieria', etiqueta: 'Ingeniería, tecnología y ciencias', descripcion: 'Ingeniería, computación, datos, matemáticas y ciencias.', aliases: ['ingeniero', 'ingeniería', 'informática', 'computación', 'datos', 'matemáticas'] },
  { valor: 'salud', etiqueta: 'Salud, medicina, bienestar y deporte', descripcion: 'Medicina, enfermería, terapias, actividad física y bienestar.', aliases: ['médico', 'medicina', 'enfermería', 'kinesiología', 'psicología clínica', 'nutrición'] },
  { valor: 'administracion', etiqueta: 'Administración, finanzas, contabilidad y negocios', descripcion: 'Gestión empresarial, contabilidad, finanzas y negocios.', aliases: ['administrador', 'contador', 'finanzas', 'negocios', 'auditor'] },
  { valor: 'ventas', etiqueta: 'Ventas, comercio, retail y servicios al cliente', descripcion: 'Comercio, atención al cliente y ventas.', aliases: ['vendedor', 'comercio', 'retail', 'atención al cliente'] },
  { valor: 'construccion', etiqueta: 'Construcción, minería, industria y logística', descripcion: 'Obras, minería, producción industrial y transporte.', aliases: ['constructor', 'minería', 'industria', 'logística', 'transportista'] },
  { valor: 'derecho', etiqueta: 'Derecho, gestión pública, defensa y seguridad', descripcion: 'Abogacía, servicio público, defensa y seguridad.', aliases: ['abogado', 'derecho', 'gestión pública', 'seguridad'] },
  { valor: 'oficios', etiqueta: 'Oficios técnicos, reparaciones y mantenimiento', descripcion: 'Electricidad, mecánica, reparaciones y mantención.', aliases: ['electricista', 'mecánico', 'técnico', 'mantención'] },
  { valor: 'turismo', etiqueta: 'Turismo, transporte, gastronomía y hotelería', descripcion: 'Servicios turísticos, transporte, cocina y hospedaje.', aliases: ['turismo', 'chef', 'gastronomía', 'hotel', 'hotelera'] },
  { valor: 'agricultura', etiqueta: 'Agricultura, ganadería, pesca y medio ambiente', descripcion: 'Producción agropecuaria, pesca y cuidado ambiental.', aliases: ['agricultura', 'ganadería', 'pesca', 'medio ambiente'] },
  { valor: 'ciencias_sociales', etiqueta: 'Ciencias sociales, humanidades y gestión pública', descripcion: 'Psicología, sociología, historia, humanidades y gestión pública.', aliases: ['psicología', 'sociología', 'historia', 'humanidades', 'trabajo social'] },
  { valor: 'arquitectura', etiqueta: 'Arquitectura, diseño y planificación', descripcion: 'Arquitectura, diseño gráfico/interior y urbanismo.', aliases: ['arquitecto', 'arquitectura', 'diseñador', 'diseño', 'urbanismo'] },
  { valor: 'artes', etiqueta: 'Artes, comunicaciones y entretenimiento', descripcion: 'Artes escénicas/visuales, medios y entretenimiento.', aliases: ['artista', 'comunicaciones', 'periodismo', 'cine', 'música'] },
  { valor: 'consultoria', etiqueta: 'Consultoría, asesoría y formación continua', descripcion: 'Asesorías profesionales y capacitación.', aliases: ['consultor', 'asesoría', 'capacitación', 'formación'] },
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
