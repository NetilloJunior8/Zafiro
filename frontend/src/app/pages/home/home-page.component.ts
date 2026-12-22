import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { ThemeService } from '../../services/theme.service';
import { FALLBACK_GALLERY, FALLBACK_VENUES } from '../../data/zafiro-fallback.data';
import { RevealDirective } from '../../directives/reveal.directive';
import { TiltGlowDirective } from '../../directives/tilt-glow.directive';
import { SplitRevealDirective } from '../../directives/split-reveal.directive';
import { EditorialCoverComponent } from '../../components/editorial-cover/editorial-cover.component';
import { ChapterOpenerComponent } from '../../components/chapter-opener/chapter-opener.component';
import { EditorialMarqueeComponent } from '../../components/editorial-marquee/editorial-marquee.component';
import { BrandSealComponent } from '../../components/brand-seal/brand-seal.component';
import { VenueMatcherComponent } from '../../components/venue-matcher/venue-matcher.component';
import { AvailabilityCalendarComponent } from '../../components/availability-calendar/availability-calendar.component';
import { InvitationStudioComponent } from '../../components/invitation-studio/invitation-studio.component';
import {
  AvailabilityCheck,
  BrandTheme,
  ChallengeResponse,
  EventPackage,
  GalleryItem,
  PackageAddon,
  QuoteResponse,
  Venue,
  VenueSlug
} from '../../models/zafiro.models';

interface EventMood {
  id: string;
  label: string;
  eventType: string;
  tagline: string;
  recommendedVenue: VenueSlug;
  defaultGuests: number;
  categoryKeywords: string[];
  addonKeywords: string[];
}

interface WeekendPill {
  iso: string;
  label: string;
  dayName: string;
  available: boolean;
}

interface FaqItem {
  q: string;
  a: string;
}

interface DecorShowcaseItem {
  id: string;
  title: string;
  venueSlug: VenueSlug;
  venueLabel: string;
  subtitle: string;
  imageUrl: string;
  swatches: string[];
  details: string[];
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    RevealDirective,
    TiltGlowDirective,
    SplitRevealDirective,
    EditorialCoverComponent,
    ChapterOpenerComponent,
    EditorialMarqueeComponent,
    BrandSealComponent,
    VenueMatcherComponent,
    AvailabilityCalendarComponent,
    InvitationStudioComponent
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  readonly themeService = inject(ThemeService);

  readonly loading = signal(true);
  readonly syncingLive = signal(true);
  readonly venues = signal<Venue[]>(FALLBACK_VENUES);
  readonly packages = signal<EventPackage[]>([]);
  readonly addons = signal<PackageAddon[]>([]);
  readonly gallery = signal<GalleryItem[]>(FALLBACK_GALLERY);

  // Día / Noche Sensorial Mode + 3-Curtain Photo Reels (100% pure photos, zero memes)
  readonly lightMode = signal<'dia' | 'noche'>('dia');
  readonly heroHover = signal<'none' | VenueSlug>('none');
  readonly mobileSpotlight = signal<VenueSlug>('imperio-zafiro');
  readonly imperioReelIdx = signal(0);
  readonly campestreReelIdx = signal(0);
  readonly piscinaReelIdx = signal(0);
  private mobileHeroTouchStartX = 0;
  private curtainRaf: number | null = null;
  private pendingCurtainTarget: HTMLElement | null = null;
  private pendingCurtainX = 50;
  private pendingCurtainY = 50;

  readonly imperioDayPhotos = [
    '/assets/images/venues/imperio/imperio-04.jpg',
    '/assets/images/venues/imperio/imperio-05.jpg'
  ];
  readonly imperioNightPhotos = [
    '/assets/images/venues/imperio/imperio-03.jpg',
    '/assets/images/venues/imperio/imperio-06.jpg'
  ];
  readonly campestreDayPhotos = [
    '/assets/images/venues/campestre/campestre-01.jpg',
    '/assets/images/venues/campestre/campestre-02.jpg',
    '/assets/images/venues/campestre/campestre-05.jpg'
  ];
  readonly campestreNightPhotos = [
    '/assets/images/venues/campestre/campestre-06.jpg',
    '/assets/images/venues/campestre/campestre-03.jpg'
  ];
  readonly piscinaDayPhotos = [
    '/assets/images/venues/piscina/piscina-03.jpg',
    '/assets/images/venues/piscina/piscina-02.jpg',
    '/assets/images/venues/piscina/piscina-01.jpg'
  ];
  readonly piscinaNightPhotos = [
    '/assets/images/venues/piscina/piscina-04.jpg',
    '/assets/images/venues/piscina/piscina-05.jpg',
    '/assets/images/venues/piscina/piscina-06.jpg'
  ];

  // Interactive Single-Stage Venue Dossier
  readonly activeDossierSlug = signal<VenueSlug>('imperio-zafiro');

  // Draggable Any-2-of-3 Split-Lens Comparator (10..90%)
  readonly lensPercent = signal(50);
  readonly leftLensVenue = signal<VenueSlug>('imperio-zafiro');
  readonly rightLensVenue = signal<VenueSlug>('piscina-zafiro');

