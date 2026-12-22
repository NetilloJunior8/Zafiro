package com.grupozafiro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.grupozafiro.entity.*;
import com.grupozafiro.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Set<String> DEPRECATED_MEME_URLS = Set.of(
            "/assets/images/venues/imperio/imperio-01.jpg",
            "/assets/images/venues/imperio/imperio-02.jpg"
    );

    private static final Set<String> LEGACY_LOGO_URLS = Set.of(
            "/assets/images/logos/imperio-zafiro-logo.png",
            "/assets/images/logos/campestre-zafiro-logo.png"
    );

    private final VenueRepository venueRepository;
    private final EventPackageRepository packageRepository;
    private final PackageAddonRepository addonRepository;
    private final GalleryItemRepository galleryRepository;
    private final BookedDateRepository bookedDateRepository;
    private final AdminUserRepository adminUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbcTemplate;
    private final String defaultAdminEmail;
    private final String defaultAdminPassword;
    private final String janiAdminEmail;
    private final String janiAdminPassword;
    private final String datasourceUrl;

    public DataInitializer(
            VenueRepository venueRepository,
            EventPackageRepository packageRepository,
            PackageAddonRepository addonRepository,
            GalleryItemRepository galleryRepository,
            BookedDateRepository bookedDateRepository,
            AdminUserRepository adminUserRepository,
            PasswordEncoder passwordEncoder,
            ObjectMapper objectMapper,
            JdbcTemplate jdbcTemplate,
            @Value("${zafiro.admin.default-email:admin@grupozafiro.mx}") String defaultAdminEmail,
            @Value("${zafiro.admin.default-password}") String defaultAdminPassword,
            @Value("${zafiro.admin.jani-email:jani@grupozafiro.mx}") String janiAdminEmail,
            @Value("${zafiro.admin.jani-password:JaniZafiro2026!}") String janiAdminPassword,
            @Value("${spring.datasource.url:}") String datasourceUrl
    ) {
        this.venueRepository = venueRepository;
        this.packageRepository = packageRepository;
        this.addonRepository = addonRepository;
        this.galleryRepository = galleryRepository;
        this.bookedDateRepository = bookedDateRepository;
        this.adminUserRepository = adminUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
        this.jdbcTemplate = jdbcTemplate;
        this.defaultAdminEmail = defaultAdminEmail.trim().toLowerCase(Locale.ROOT);
        this.defaultAdminPassword = defaultAdminPassword;
        this.janiAdminEmail = janiAdminEmail.trim().toLowerCase(Locale.ROOT);
        this.janiAdminPassword = janiAdminPassword;
        this.datasourceUrl = datasourceUrl == null ? "" : datasourceUrl;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        ensureSqliteAdminEmailColumn();
        seedAdminUser();
        seedJaniAdminUser();

        if (venueRepository.count() > 0) {
            migrateExistingMediaCleanly();
            ensurePiscinaVenueExists();
            return;
        }

        Venue imperio = createVenue(
                "imperio-zafiro",
                "Salón de Eventos Imperio Zafiro",
                "Imperio Zafiro",
                "Elegancia Imperial · Área Refrigerada y Jardín",
                "Salón de eventos de gran formato en Culiacán con amplia área refrigerada climatizada, candelabros de cristal y área libre de jardín para recepciones memorables.",
                "Av. Eclipse #3135, Col. Agustina Ramírez, C.P. 80028",
                "Culiacán, Sinaloa",
                "(667) 198-45-14",
                "https://wa.me/526671984514",
                "@imperiozafiro",
                "https://www.instagram.com/imperiozafiro/",
                "https://maps.google.com/?q=Av+Eclipse+3135+Agustina+Ramirez+Culiacan+Sinaloa",
                100,
                500,
                "Área Refrigerada y Jardín",
                "#0F172A",
                "#D4B06A",
                "#0B0C10",
                "/assets/images/logos/imperio-original.png",
                "/assets/images/venues/imperio/imperio-04.jpg",
                List.of(
                        "Capacidad de 100 hasta 500 personas",
                        "Área refrigerada de gran formato",
                        "Área libre de jardín para ceremonia o cóctel",
                        "Candelabros de cristal, cortina de luz e iluminación cálida",
                        "Servicio de facturación disponible",
                        "Ideal para Bodas, XV Años, Graduaciones y Posadas"
                )
        );

        Venue campestre = createVenue(
                "campestre-zafiro",
                "Salón de Eventos Campestre Zafiro",
                "Campestre Zafiro",
                "Donde la elegancia se encuentra con la naturaleza",
                "Encantador salón campestre al aire libre en Culiacán rodeado de jardín, palapa techada con entelado artesanal y túnel floral iluminado en azul zafiro.",
                "Magisterio Nacional #3251, Col. Agustina Ramírez, C.P. 80028",
                "Culiacán, Sinaloa",
                "(667) 198-45-14",
                "https://wa.me/526671984514",
                "@campestrezafiro",
                "https://www.instagram.com/campestrezafiro/",
                "https://maps.app.goo.gl/Pe4cm2bLvDQa6ik3A?g_st=ic",
                30,
                200,
                "Área Campestre y Palapa",
                "#16338A",
                "#1D4E3E",
                "#EFF4FB",
                "/assets/images/logos/campestre-original.png",
                "/assets/images/venues/campestre/campestre-01.jpg",
                List.of(
                        "Capacidad máxima de hasta 200 personas",
                        "Palapa techada con entelado elegante y candelabro",
                        "Amplio jardín natural y arco floral iluminado de noche",
                        "Paquetes flexibles desde 50 invitados",
                        "Servicio de facturación disponible",
                        "Ideal para XV Años, Bodas, Bautizos y Revelación de Género"
                )
        );

        imperio = venueRepository.save(imperio);
        campestre = venueRepository.save(campestre);

        // 4 Imperio Zafiro Packages
        packageRepository.saveAll(List.of(
                createPackage(imperio, "Imperio Esencial", "imperio-esencial", "Sociales & Bautizos", "Ejemplo Personalizable",
                        "Referencia editable: área refrigerada con mobiliario de gala.",
                        26500.0, 4000.0, 100, 150, 5,
                        List.of(
                                "Renta de área refrigerada por 5 horas",
                                "Mesas y sillas vestidas para 100 a 150 invitados",
                                "Mantelería fina y cristalería básica",
                                "Iluminación ambiental en salón y jardín",
                                "Acceso a área de jardín para recepción o fotos",
                                "Servicio de facturación disponible"
                        ), false, 1),
                createPackage(imperio, "Imperio Posada Todo Incluido", "imperio-posada-todo-incluido", "Posadas & Empresariales", "Tarifa Publicada IG",
                        "Paquete real publicado en @imperiozafiro TODO INCLUIDO.",
                        39900.0, 5000.0, 150, 250, 5,
                        List.of(
                                "Servicio completo de comida para tus invitados",
                                "Bebidas y cerveza incluidas durante el evento",
                                "Decoración elegante de mesas y mantelería",
                                "Cristalería completa y servicio de mesa",
                                "Área refrigerada con acceso a jardín por 5 horas",
                                "Aparta tu fecha desde $5,000 MXN · Facturación disponible"
                        ), true, 2),
                createPackage(imperio, "Imperio Gala Diamante", "imperio-gala-diamante", "Bodas & XV Años", "Ejemplo Personalizable",
                        "Referencia editable: salón refrigerado y jardín para grandes noches.",
                        58900.0, 8000.0, 200, 350, 6,
                        List.of(
                                "6 horas de evento en Área Refrigerada + Jardín",
                                "Banquete formal a 2 tiempos con guarnición",
                                "Mesa de honor con arreglo floral protagonista",
                                "Centros de mesa florales y velas ambientales",
                                "Cristalería de lujo, plato base y servilleta de tela",
                                "Capitán de meseros, staff y coordinación integral"
                        ), true, 3),
                createPackage(imperio, "Gran Imperio Zafiro", "gran-imperio-zafiro", "Gran Formato", "Ejemplo Personalizable",
                        "Referencia editable: máxima capacidad de 350 hasta 500 personas.",
                        84500.0, 12000.0, 350, 500, 7,
                        List.of(
                                "Salón completo y jardín exclusivo hasta para 500 invitados",
                                "7 horas continuas de celebración",
                                "Banquete gourmet y barra de coctelería/bebidas",
                                "Pista iluminada, escenario y audio profesional",
                                "Iluminación arquitectónica Zafiro personalizada",
                                "Seguridad privada, recepción y facturación fiscal"
                        ), false, 4)
        ));

        // 4 Campestre Zafiro Packages
        packageRepository.saveAll(List.of(
                createPackage(campestre, "Campestre Especial 50", "campestre-especial-50", "Íntimos & Bautizos", "Tarifa Publicada IG",
                        "Promoción real publicada en @campestrezafiro para 50 personas.",
                        6790.0, 1500.0, 30, 50, 5,
                        List.of(
                                "Área campestre exclusiva con palapa techada por 5 horas",
                                "Mobiliario para hasta 50 personas",
                                "Plato base incluido sin costo adicional",
                                "Copa de cristal incluida para tu evento",
                                "Servilleta de tela y montaje elegante",
                                "Servicio de facturación disponible"
                        ), true, 1),
                createPackage(campestre, "Campestre Posada & Fiesta", "campestre-posada-fiesta", "Posadas & Cumpleaños", "Tarifa Publicada IG",
                        "Paquete real publicado en @campestrezafiro con comida, bebidas e inflable.",
                        17900.0, 2500.0, 80, 120, 5,
                        List.of(
                                "Servicio de comida completo para tus invitados",
                                "Bebidas y cerveza incluidas",
                                "Centros de mesa, mantelería y cristalería",
                                "Vaso con popote personalizado de recuerdo",
                                "Inflable temático / navideño en área de jardín",
                                "Aparta desde $2,500 MXN · Facturación disponible"
                        ), true, 2),
                createPackage(campestre, "Campestre Jardín Boutique", "campestre-jardin-boutique", "Bodas & XV Años", "Ejemplo Personalizable",
                        "Referencia editable bajo entelado blanco con arco floral iluminado.",
                        24900.0, 4000.0, 100, 150, 6,
                        List.of(
                                "6 horas en área campestre con palapa y jardín",
                                "Arco floral de bienvenida en jardín",
                                "Montaje campestre con sillas doradas y mesas vestidas",
                                "Cristalería completa y decoración con luces cálidas",
                                "Personal de apoyo y meseros durante todo el evento",
                                "Estacionamiento y facturación disponible"
                        ), false, 3),
                createPackage(campestre, "Campestre Zafiro Gala", "campestre-zafiro-gala", "Bodas & XV Años", "Ejemplo Personalizable",
                        "Referencia editable: jardín y palapa hasta 200 invitados.",
                        34900.0, 5500.0, 150, 200, 6,
                        List.of(
                                "Capacidad máxima de 200 personas en jardín y palapa",
                                "Banquete de gala y servicio de bebidas",
                                "Decoración floral en entrada, palapa y mesa principal",
                                "Iluminación cálida nocturna sobre jardín y arcos",
                                "Audio ambiental + DJ y pista de baile",
                                "Coordinación completa de inicio a fin"
                        ), false, 4)
        ));

        // 8 Customizable Add-ons
        addonRepository.saveAll(List.of(
                createAddon(null, "Hora extra de evento", "Extiende la música, servicio y estancia en salón o jardín.", 3200.0, "FLAT", "Tiempo"),
                createAddon(null, "Arco floral orgánico de bienvenida", "Arco monumental de flores en entrada o jardín para fotos inolvidables.", 4500.0, "FLAT", "Decoración"),
                createAddon(null, "Iluminación arquitectónica Zafiro", "Baño de luz LED en tonos zafiro, cálido o blanco en palapa y columnas.", 3800.0, "FLAT", "Producción"),
                createAddon(null, "Mesa de postres y snacks gourmet", "Estación decorada con botanas preparadas, dulces y fuente de chamoy/chocolate.", 65.0, "PER_GUEST", "Gastronomía"),
                createAddon(null, "Servicio de meseros y capitán", "Equipo uniformado dedicado para atención continua por mesa.", 2800.0, "FLAT", "Servicio"),
                createAddon(null, "Pista de baile iluminada", "Pista acrílica con iluminación sincronizada para vals y fiesta.", 6500.0, "FLAT", "Producción"),
                createAddon(null, "Cabina 360° / Photo Booth", "Video 360° ilimitado con props y descarga instantánea para invitados.", 4200.0, "FLAT", "Entretenimiento"),
                createAddon(null, "Facturación fiscal (CFDI)", "Emisión de factura fiscal oficial para empresas o eventos corporativos.", 0.0, "FLAT", "Administrativo")
        ));

        // 10 Pure Editorial Real Venue Photos (Imperio & Campestre)
        galleryRepository.saveAll(List.of(
                createGallery(imperio, "Montaje Zafiro & Oro Imperial", "Salón refrigerado vestido en mantelería azul zafiro, platos base dorados y sillas medallion blancas.", "Boda", "/assets/images/venues/imperio/imperio-04.jpg", true, 1),
                createGallery(imperio, "Noche de Gala & Candelabro", "Cortina luminosa de cristal, escenario profesional para banda en vivo y mesas de etiqueta.", "Posada", "/assets/images/venues/imperio/imperio-03.jpg", true, 2),
                createGallery(imperio, "Mesa de Honor con Velas", "Escenario romántico frente a ventanales con flores pastel, letrero neón y veladoras cálidas.", "XV Años", "/assets/images/venues/imperio/imperio-06.jpg", false, 3),
                createGallery(imperio, "Altar Floral de Gran Formato", "Montaje de bienvenida con cascada de luces cálidas y arreglos florales simétricos.", "XV Años", "/assets/images/venues/imperio/imperio-05.jpg", false, 4),

                createGallery(campestre, "Túnel Floral Zafiro de Noche", "Acceso nocturno iluminado en azul zafiro real que conduce a nuestra palapa principal.", "Boda", "/assets/images/venues/campestre/campestre-06.jpg", true, 5),
                createGallery(campestre, "Sendero Floral al Atardecer", "Arco monumental de flores rosadas y blancas sobre camino natural rodeado de césped verde.", "Boda", "/assets/images/venues/campestre/campestre-01.jpg", true, 6),
                createGallery(campestre, "Palapa Entelada & Jardín", "Vista completa de nuestra palapa con entelado artesanal, candelabros y área verde abierta.", "Evento Social", "/assets/images/venues/campestre/campestre-03.jpg", false, 7),
                createGallery(campestre, "Celebración Temática en Palapa", "Montaje personalizado con mantelería rosa empolvado, cristalería y decoración focal.", "Bautizo", "/assets/images/venues/campestre/campestre-02.jpg", false, 8),
                createGallery(campestre, "Jardín Amplio para Convivir", "Explanada de césped natural perfecta para celebraciones familiares y eventos de día.", "Cumpleaños", "/assets/images/venues/campestre/campestre-05.jpg", false, 9),
                createGallery(campestre, "Backdrops Temáticos de Jardín", "Espacio versátil al aire libre adaptable para baby showers, bautizos y fiestas infantiles.", "Revelación", "/assets/images/venues/campestre/campestre-04.jpg", false, 10)
        ));

        LocalDate base = LocalDate.now().plusDays(14);
        bookedDateRepository.saveAll(List.of(
                createBookedDate(imperio, base.toString(), "RESERVED", "Boda Familia Mendoza"),
                createBookedDate(imperio, base.plusDays(7).toString(), "RESERVED", "XV Años Sofía"),
                createBookedDate(campestre, base.plusDays(3).toString(), "RESERVED", "Bautizo & Comida Familiar"),
                createBookedDate(campestre, base.plusDays(10).toString(), "BLOCKED", "Mantenimiento de jardín")
        ));

        // Seed 3rd venue: Piscina Zafiro
        ensurePiscinaVenueExists();
    }

    private void ensureSqliteAdminEmailColumn() {
        if (!datasourceUrl.toLowerCase(Locale.ROOT).contains("sqlite")) {
            return;
        }
        try {
            List<String> cols = jdbcTemplate.query(
                    "PRAGMA table_info(admin_users)",
                    (rs, rowNum) -> rs.getString("name")
            );
            if (!cols.contains("email")) {
                jdbcTemplate.execute("ALTER TABLE admin_users ADD COLUMN email TEXT");
                jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email)");
            }
        } catch (Exception ignored) {
            // Column already present or fresh schema
        }
    }

    private void ensurePiscinaVenueExists() throws Exception {
        Venue piscina = venueRepository.findBySlug("piscina-zafiro").orElse(null);
        if (piscina == null) {
            piscina = createVenue(
                    "piscina-zafiro",
                    "Piscina Zafiro",
                    "Piscina Zafiro",
                    "Área Refrigerada y Piscina Privada dentro de Imperio Zafiro",
                    "Espacio exclusivo con alberca privada, terraza sombreada y salón refrigerado con candelabro dentro del complejo Imperio Zafiro en Culiacán. Ideal para pool parties, cumpleaños, XV años, graduaciones y convivencias familiares.",
                    "Av. Eclipse #3135 (Dentro de Imperio Zafiro), Col. Agustina Ramírez, C.P. 80028",
                    "Culiacán, Sinaloa",
                    "(667) 198-45-14",
                    "https://wa.me/526671984514",
                    "@piscinazafiro",
                    "https://www.instagram.com/piscinazafiro/",
                    "https://maps.app.goo.gl/o9nSrnPxm9FzXdsR7?g_st=ic",
                    30,
                    120,
                    "Área Refrigerada y Piscina",
                    "#0284C7",
                    "#0C4A6E",
                    "#F0F9FF",
                    "/assets/images/logos/piscina-original.png",
                    "/assets/images/venues/piscina/piscina-02.jpg",
                    List.of(
                            "Alberca privada con mosaico azul zafiro y terraza sombreada",
                            "Salón interior refrigerado con minisplit y candelabro",
                            "Ubicada dentro del complejo Imperio Zafiro en Agustina Ramírez",
                            "Ideal para Pool Parties, Cumpleaños, XV Años y Graduaciones",
                            "Espacio listo para DJ, pantalla, inflables y montaje formal",
                            "Cotización y apartado directo al (667) 198-45-14"
                    )
            );
            piscina = venueRepository.save(piscina);
        }

        // Seed 3 customizable Piscina packages (transparently labeled — no IG prices posted on @piscinazafiro)
        if (packageRepository.findBySlug("piscina-dia-convivencia").isEmpty()) {
            packageRepository.saveAll(List.of(
                    createPackage(piscina, "Piscina Día & Convivencia", "piscina-dia-convivencia", "Pool Party & Cumpleaños", "Ejemplo Personalizable",
                            "Referencia editable: alberca privada y terraza con sombrillas.",
                            7900.0, 1500.0, 30, 60, 5,
                            List.of(
                                    "Uso exclusivo de alberca privada y terraza por 5 horas",
                                    "Mesas redondas y sillas vestidas bajo sombrillas",
                                    "Área lista para música ambiental o bocina/DJ",
                                    "Acceso a baños y zona de descanso techada",
                                    "Ideal para cumpleaños, reuniones y convivencias familiares",
                                    "Tarifa sugerida editable según tu fecha"
                            ), false, 1),
                    createPackage(piscina, "Piscina & Salón Refrigerado", "piscina-salon-refrigerado", "XV Años & Cumpleaños", "Ejemplo Personalizable",
                            "Referencia editable: alberca privada + salón climatizado con candelabro.",
                            14900.0, 2500.0, 50, 90, 5,
                            List.of(
                                    "Alberca privada + Salón interior refrigerado con minisplit",
                                    "Mobiliario con mantelería de gala para hasta 90 invitados",
                                    "Área exterior para letras luminosas, DJ y backdrop",
                                    "Combinación perfecta de frescura interior y ambiente pool party",
                                    "Ubicación dentro del complejo Imperio Zafiro",
                                    "Facturación fiscal CFDI disponible"
                            ), true, 2),
                    createPackage(piscina, "Piscina Gala Total", "piscina-gala-total", "Graduaciones & Sociales", "Ejemplo Personalizable",
                            "Referencia editable: terraza, alberca y salón completo hasta 120 pers.",
                            21500.0, 3500.0, 80, 120, 6,
                            List.of(
                                    "6 horas de acceso exclusivo a alberca, terraza y salón refrigerado",
                                    "Montaje formal con plato base, cristalería y servilleta de tela",
                                    "Espacio para montaje de audio profesional, pantalla e iluminación",
                                    "Coordinación de accesos y servicio en Col. Agustina Ramírez",
                                    "Opción de complementar con paquetes de Imperio Zafiro",
                                    "Facturación fiscal CFDI disponible"
                            ), false, 3)
            ));
        }

        // Seed 6 clean real Piscina gallery photos if absent
        List<GalleryItem> existingPiscinaGallery = galleryRepository.findByVenueSlugOrderByDisplayOrderAsc("piscina-zafiro");
        if (existingPiscinaGallery.isEmpty()) {
            galleryRepository.saveAll(List.of(
                    createGallery(piscina, "Alberca & Patio Zafiro", "Vista amplia de la piscina con mosaico azul zafiro, sombrillas y arquitectura moderna.", "Pool Party", "/assets/images/venues/piscina/piscina-02.jpg", true, 11),
                    createGallery(piscina, "Salón Refrigerado de Gala", "Área interior climatizada con mantelería negra, plato base dorado y servilleta roja.", "Graduación", "/assets/images/venues/piscina/piscina-04.jpg", true, 12),
                    createGallery(piscina, "Terraza Soleada con Sombrillas", "Mesas redondas vestidas al borde de la alberca bajo sombrillas blancas para eventos de día.", "Cumpleaños", "/assets/images/venues/piscina/piscina-03.jpg", false, 13),
                    createGallery(piscina, "Celebración Pool Party XV", "Ambiente refrescante en la alberca con backdrop temático y letras luminosas.", "XV Años", "/assets/images/venues/piscina/piscina-01.jpg", false, 14),
                    createGallery(piscina, "Montaje Formal Tiffany", "Mesa de etiqueta en el salón refrigerado con sillas Tiffany blancas y cristalería oscura.", "XV Años", "/assets/images/venues/piscina/piscina-05.jpg", false, 15),
                    createGallery(piscina, "Salón Alto con Candelabro", "Espacio interior climatizado de techo alto, candelabro de cristal y muro texturizado.", "Evento Social", "/assets/images/venues/piscina/piscina-06.jpg", false, 16)
            ));
        }

        // Seed 1 sample future date for Piscina Zafiro
        if (bookedDateRepository.findByVenueSlugAndEventDateStartingWithOrderByEventDateAsc("piscina-zafiro", "").isEmpty()) {
            LocalDate poolDate = LocalDate.now().plusDays(19);
            if (bookedDateRepository.findByVenueSlugAndEventDate("piscina-zafiro", poolDate.toString()).isEmpty()) {
                bookedDateRepository.save(createBookedDate(piscina, poolDate.toString(), "RESERVED", "Pool Party Cumpleaños"));
            }
        }
    }

    private void migrateExistingMediaCleanly() {
        venueRepository.findBySlug("imperio-zafiro").ifPresent(imp -> {
            boolean dirty = false;
            if (imp.getLogoUrl() == null || LEGACY_LOGO_URLS.contains(imp.getLogoUrl())) {
                imp.setLogoUrl("/assets/images/logos/imperio-original.png");
                dirty = true;
            }
            if (imp.getHeroImageUrl() == null || DEPRECATED_MEME_URLS.contains(imp.getHeroImageUrl())) {
                imp.setHeroImageUrl("/assets/images/venues/imperio/imperio-04.jpg");
                dirty = true;
            }
            if (dirty) {
                venueRepository.save(imp);
            }
        });

        venueRepository.findBySlug("campestre-zafiro").ifPresent(cam -> {
            boolean dirty = false;
            if (cam.getLogoUrl() == null || LEGACY_LOGO_URLS.contains(cam.getLogoUrl())) {
                cam.setLogoUrl("/assets/images/logos/campestre-original.png");
                dirty = true;
            }
            if (dirty) {
                venueRepository.save(cam);
            }
        });

        List<GalleryItem> currentGallery = galleryRepository.findAll();
        List<GalleryItem> toRemove = currentGallery.stream()
                .filter(g -> DEPRECATED_MEME_URLS.contains(g.getImageUrl()))
                .toList();
        if (!toRemove.isEmpty()) {
            galleryRepository.deleteAll(toRemove);
        }

        // Transparently label verified Instagram prices vs editable reference packages
        Set<String> realIgSlugs = Set.of(
                "imperio-posada-todo-incluido",
                "campestre-especial-50",
                "campestre-posada-fiesta"
        );
        for (EventPackage pkg : packageRepository.findAll()) {
            String targetBadge = realIgSlugs.contains(pkg.getSlug())
                    ? "Tarifa Publicada IG"
                    : "Ejemplo Personalizable";
            if (!targetBadge.equals(pkg.getBadge()) && (pkg.getBadge() == null || pkg.getBadge().equals("Más Solicitado") || pkg.getBadge().equals("Todo Incluido"))) {
                pkg.setBadge(targetBadge);
                packageRepository.save(pkg);
            }
        }
    }

    private void seedAdminUser() {
        AdminUser existing = adminUserRepository.findByUsername("admin").orElse(null);
        if (existing == null) {
            AdminUser admin = new AdminUser();
            admin.setUsername("admin");
            admin.setEmail(defaultAdminEmail);
            admin.setPasswordHash(passwordEncoder.encode(defaultAdminPassword));
            admin.setRole("ADMIN");
            admin.setFailedAttempts(0);
            adminUserRepository.save(admin);
        } else if (existing.getEmail() == null || existing.getEmail().isBlank()) {
            existing.setEmail(defaultAdminEmail);
            adminUserRepository.save(existing);
        }
    }

    private void seedJaniAdminUser() {
        AdminUser existing = adminUserRepository
                .findByEmailIgnoreCaseOrUsernameIgnoreCase(janiAdminEmail, "jani")
                .orElse(null);
        if (existing == null) {
            AdminUser jani = new AdminUser();
            jani.setUsername("jani");
            jani.setEmail(janiAdminEmail);
            jani.setPasswordHash(passwordEncoder.encode(janiAdminPassword));
            jani.setRole("ADMIN");
            jani.setFailedAttempts(0);
            adminUserRepository.save(jani);
        }
    }

    private Venue createVenue(String slug, String name, String shortName, String tagline, String description,
                              String address, String city, String phone, String whatsappUrl,
                              String instagramHandle, String instagramUrl, String mapsUrl,
                              int minCap, int maxCap, String areaType,
                              String themePrimary, String themeAccent, String themeSurface,
                              String logoUrl, String heroImageUrl, List<String> features) throws Exception {
        Venue v = new Venue();
        v.setSlug(slug);
        v.setName(name);
        v.setShortName(shortName);
        v.setTagline(tagline);
        v.setDescription(description);
        v.setAddress(address);
        v.setCity(city);
        v.setPhone(phone);
        v.setWhatsappUrl(whatsappUrl);
        v.setInstagramHandle(instagramHandle);
        v.setInstagramUrl(instagramUrl);
        v.setMapsUrl(mapsUrl);
        v.setMinCapacity(minCap);
        v.setMaxCapacity(maxCap);
        v.setAreaType(areaType);
        v.setThemePrimary(themePrimary);
        v.setThemeAccent(themeAccent);
        v.setThemeSurface(themeSurface);
        v.setLogoUrl(logoUrl);
        v.setHeroImageUrl(heroImageUrl);
        v.setFeaturesJson(objectMapper.writeValueAsString(features));
        return v;
    }

    private EventPackage createPackage(Venue venue, String name, String slug, String category, String badge,
                                       String subtitle, double basePrice, double deposit, int minGuests,
                                       int maxGuests, int durationHours, List<String> includes,
                                       boolean highlighted, int order) throws Exception {
        EventPackage p = new EventPackage();
        p.setVenue(venue);
        p.setName(name);
        p.setSlug(slug);
        p.setCategory(category);
        p.setBadge(badge);
        p.setSubtitle(subtitle);
        p.setBasePrice(basePrice);
        p.setDepositAmount(deposit);
        p.setMinGuests(minGuests);
        p.setMaxGuests(maxGuests);
        p.setDurationHours(durationHours);
        p.setIncludesJson(objectMapper.writeValueAsString(includes));
        p.setHighlighted(highlighted);
        p.setActive(true);
        p.setDisplayOrder(order);
        return p;
    }

    private PackageAddon createAddon(Venue venue, String name, String description, double price, String pricingType, String category) {
        PackageAddon a = new PackageAddon();
        a.setVenue(venue);
        a.setName(name);
        a.setDescription(description);
        a.setPrice(price);
        a.setPricingType(pricingType);
        a.setCategory(category);
        a.setActive(true);
        return a;
    }

    private GalleryItem createGallery(Venue venue, String title, String caption, String eventType,
                                      String imageUrl, boolean featured, int order) {
        GalleryItem g = new GalleryItem();
        g.setVenue(venue);
        g.setTitle(title);
        g.setCaption(caption);
        g.setEventType(eventType);
        g.setImageUrl(imageUrl);
        g.setFeatured(featured);
        g.setDisplayOrder(order);
        return g;
    }

    private BookedDate createBookedDate(Venue venue, String eventDate, String status, String note) {
        BookedDate b = new BookedDate();
        b.setVenue(venue);
        b.setEventDate(eventDate);
        b.setStatus(status);
        b.setNote(note);
        return b;
    }
}
