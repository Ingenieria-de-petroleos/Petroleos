// Única fuente de contactos, enlaces propios y datos del programa
const instagram = (cuenta) => ({ cuenta: `@${cuenta}`, url: `https://www.instagram.com/${cuenta}` });

export const SITIO = {
  nombre: 'Petróleos Medellín',
  autor: { nombre: 'Santiago Escobar Arias', instagram: instagram('s_escobar__'), github: 'https://github.com/S3scobar', correo: 'saescobara@unal.edu.co' },
  representacion: {
    instagram: instagram('petroleos_repre'),
    personas: [
      { nombre: 'Jean Pool Sossa Pineda', cargo: 'Representante estudiantil principal', instagram: instagram('jeanpoluz'), correo: 'jesossa@unal.edu.co', whatsapp: { numero: '320 948 1903', url: 'https://wa.me/573209481903' } },
      { nombre: 'Marcela Leonel Ruiz', cargo: 'Representante estudiantil suplente' },
    ],
  },
  whatsapp: 'https://whatsapp.com/channel/0029VbEEsdM65yD9mq9N473a',
  recursos: 'https://drive.google.com/drive/folders/13btKaAwohCnTAlaL8fCoXcSJdNkIVobu',
  grupos: [
    { id: 'spe', nombre: 'SPE UNALMED', que: 'Capítulo estudiantil de la Society of Petroleum Engineers', instagram: instagram('spe_unalmed'), buscar: '\\bspe\\b|society',
      texto: 'Conecta con la industria en el mundo: simposios técnicos, concursos de artículos, cursos de software y conferencias.' },
    { id: 'acipet', nombre: 'ACIPET UNAL Medellín', que: 'Capítulo de la Asociación Colombiana de Ingenieros de Petróleos', instagram: instagram('acipet_unal'), buscar: 'acipet|gremio',
      texto: 'El puente con el gremio en Colombia: visitas técnicas a campos, foros de política energética y contacto laboral.' },
    { id: 'eage', nombre: 'EAGE UNALMED', que: 'European Association of Geoscientists and Engineers', instagram: instagram('eage_unalmed'), buscar: 'eage|geocien',
      texto: 'Geocientíficos e ingenieros juntos: sísmica, modelado geológico en 3D, petrofísica y yacimientos.' },
    { id: 'etsg', nombre: 'ETSG UNAL', que: 'Energy Transition Student Group', instagram: instagram('etsgunal'), buscar: 'etsg|transici',
      texto: 'Proyectos y divulgación sobre geotermia, captura y almacenamiento de CO2, hidrógeno y descarbonización.' },
  ],
  programa: {
    nombre: 'Ingeniería de Petróleos', titulo: 'Ingeniero(a) de Petróleos', creditos: 172, semestres: 10, codigoSia: '2542', snies: '119',
    contacto: { areaCurricular: 'asesorestu_med@unal.edu.co', estudiantes: 'fmcontigo_med@unal.edu.co' },
    enlaces: {
      pagina: 'https://old-minas.medellin.unal.edu.co/formacion/pregrado/ingenieriadepetroleos',
      malla: 'https://old-minas.medellin.unal.edu.co/images/2026/mallas_pregrado/Actualizadas/Programa_Curricular_Ingeniera_de_Petroleos_2026.pdf',
      pep: 'https://old-minas.medellin.unal.edu.co/images/PEP-Programas-Pregrado/PEP-Ingenieria-de-Petroleos.pdf',
      tutorias: 'https://sites.google.com/unal.edu.co/gea-unal-sede-medellin/tutorías',
    },
  },
};