  // Process Timeline & Curated FAQ
  readonly openFaqIndex = signal<number | null>(0);
  readonly processSteps = [
    {
      num: '01',
      title: 'Elige tu Escenario',
      desc: 'Compara Imperio Zafiro (climatizado, 100–500 pers.), Campestre Zafiro (palapa y jardín, hasta 200 pers.) y Piscina Zafiro (alberca privada + área refrigerada).'
    },
    {
      num: '02',
      title: 'Diseña tu Presupuesto',
      desc: 'Ajusta invitados, elige un paquete base y personaliza extras desde el Atelier con estimación instantánea y sin sorpresas.'
    },
    {
      num: '03',
      title: 'Visita Privada',
      desc: 'Agenda un recorrido por la sede de tu elección en Col. Agustina Ramírez directamente al WhatsApp (667) 198-45-14.'
    },
    {
      num: '04',
      title: 'Aparta tu Fecha',
      desc: 'Congela tu fecha con tu folio oficial desde $1,500 MXN (Campestre / Piscina) o $4,000 MXN (Imperio). Facturación CFDI disponible.'
    }
  ];

  readonly faqItems: FaqItem[] = [
    {
      q: '¿Cuál es la diferencia entre Imperio, Campestre y Piscina Zafiro?',
      a: 'Las 3 sedes son del mismo grupo en Col. Agustina Ramírez, Culiacán. Imperio Zafiro ofrece gran salón climatizado y jardín para 100 a 500 invitados; Campestre Zafiro brinda palapa entelada, jardín y túnel floral para hasta 200 personas; y Piscina Zafiro se encuentra dentro del complejo Imperio Zafiro combinando alberca privada, terraza soleada y salón interior refrigerado.'
    },
    {
      q: '¿Con cuánto dinero puedo apartar mi fecha?',
      a: 'En Campestre Zafiro puedes apartar desde $1,500 MXN (Especial 50) o $2,500 MXN (Posada Todo Incluido). En Imperio Zafiro desde $4,000 MXN o $5,000 MXN (Posada Todo Incluido). Para Piscina Zafiro cotizamos directo según fecha y duración.'
    },
    {
      q: '¿Emiten facturación fiscal (CFDI)?',
      a: 'Sí, nuestras 3 sedes cuentan con servicio de facturación fiscal (CFDI) sin costo adicional, ideal para posadas, reuniones y eventos empresariales.'
    },
    {
      q: '¿Puedo agendar una visita antes de apartar?',
      a: '¡Por supuesto! Escríbenos por WhatsApp al (667) 198-45-14 para coordinar una visita privada a Imperio, Campestre y Piscina Zafiro el mismo día.'
    },
    {
      q: '¿Se pueden agregar horas extra o decoración personalizada?',
      a: 'Sí. En el Atelier de Eventos puedes añadir horas extra, arco floral orgánico, iluminación arquitectónica Zafiro, pista iluminada, mesa de postres o cabina 360°. Además nos adaptamos a tu paleta y temática.'
    }
  ];

  // Smart Event Mood Selector
  readonly activeMoodId = signal<string | null>(null);
  readonly eventMoods: EventMood[] = [
    {
      id: 'boda',
      label: 'Boda de Ensueño',
      eventType: 'Boda',
      tagline: 'Candelabros, jardín y montaje nupcial',
      recommendedVenue: 'imperio-zafiro',
      defaultGuests: 220,
      categoryKeywords: ['bodas'],
      addonKeywords: ['arco floral', 'iluminación']
    },
    {
      id: 'xv',
      label: 'XV Años de Gala',
      eventType: 'XV Años',
      tagline: 'Pista iluminada y escenario protagonista',
      recommendedVenue: 'imperio-zafiro',
      defaultGuests: 200,
      categoryKeywords: ['xv'],
      addonKeywords: ['pista', 'cabina']
    },
    {
      id: 'poolparty',
      label: 'Pool Party & Alberca',
      eventType: 'Pool Party',
      tagline: 'Alberca privada + salón refrigerado',
      recommendedVenue: 'piscina-zafiro',
      defaultGuests: 60,
      categoryKeywords: ['pool party', 'cumpleaños'],
      addonKeywords: ['postres', 'hora extra']
    },
    {
      id: 'posada',
      label: 'Posada Todo Incluido',
      eventType: 'Posada',
      tagline: 'Comida, bebidas, cerveza y ambiente',
      recommendedVenue: 'campestre-zafiro',
      defaultGuests: 100,
      categoryKeywords: ['posada'],
      addonKeywords: ['hora extra']
    },
    {
      id: 'bautizo',
      label: 'Bautizo & Jardín',
      eventType: 'Bautizo',
      tagline: 'Celebración íntima bajo palapa natural',
      recommendedVenue: 'campestre-zafiro',
      defaultGuests: 50,
      categoryKeywords: ['íntimos', 'bautizos', 'sociales'],
      addonKeywords: ['postres']
    },
    {
      id: 'empresarial',
      label: 'Evento Empresarial',
      eventType: 'Evento Empresarial',
      tagline: 'Con facturación CFDI y servicio formal',
      recommendedVenue: 'imperio-zafiro',
      defaultGuests: 160,
      categoryKeywords: ['posadas', 'empresarial'],
      addonKeywords: ['facturación', 'meseros']
    }
  ];

  // Package & Gallery filters
  readonly selectedVenueFilter = signal<'all' | VenueSlug>('all');
  readonly selectedCategoryFilter = signal<string>('all');
  readonly galleryFilter = signal<'all' | VenueSlug>('all');

  // Interactive Cotizador + Rolling Counter
  readonly selectedPackage = signal<EventPackage | null>(null);
  readonly builderGuests = signal<number>(120);
  readonly selectedAddonIds = signal<number[]>([]);
  readonly displayedTotal = signal<number>(0);
  private animFrameId: number | null = null;

  // Touch-enabled Filmstrip Lightbox
  readonly lightboxIndex = signal<number | null>(null);
  private touchStartX = 0;

