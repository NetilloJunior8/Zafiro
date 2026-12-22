import { GalleryItem, Venue } from '../models/zafiro.models';

export const FALLBACK_VENUES: Venue[] = [
  {
    id: 1,
    slug: 'imperio-zafiro',
    name: 'Salón de Eventos Imperio Zafiro',
    shortName: 'Imperio Zafiro',
    tagline: 'Elegancia Imperial · Área Refrigerada y Jardín',
    description:
      'Salón de eventos de gran formato en Culiacán con amplia área refrigerada climatizada, candelabros de cristal y área libre de jardín para recepciones memorables.',
    address: 'Av. Eclipse #3135, Col. Agustina Ramírez, C.P. 80028',
    city: 'Culiacán, Sinaloa',
    phone: '+52 667 198 4514',
    whatsappUrl: 'https://wa.me/526671984514',
    instagramHandle: '@imperiozafiro',
    instagramUrl: 'https://www.instagram.com/imperiozafiro/',
    mapsUrl: 'https://maps.google.com/?q=Av.+Eclipse+3135+Agustina+Ramirez+Culiacan+Sinaloa',
    minCapacity: 100,
    maxCapacity: 500,
    areaType: 'Área Refrigerada + Jardín',
    themePrimary: '#d6b472',
    themeAccent: '#e6ca90',
    themeSurface: '#090a0e',
    logoUrl: '/assets/images/logos/imperio-original.png',
    heroImageUrl: '/assets/images/venues/imperio/imperio-04.jpg',
    features: [
      'Amplia área refrigerada climatizada',
      'Jardín libre para ceremonia o cóctel',
      'Candelabros de cristal e iluminación arquitectónica',
      'Servicio de facturación fiscal (CFDI)',
      'Estacionamiento privado y fácil acceso',
      'Montajes de etiqueta para 100–500 invitados'
    ]
  },
  {
    id: 2,
    slug: 'campestre-zafiro',
    name: 'Salón de Eventos Campestre Zafiro',
    shortName: 'Campestre Zafiro',
    tagline: 'Palapa Entelada & Jardín al Aire Libre',
    description:
      'Escenario campestre en Culiacán con palapa entelada, amplios jardines naturales y túnel floral protagonista ideal para bodas, bautizos, XV años y posadas.',
    address: 'Magisterio Nacional #3251, Col. Agustina Ramírez, C.P. 80028',
    city: 'Culiacán, Sinaloa',
    phone: '+52 667 198 4514',
    whatsappUrl: 'https://wa.me/526671984514',
    instagramHandle: '@campestrezafiro',
    instagramUrl: 'https://www.instagram.com/campestrezafiro/',
    mapsUrl: 'https://maps.google.com/?q=Magisterio+Nacional+3251+Agustina+Ramirez+Culiacan+Sinaloa',
    minCapacity: 30,
    maxCapacity: 200,
    areaType: 'Palapa Entelada + Jardín',
    themePrimary: '#153a9c',
    themeAccent: '#174536',
    themeSurface: '#f3f7fc',
    logoUrl: '/assets/images/logos/campestre-original.png',
    heroImageUrl: '/assets/images/venues/campestre/campestre-01.jpg',
    features: [
      'Palapa principal entelada con iluminación cálida',
      'Jardín natural y túnel floral fotogénico',
      'Ideal para bodas íntimas, bautizos y posadas',
      'Servicio de facturación fiscal (CFDI)',
      'Espacio flexible hasta 200 invitados',
      'Apartado accesible desde $1,500 MXN'
    ]
  },
  {
    id: 3,
    slug: 'piscina-zafiro',
    name: 'Piscina Zafiro',
    shortName: 'Piscina Zafiro',
    tagline: 'Alberca Privada, Terraza & Salón Refrigerado',
    description:
      'Ubicada dentro del complejo Imperio Zafiro, combina una alberca privada iluminada con terraza soleada y salón interior refrigerado para pool parties y celebraciones modernas.',
    address: 'Av. Eclipse #3135 (Dentro de Imperio Zafiro), Col. Agustina Ramírez, C.P. 80028',
    city: 'Culiacán, Sinaloa',
    phone: '+52 667 198 4514',
    whatsappUrl: 'https://wa.me/526671984514',
    instagramHandle: '@piscinazafiro',
    instagramUrl: 'https://www.instagram.com/piscinazafiro/',
    mapsUrl: 'https://maps.google.com/?q=Av.+Eclipse+3135+Agustina+Ramirez+Culiacan+Sinaloa',
    minCapacity: 30,
    maxCapacity: 120,
    areaType: 'Alberca + Salón Refrigerado',
    themePrimary: '#0284c7',
    themeAccent: '#0ea5e9',
    themeSurface: '#f2faff',
    logoUrl: '/assets/images/logos/piscina-original.png',
    heroImageUrl: '/assets/images/venues/piscina/piscina-03.jpg',
    features: [
      'Alberca privada con iluminación nocturna',
      'Salón interior climatizado con minisplit',
      'Terraza techada para convivencia de día o noche',
      'Servicio de facturación fiscal (CFDI)',
      'Dentro del complejo Imperio Zafiro',
      'Ideal para pool parties, cumpleaños y reuniones'
    ]
  }
];