  // Availability checker + Quick Weekend Pills
  readonly availabilityVenue = signal<string>('imperio-zafiro');
  readonly availabilityDate = signal<string>(this.defaultFutureDate(21));
  readonly availabilityResult = signal<AvailabilityCheck | null>(null);
  readonly checkingAvailability = signal(false);
  readonly occupiedDatesSet = signal<Set<string>>(new Set());

  // Invisible Anti-Bot Proof-of-Work & Quote submission
  readonly challenge = signal<ChallengeResponse | null>(null);
  readonly powNonce = signal<string | null>(null);
  readonly submittingQuote = signal(false);
  readonly quoteError = signal<string | null>(null);
  readonly quoteSuccess = signal<QuoteResponse | null>(null);
  readonly summaryCopied = signal(false);

  // Interactive Décor & Mounting Showcase
  readonly activeDecorId = signal<string>('zafiro-oro');
  readonly decorStyles: DecorShowcaseItem[] = [
    {
      id: 'zafiro-oro',
      title: 'Zafiro & Oro Imperial',
      venueSlug: 'imperio-zafiro',
      venueLabel: 'Imperio Zafiro',
      subtitle: 'Elegancia clásica de etiqueta con contraste azul zafiro satinado y reflejos dorados.',
      imageUrl: '/assets/images/venues/imperio/imperio-04.jpg',
      swatches: ['#16338A', '#D4B06A', '#F8F5EE', '#0F172A'],
      details: [
        'Mantelería azul zafiro y negro de gala',
        'Plato base dorado labrado y copa de cristal tallado',
        'Sillas medallion blancas de diseño imperial',
        'Servilleta de tela satinada en tono real'
      ]
    },
    {
      id: 'tunel-floral',
      title: 'Túnel Floral & Jardín Zafiro',
      venueSlug: 'campestre-zafiro',
      venueLabel: 'Campestre Zafiro',
      subtitle: 'Sendero de flores abundantes iluminado en azul zafiro bajo el cielo abierto.',
      imageUrl: '/assets/images/venues/campestre/campestre-06.jpg',
      swatches: ['#2563EB', '#F3D1DA', '#1D4E3E', '#E4C788'],
      details: [
        'Arco monumental de flores en entrada principal',
        'Iluminación LED arquitectónica en azul zafiro',
        'Sendero de piedra natural hacia palapa entelada',
        'Ambiente fotogénico de día y de noche'
      ]
    },
    {
      id: 'ensueno-xv',
      title: 'Ensueño XV & Velas Flotantes',
      venueSlug: 'imperio-zafiro',
      venueLabel: 'Imperio Zafiro',
      subtitle: 'Cortinas de gasa blanca, mesa barroca dorada y arreglos pastel iluminados con veladoras.',
      imageUrl: '/assets/images/venues/imperio/imperio-06.jpg',
      swatches: ['#E598B2', '#8BB8D9', '#D4B06A', '#F7F4EC'],
      details: [
        'Ventanales drapeados en gasa blanca traslúcida',
        'Mesa de honor barroca dorada con cascada floral',
        'Cilindros luminosos y velas cálidas de ambiente',
        'Letrero neón personalizado y backdrop escenográfico'
      ]
    },
    {
      id: 'alberca-aqua',
      title: 'Alberca & Terraza Aqua',
      venueSlug: 'piscina-zafiro',
      venueLabel: 'Piscina Zafiro',
      subtitle: 'Ambiente refrescante con piscina de mosaico azul zafiro, sombrillas blancas y acceso al salón refrigerado.',
      imageUrl: '/assets/images/venues/piscina/piscina-02.jpg',
      swatches: ['#0284C7', '#0C4A6E', '#7DD3FC', '#FFFFFF'],
      details: [
        'Alberca privada con mosaico azul zafiro',
        'Terraza con sombrillas blancas y mesas vestidas',
        'Conexión directa al área interior refrigerada',
        'Ubicada dentro del complejo Imperio Zafiro'
      ]
    },
    {
      id: 'piscina-gala',
      title: 'Salón Refrigerado & Oro',
      venueSlug: 'piscina-zafiro',
      venueLabel: 'Piscina Zafiro',
      subtitle: 'Montaje formal de contraste negro, plato base dorado y servilleta roja dentro del salón climatizado.',
      imageUrl: '/assets/images/venues/piscina/piscina-04.jpg',
      swatches: ['#111827', '#D4B06A', '#B91C1C', '#FFFFFF'],
      details: [
        'Área climatizada con minisplit de alta capacidad',
        'Plato base dorado y copas de cristal texturizadas',
        'Mantelería negra de gala con acento rojo satinado',
        'Ideal para graduaciones, XV años y cenas privadas'
      ]
    },
    {
      id: 'gala-nocturna',
      title: 'Gala Nocturna & Escenario',
      venueSlug: 'imperio-zafiro',
      venueLabel: 'Imperio Zafiro',
      subtitle: 'Cortina de miles de luces cálidas desde el candelabro con montaje completo de espectáculo.',
      imageUrl: '/assets/images/venues/imperio/imperio-03.jpg',
      swatches: ['#8B1E2D', '#D4B06A', '#1B4332', '#F8F5EE'],
      details: [
        'Cascada luminosa suspendida de techo alto',
        'Escenario profesional para banda en vivo o DJ',
        'Centros de mesa festivos con velas y follaje',
        'Mantelería de temporada con plato base dorado'
      ]
    }
  ];

  readonly activeDecor = computed(
    () => this.decorStyles.find((d) => d.id === this.activeDecorId()) ?? this.decorStyles[0]
  );

  // Subtle Hero Fairy-Light Sparkles (pure CSS coordinates)
  readonly heroSparkles = [
    { top: '16%', left: '14%', delay: '0s', dur: '4.2s' },
    { top: '28%', left: '34%', delay: '1.1s', dur: '5.1s' },
    { top: '42%', left: '22%', delay: '2.3s', dur: '4.6s' },
    { top: '22%', left: '46%', delay: '0.6s', dur: '3.9s' },
    { top: '32%', left: '62%', delay: '1.7s', dur: '4.8s' },
    { top: '18%', left: '84%', delay: '2.8s', dur: '4.4s' },
    { top: '44%', left: '74%', delay: '0.9s', dur: '5.3s' },
    { top: '62%', left: '48%', delay: '1.5s', dur: '4.1s' }
  ];

  readonly marqueeItems = [
    'Imperio Zafiro · Área Refrigerada & Jardín',
    'Campestre Zafiro · Palapa & Túnel Floral',
    'Piscina Zafiro · Alberca & Salón Refrigerado',
    'Bodas & XV Años de Autor',
    'Pool Parties, Bautizos & Posadas',
    'Culiacán, Sinaloa · (667) 198-45-14',
    'Facturación CFDI Disponible'
  ];

  readonly eventTypes = [
    'Boda',
    'XV Años',
    'Pool Party',
    'Bautizo',
    'Cumpleaños',
    'Posada',
    'Graduación',
    'Revelación de Género',
    'Evento Empresarial'
  ];

  readonly minDate = this.todayIso();