export const FALLBACK_GALLERY: GalleryItem[] = [
  {
    id: 101,
    venueSlug: 'imperio-zafiro',
    venueName: 'Imperio Zafiro',
    title: 'Recepción Zafiro & Oro',
    caption: 'Montaje formal con mantelería de gala, plato base dorado y candelabros de cristal.',
    eventType: 'Gala',
    imageUrl: '/assets/images/venues/imperio/imperio-04.jpg',
    featured: true,
    displayOrder: 1
  },
  {
    id: 102,
    venueSlug: 'campestre-zafiro',
    venueName: 'Campestre Zafiro',
    title: 'Palapa Entelada de Día',
    caption: 'Ambiente luminoso al aire libre rodeado de jardines naturales y telas fluidas.',
    eventType: 'Social',
    imageUrl: '/assets/images/venues/campestre/campestre-01.jpg',
    featured: false,
    displayOrder: 2
  },
  {
    id: 103,
    venueSlug: 'piscina-zafiro',
    venueName: 'Piscina Zafiro',
    title: 'Alberca & Terraza de Día',
    caption: 'Espacio refrescante con alberca privada y terraza lista para tu pool party.',
    eventType: 'Pool Party',
    imageUrl: '/assets/images/venues/piscina/piscina-03.jpg',
    featured: false,
    displayOrder: 3
  },
  {
    id: 104,
    venueSlug: 'imperio-zafiro',
    venueName: 'Imperio Zafiro',
    title: 'Iluminación Nocturna Imperial',
    caption: 'Atmósfera envolvente con iluminación arquitectónica para bodas y XV años.',
    eventType: 'Boda',
    imageUrl: '/assets/images/venues/imperio/imperio-03.jpg',
    featured: false,
    displayOrder: 4
  },
  {
    id: 105,
    venueSlug: 'campestre-zafiro',
    venueName: 'Campestre Zafiro',
    title: 'Túnel Floral al Anochecer',
    caption: 'Sendero floral iluminado en azul zafiro bajo el cielo despejado de Culiacán.',
    eventType: 'Boda',
    imageUrl: '/assets/images/venues/campestre/campestre-06.jpg',
    featured: true,
    displayOrder: 5
  },
  {
    id: 106,
    venueSlug: 'piscina-zafiro',
    venueName: 'Piscina Zafiro',
    title: 'Noche de Luces junto al Agua',
    caption: 'Reflejos azules e iluminación cálida alrededor de la piscina privada.',
    eventType: 'Cumpleaños',
    imageUrl: '/assets/images/venues/piscina/piscina-04.jpg',
    featured: false,
    displayOrder: 6
  },
  {
    id: 107,
    venueSlug: 'imperio-zafiro',
    venueName: 'Imperio Zafiro',
    title: 'Salón Climatizado en Evento',
    caption: 'Amplio montaje para celebraciones de gran formato con servicio integral.',
    eventType: 'XV Años',
    imageUrl: '/assets/images/venues/imperio/imperio-05.jpg',
    featured: false,
    displayOrder: 7
  },
  {
    id: 108,
    venueSlug: 'campestre-zafiro',
    venueName: 'Campestre Zafiro',
    title: 'Jardín para Bautizos',
    caption: 'Escenario natural versátil para celebraciones familiares e íntimas.',
    eventType: 'Bautizo',
    imageUrl: '/assets/images/venues/campestre/campestre-02.jpg',
    featured: false,
    displayOrder: 8
  },
  {
    id: 109,
    venueSlug: 'piscina-zafiro',
    venueName: 'Piscina Zafiro',
    title: 'Terraza y Área Interior',
    caption: 'Combina el área exterior de alberca con comodidad climatizada en todo momento.',
    eventType: 'Reunión',
    imageUrl: '/assets/images/venues/piscina/piscina-02.jpg',
    featured: false,
    displayOrder: 9
  }
];