  readonly quoteForm = this.fb.nonNullable.group({
    venueSlug: ['imperio-zafiro', [Validators.required]],
    clientName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(90)]],
    clientPhone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{8,22}$/)]],
    clientEmail: ['', [Validators.email]],
    eventType: ['Boda', [Validators.required]],
    eventDate: [this.defaultFutureDate(30), [Validators.required]],
    guestCount: [150, [Validators.required, Validators.min(15), Validators.max(500)]],
    notes: ['', [Validators.maxLength(500)]],
    website: ['']
  });

  readonly imperioVenue = computed(
    () => this.venues().find((v) => v.slug === 'imperio-zafiro') ?? null
  );

  readonly campestreVenue = computed(
    () => this.venues().find((v) => v.slug === 'campestre-zafiro') ?? null
  );

  readonly piscinaVenue = computed(
    () => this.venues().find((v) => v.slug === 'piscina-zafiro') ?? null
  );

  readonly activeMobileVenue = computed(() => {
    const slug = this.mobileSpotlight();
    if (slug === 'piscina-zafiro') return this.piscinaVenue();
    if (slug === 'campestre-zafiro') return this.campestreVenue();
    return this.imperioVenue();
  });

  readonly activeDossierVenue = computed(() => {
    const slug = this.activeDossierSlug();
    return this.venues().find((v) => v.slug === slug) ?? this.venues()[0] ?? null;
  });

  readonly dossierIndexLabel = computed(() => {
    const slug = this.activeDossierSlug();
    if (slug === 'campestre-zafiro') return '02 / 03';
    if (slug === 'piscina-zafiro') return '03 / 03';
    return '01 / 03';
  });

  readonly activeMobileStepIndex = computed(() => {
    const slug = this.mobileSpotlight();
    if (slug === 'campestre-zafiro') return 1;
    if (slug === 'piscina-zafiro') return 2;
    return 0;
  });

  readonly dossierPhotos = computed<GalleryItem[]>(() => {
    const slug = this.activeDossierSlug();
    return this.gallery().filter((g) => g.venueSlug === slug).slice(0, 3);
  });

  readonly imperioReelList = computed(() =>
    this.lightMode() === 'noche' ? this.imperioNightPhotos : this.imperioDayPhotos
  );

  readonly campestreReelList = computed(() =>
    this.lightMode() === 'noche' ? this.campestreNightPhotos : this.campestreDayPhotos
  );

  readonly piscinaReelList = computed(() =>
    this.lightMode() === 'noche' ? this.piscinaNightPhotos : this.piscinaDayPhotos
  );

  readonly activeImperioHeroPhoto = computed(() => {
    const list = this.imperioReelList();
    return list[this.imperioReelIdx() % list.length];
  });

  readonly activeCampestreHeroPhoto = computed(() => {
    const list = this.campestreReelList();
    return list[this.campestreReelIdx() % list.length];
  });

  readonly activePiscinaHeroPhoto = computed(() => {
    const list = this.piscinaReelList();
    return list[this.piscinaReelIdx() % list.length];
  });

  readonly comparatorLeftImg = computed(() => this.lensImageFor(this.leftLensVenue()));
  readonly comparatorRightImg = computed(() => this.lensImageFor(this.rightLensVenue()));

  readonly comparatorLeftLabel = computed(() => this.venueShortLabel(this.leftLensVenue()));
  readonly comparatorRightLabel = computed(() => this.venueShortLabel(this.rightLensVenue()));

  readonly categories = computed(() => {
    const unique = new Set(this.packages().map((p) => p.category));
    return ['all', ...Array.from(unique)];
  });

  readonly filteredPackages = computed(() => {
    const vFilter = this.selectedVenueFilter();
    const cFilter = this.selectedCategoryFilter();
    return this.packages().filter((p) => {
      const matchVenue = vFilter === 'all' || p.venueSlug === vFilter;
      const matchCat = cFilter === 'all' || p.category === cFilter;
      return matchVenue && matchCat;
    });
  });

  readonly filteredGallery = computed(() => {
    const filter = this.galleryFilter();
    const list = this.gallery();
    return filter === 'all' ? list : list.filter((g) => g.venueSlug === filter);
  });

  readonly activeLightboxItem = computed(() => {
    const idx = this.lightboxIndex();
    const list = this.filteredGallery();
    if (idx === null || idx < 0 || idx >= list.length) return null;
    return list[idx];
  });

  readonly builderVenue = computed(() => {
    const pkg = this.selectedPackage();
    if (pkg) {
      return this.venues().find((v) => v.slug === pkg.venueSlug) ?? null;
    }
    const slug = this.quoteForm.controls.venueSlug.value;
    return this.venues().find((v) => v.slug === slug) ?? this.venues()[0] ?? null;
  });

  readonly builderMinGuests = computed(() => {
    const pkg = this.selectedPackage();
    const venue = this.builderVenue();
    return pkg ? pkg.minGuests : (venue?.minCapacity ?? 30);
  });

  readonly builderMaxGuests = computed(() => {
    const venue = this.builderVenue();
    const pkg = this.selectedPackage();
    if (venue && pkg) return Math.min(venue.maxCapacity, Math.max(pkg.maxGuests, venue.maxCapacity));
    return venue?.maxCapacity ?? 500;
  });

  readonly selectedAddonsList = computed(() => {
    const ids = new Set(this.selectedAddonIds());
    return this.addons().filter((a) => ids.has(a.id));
  });

  readonly builderEstimatedTotal = computed(() => {
    const pkg = this.selectedPackage();
    const guests = this.builderGuests();
    let total = pkg ? pkg.basePrice : guests * 210;
    for (const addon of this.selectedAddonsList()) {
      total += addon.pricingType === 'PER_GUEST' ? addon.price * guests : addon.price;
    }
    return total;
  });

  readonly weekendQuickDates = computed<WeekendPill[]>(() => {
    const occupied = this.occupiedDatesSet();
    const pills: WeekendPill[] = [];
    const cursor = new Date();
    cursor.setDate(cursor.getDate() + 2);
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

    while (pills.length < 6) {
      const dow = cursor.getDay();
      if (dow === 5 || dow === 6) {
        const iso = cursor.toISOString().split('T')[0];
        pills.push({
          iso,
          dayName: dow === 5 ? 'Vie' : 'Sáb',
          label: `${cursor.getDate()} ${months[cursor.getMonth()]}`,
          available: !occupied.has(iso)
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return pills;
  });

  readonly builderWhatsAppUrl = computed(() => {
    const venue = this.builderVenue();
    const pkg = this.selectedPackage();
    const guests = this.builderGuests();
    const extras = this.selectedAddonsList().map((a) => a.name);
    const total = this.formatMxn(this.builderEstimatedTotal());

    const lines = [
      'Hola Grupo Zafiro, me gustaría cotizar mi evento:',
      `• Salón: ${venue ? venue.name : 'Por definir'}`,
      `• Paquete base: ${pkg ? pkg.name : 'Cotización personalizada'}`,
      `• Invitados estimados: ${guests}`,
      extras.length ? `• Extras: ${extras.join(', ')}` : '• Extras: Ninguno por ahora',
      `• Total estimado web: ${total} MXN`
    ];
    return `https://wa.me/526671984514?text=${encodeURIComponent(lines.join('\n'))}`;
  });

  constructor() {
    effect(() => {
      const target = this.builderEstimatedTotal();
      this.animateCounterTo(target);
    });
  }

  ngOnInit(): void {
    this.loadInitialData();
    this.refreshChallenge();
  }

  ngOnDestroy(): void {
    if (this.animFrameId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.animFrameId);
    }
    if (this.curtainRaf !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.curtainRaf);
    }
  }

  setLightMode(mode: 'dia' | 'noche'): void {
    this.lightMode.set(mode);
    this.imperioReelIdx.set(0);
    this.campestreReelIdx.set(0);
    this.piscinaReelIdx.set(0);
  }

  venueSealVariant(slug: string): 'imperio' | 'campestre' | 'piscina' {
    if (slug === 'piscina-zafiro') return 'piscina';
    if (slug === 'campestre-zafiro') return 'campestre';
    return 'imperio';
  }

  venueShortLabel(slug: VenueSlug): string {
    if (slug === 'piscina-zafiro') return 'Piscina Zafiro';
    if (slug === 'campestre-zafiro') return 'Campestre Zafiro';
    return 'Imperio Zafiro';
  }

  lensImageFor(slug: VenueSlug): string {
    const isNight = this.lightMode() === 'noche';
    if (slug === 'piscina-zafiro') {
      return isNight
        ? '/assets/images/venues/piscina/piscina-04.jpg'
        : '/assets/images/venues/piscina/piscina-02.jpg';
    }
    if (slug === 'campestre-zafiro') {
      return isNight
        ? '/assets/images/venues/campestre/campestre-06.jpg'
        : '/assets/images/venues/campestre/campestre-01.jpg';
    }
    return isNight
      ? '/assets/images/venues/imperio/imperio-03.jpg'
      : '/assets/images/venues/imperio/imperio-04.jpg';
  }

  heroPhotoForSlug(slug: string): string {
    if (slug === 'piscina-zafiro') return this.activePiscinaHeroPhoto();
    if (slug === 'campestre-zafiro') return this.activeCampestreHeroPhoto();
    return this.activeImperioHeroPhoto();
  }

  setDossierVenue(slug: VenueSlug): void {
    this.activeDossierSlug.set(slug);
    this.themeService.setTheme(slug);
  }

  openLightboxForItem(item: GalleryItem): void {
    this.galleryFilter.set('all');
    const idx = this.gallery().findIndex((g) => g.id === item.id);
    if (idx >= 0) {
      this.openLightbox(idx);
    }
  }

  onLeftLensChange(event: Event): void {
    this.leftLensVenue.set((event.target as HTMLSelectElement).value as VenueSlug);
  }

  onRightLensChange(event: Event): void {
    this.rightLensVenue.set((event.target as HTMLSelectElement).value as VenueSlug);
  }

  toggleFaq(idx: number): void {
    this.openFaqIndex.update((cur) => (cur === idx ? null : idx));
  }

  setLensPair(left: VenueSlug, right: VenueSlug): void {
    this.leftLensVenue.set(left);
    this.rightLensVenue.set(right);
  }

  isLensPair(left: VenueSlug, right: VenueSlug): boolean {
    return this.leftLensVenue() === left && this.rightLensVenue() === right;
  }

  onMobileHeroTouchStart(event: TouchEvent): void {
    this.mobileHeroTouchStartX = event.changedTouches[0]?.clientX ?? 0;
  }

  onMobileHeroTouchEnd(event: TouchEvent): void {
    const endX = event.changedTouches[0]?.clientX ?? 0;
    const delta = endX - this.mobileHeroTouchStartX;
    if (Math.abs(delta) < 42) return;
    const order: VenueSlug[] = ['imperio-zafiro', 'campestre-zafiro', 'piscina-zafiro'];
    const idx = order.indexOf(this.mobileSpotlight());
    const nextIdx = delta < 0 ? (idx + 1) % order.length : (idx - 1 + order.length) % order.length;
    this.setMobileSpotlight(order[nextIdx]);
  }

  checkVenueDate(slug: string): void {
    this.availabilityVenue.set(slug);
    this.quoteForm.patchValue({ venueSlug: slug });
    this.checkAvailability();
    this.loadMonthOccupiedDates();
    this.scrollTo('contacto');
  }

  private loadInitialData(): void {
    this.loading.set(true);
    this.syncingLive.set(true);
    forkJoin({
      venues: this.api.getVenues(),
      packages: this.api.getPackages(),
      addons: this.api.getAddons(),
      gallery: this.api.getGallery()
    }).subscribe({
      next: ({ venues, packages, addons, gallery }) => {
        if (venues.length) this.venues.set(venues);
        this.packages.set(packages);
        this.addons.set(addons);
        if (gallery.length) this.gallery.set(gallery);
        const featured = packages.find((p) => p.highlighted) ?? packages[0] ?? null;
        if (featured) {
          this.selectPackageForBuilder(featured, false, false);
        }
        this.loading.set(false);
        this.syncingLive.set(false);
        this.checkAvailability();
        this.loadMonthOccupiedDates();
      },
      error: () => {
        this.loading.set(false);
        this.syncingLive.set(false);
      }
    });
  }

  onCurtainMouseMove(event: MouseEvent): void {
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.pendingCurtainTarget = el;
    this.pendingCurtainX = ((event.clientX - rect.left) / rect.width) * 100;
    this.pendingCurtainY = ((event.clientY - rect.top) / rect.height) * 100;
    if (this.curtainRaf !== null) return;
    this.curtainRaf = requestAnimationFrame(() => {
      this.curtainRaf = null;
      if (!this.pendingCurtainTarget) return;
      this.pendingCurtainTarget.style.setProperty('--mx', `${this.pendingCurtainX.toFixed(1)}%`);
      this.pendingCurtainTarget.style.setProperty('--my', `${this.pendingCurtainY.toFixed(1)}%`);
    });
  }

  onLensInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(val)) {
      this.lensPercent.set(val);
    }
  }

  selectEventMood(mood: EventMood): void {
    this.activeMoodId.set(mood.id);
    this.quoteForm.patchValue({
      eventType: mood.eventType,
      venueSlug: mood.recommendedVenue,
      guestCount: mood.defaultGuests
    });

    const match = this.packages().find(
      (p) =>
        p.venueSlug === mood.recommendedVenue &&
        mood.categoryKeywords.some((kw) => p.category.toLowerCase().includes(kw))
    ) ?? this.packages().find((p) => p.venueSlug === mood.recommendedVenue);

    if (match) {
      this.selectPackageForBuilder(match, false, true);
      this.builderGuests.set(Math.max(match.minGuests, Math.min(match.maxGuests, mood.defaultGuests)));
    }

    const matchingAddonIds = this.addons()
      .filter((a) => mood.addonKeywords.some((kw) => a.name.toLowerCase().includes(kw)))
      .map((a) => a.id);
    this.selectedAddonIds.set(matchingAddonIds);
  }

  isMoodRecommended(pkg: EventPackage): boolean {
    const moodId = this.activeMoodId();
    if (!moodId) return false;
    const mood = this.eventMoods.find((m) => m.id === moodId);
    if (!mood) return false;
    return (
      pkg.venueSlug === mood.recommendedVenue &&
      mood.categoryKeywords.some((kw) => pkg.category.toLowerCase().includes(kw))
    );
  }

  setMobileSpotlight(slug: VenueSlug): void {
    this.mobileSpotlight.set(slug);
    this.themeService.setTheme(slug);
  }

  exploreVenue(slug: string): void {
    const valid: VenueSlug =
      slug === 'piscina-zafiro'
        ? 'piscina-zafiro'
        : slug === 'campestre-zafiro'
          ? 'campestre-zafiro'
          : 'imperio-zafiro';
    this.themeService.setTheme(valid as BrandTheme);
    this.selectedVenueFilter.set(valid);
    this.galleryFilter.set(valid);
    this.quoteForm.patchValue({ venueSlug: valid });
    this.availabilityVenue.set(valid);
    this.checkAvailability();
    this.loadMonthOccupiedDates();
    this.scrollTo('paquetes');
  }

  filterByVenue(filter: 'all' | VenueSlug): void {
    this.selectedVenueFilter.set(filter);
    this.themeService.setTheme(filter === 'all' ? 'grupo' : filter);
  }

  selectPackageForBuilder(pkg: EventPackage, scroll = true, applyTheme = true): void {
    this.selectedPackage.set(pkg);
    const midGuests = Math.round((pkg.minGuests + pkg.maxGuests) / 2);
    this.builderGuests.set(midGuests);
    this.quoteForm.patchValue({
      venueSlug: pkg.venueSlug,
      guestCount: midGuests
    });
    if (applyTheme) {
      const theme: BrandTheme =
        pkg.venueSlug === 'piscina-zafiro'
          ? 'piscina-zafiro'
          : pkg.venueSlug === 'campestre-zafiro'
            ? 'campestre-zafiro'
            : 'imperio-zafiro';
      this.themeService.setTheme(theme);
    }
    if (scroll) {
      this.scrollTo('cotizador');
    }
  }

  updateBuilderGuests(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(val)) {
      this.builderGuests.set(val);
      this.quoteForm.patchValue({ guestCount: val });
    }
  }

  toggleAddon(id: number): void {
    this.selectedAddonIds.update((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
  }

  isAddonSelected(id: number): boolean {
    return this.selectedAddonIds().includes(id);
  }

  proceedToQuoteForm(): void {
    const venue = this.builderVenue();
    if (venue) {
      this.quoteForm.patchValue({
        venueSlug: venue.slug,
        guestCount: this.builderGuests()
      });
      this.availabilityVenue.set(venue.slug);
    }
    this.scrollTo('contacto');
  }

  openLightbox(index: number): void {
    this.lightboxIndex.set(index);
  }

  closeLightbox(): void {
    this.lightboxIndex.set(null);
  }

  nextLightbox(): void {
    const list = this.filteredGallery();
    const idx = this.lightboxIndex();
    if (idx !== null && list.length > 0) {
      this.lightboxIndex.set((idx + 1) % list.length);
    }
  }

  prevLightbox(): void {
    const list = this.filteredGallery();
    const idx = this.lightboxIndex();
    if (idx !== null && list.length > 0) {
      this.lightboxIndex.set((idx - 1 + list.length) % list.length);
    }
  }

  quoteFromLightbox(item: GalleryItem): void {
    const mappedType = this.eventTypes.find((t) =>
      t.toLowerCase().includes(item.eventType.toLowerCase())
    ) ?? 'Boda';
    this.quoteForm.patchValue({
      venueSlug: item.venueSlug,
      eventType: mappedType,
      notes: `Me encantó el montaje de referencia: "${item.title}".`
    });
    this.availabilityVenue.set(item.venueSlug);
    this.closeLightbox();
    this.scrollTo('contacto');
  }

  onLightboxTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0]?.clientX ?? 0;
  }

  onLightboxTouchEnd(event: TouchEvent): void {
    const endX = event.changedTouches[0]?.clientX ?? 0;
    const delta = endX - this.touchStartX;
    if (Math.abs(delta) > 45) {
      if (delta < 0) this.nextLightbox();
      else this.prevLightbox();
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (this.lightboxIndex() === null) return;
    if (event.key === 'Escape') this.closeLightbox();
    if (event.key === 'ArrowRight') this.nextLightbox();
    if (event.key === 'ArrowLeft') this.prevLightbox();
  }

  onAvailabilityVenueChange(event: Event): void {
    const slug = (event.target as HTMLSelectElement).value;
    this.availabilityVenue.set(slug);
    this.quoteForm.patchValue({ venueSlug: slug });
    this.checkAvailability();
    this.loadMonthOccupiedDates();
  }

  onAvailabilityDateChange(event: Event): void {
    const date = (event.target as HTMLInputElement).value;
    this.availabilityDate.set(date);
    this.quoteForm.patchValue({ eventDate: date });
    this.checkAvailability();
  }

  pickWeekendDate(iso: string): void {
    this.availabilityDate.set(iso);
    this.quoteForm.patchValue({ eventDate: iso });
    this.checkAvailability();
  }

  loadMonthOccupiedDates(): void {
    const slug = this.availabilityVenue();
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    forkJoin([
      this.api.getMonthAvailability(slug, now.getFullYear(), now.getMonth() + 1),
      this.api.getMonthAvailability(slug, nextMonth.getFullYear(), nextMonth.getMonth() + 1)
    ]).subscribe({
      next: ([m1, m2]) => {
        this.occupiedDatesSet.set(new Set([...m1.occupiedDates, ...m2.occupiedDates]));
      }
    });
  }

  checkAvailability(): void {
    const slug = this.availabilityVenue();
    const date = this.availabilityDate();
    if (!slug || !date) return;
    this.checkingAvailability.set(true);
    this.api.checkAvailability(slug, date).subscribe({
      next: (res) => {
        this.availabilityResult.set(res);
        this.checkingAvailability.set(false);
      },
      error: () => {
        this.checkingAvailability.set(false);
      }
    });
  }

  refreshChallenge(): void {
    this.powNonce.set(null);
    this.api.getSecurityChallenge().subscribe({
      next: async (res) => {
        this.challenge.set(res);
        const solved = await this.solveProofOfWork(res.powSalt, res.powDifficulty);
        this.powNonce.set(solved);
      }
    });
  }

  async submitQuote(): Promise<void> {
    this.quoteError.set(null);
    if (this.quoteForm.invalid) {
      this.quoteForm.markAllAsTouched();
      this.quoteError.set('Por favor completa tu nombre, teléfono, fecha e invitados.');
      return;
    }

    const ch = this.challenge();
    if (!ch) {
      this.refreshChallenge();
      this.quoteError.set('Preparando sesión segura, intenta de nuevo en un instante.');
      return;
    }

    this.submittingQuote.set(true);
    let nonce = this.powNonce();
    if (!nonce) {
      nonce = await this.solveProofOfWork(ch.powSalt, ch.powDifficulty);
      this.powNonce.set(nonce);
    }

    const raw = this.quoteForm.getRawValue();
    this.api
      .submitQuote({
        venueSlug: raw.venueSlug,
        packageId: this.selectedPackage()?.venueSlug === raw.venueSlug ? this.selectedPackage()!.id : null,
        clientName: raw.clientName.trim(),
        clientPhone: raw.clientPhone.trim(),
        clientEmail: raw.clientEmail.trim() || undefined,
        eventType: raw.eventType,
        eventDate: raw.eventDate,
        guestCount: Number(raw.guestCount),
        addonIds: this.selectedAddonIds(),
        notes: raw.notes.trim() || undefined,
        website: raw.website,
        challengeToken: ch.challengeToken,
        powNonce: nonce
      })
      .subscribe({
        next: (res) => {
          this.quoteSuccess.set(res);
          this.submittingQuote.set(false);
          this.refreshChallenge();
        },
        error: (err) => {
          const msg = err?.error?.message || 'No fue posible registrar la cotización. Intenta de nuevo.';
          this.quoteError.set(msg);
          this.submittingQuote.set(false);
          this.refreshChallenge();
        }
      });
  }

  resetQuoteSuccess(): void {
    this.quoteSuccess.set(null);
    this.refreshChallenge();
  }

  copyEstimateSummary(): void {
    const venue = this.builderVenue();
    const pkg = this.selectedPackage();
    const extras = this.selectedAddonsList().map((a) => a.name);
    const lines = [
      'Resumen de Cotización — Grupo Zafiro (Culiacán)',
      `Salón: ${venue ? venue.name : 'Por definir'}`,
      `Paquete: ${pkg ? pkg.name : 'Personalizado'}`,
      `Invitados: ${this.builderGuests()}`,
      `Extras: ${extras.length ? extras.join(', ') : 'Ninguno'}`,
      `Total estimado: ${this.formatMxn(this.builderEstimatedTotal())} MXN`,
      'WhatsApp oficial: +52 667 198 4514'
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(lines).then(() => {
        this.summaryCopied.set(true);
        setTimeout(() => this.summaryCopied.set(false), 2400);
      });
    }
  }

  printSummary(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  applyDecorToQuote(decor: DecorShowcaseItem): void {
    this.themeService.setTheme(decor.venueSlug);
    const matchingPkg = this.packages().find((p) => p.venueSlug === decor.venueSlug);
    if (matchingPkg) {
      this.selectedPackage.set(matchingPkg);
    }
    this.quoteForm.patchValue({
      venueSlug: decor.venueSlug,
      notes: `Estilo de decoración deseado: ${decor.title} (${decor.venueLabel}).`
    });
    this.availabilityVenue.set(decor.venueSlug);
    this.checkAvailability();
    this.scrollTo('cotizador');
  }

  formatMxn(value: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format(value);
  }

  scrollTo(elementId: string): void {
    if (typeof document !== 'undefined') {
      document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private animateCounterTo(target: number): void {
    if (typeof requestAnimationFrame === 'undefined') {
      this.displayedTotal.set(target);
      return;
    }
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    const start = this.displayedTotal();
    if (start === target) return;
    const duration = 300;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.displayedTotal.set(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        this.animFrameId = requestAnimationFrame(step);
      } else {
        this.displayedTotal.set(target);
        this.animFrameId = null;
      }
    };
    this.animFrameId = requestAnimationFrame(step);
  }

  private async solveProofOfWork(salt: string, difficulty: number): Promise<string> {
    const encoder = new TextEncoder();
    const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
    let counter = 0;

    while (counter < 250000) {
      const candidate = counter.toString(36);
      const input = `${salt}:${candidate}`;
      const hashBytes = subtle
        ? new Uint8Array(await subtle.digest('SHA-256', encoder.encode(input)))
        : this.sha256Fallback(encoder.encode(input));

      if (this.hasLeadingZeroBits(hashBytes, difficulty)) {
        return candidate;
      }
      counter++;
      if (counter % 600 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    return '0';
  }

  private hasLeadingZeroBits(bytes: Uint8Array, required: number): boolean {
    let bits = 0;
    for (const b of bytes) {
      if (b === 0) {
        bits += 8;
      } else {
        bits += Math.clz32(b) - 24;
        break;
      }
      if (bits >= required) return true;
    }
    return bits >= required;
  }

  private sha256Fallback(data: Uint8Array): Uint8Array {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = data.length;
    const paddedLen = Math.ceil((len + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(data);
    padded[len] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 4, len * 8, false);
    const w = new Int32Array(64);
    for (let i = 0; i < paddedLen; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = view.getInt32(i + j * 4, false);
      for (let j = 16; j < 64; j++) {
        const s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3);
        const s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let j = 0; j < 64; j++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[j] + w[j]) | 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outView.setInt32(i * 4, H[i], false);
    return out;
  }

  private todayIso(): string {
    return new Date().toISOString().split('T')[0];
  }

  private defaultFutureDate(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
}
