package com.grupozafiro.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.grupozafiro.dto.*;
import com.grupozafiro.entity.*;
import com.grupozafiro.repository.*;
import com.grupozafiro.security.InputSanitizer;
import com.grupozafiro.security.JwtService;
import com.grupozafiro.security.SecurityAuditService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AdminService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final long LOCK_MINUTES = 15;

    private final AdminUserRepository adminUserRepository;
    private final VenueRepository venueRepository;
    private final EventPackageRepository packageRepository;
    private final PackageAddonRepository addonRepository;
    private final GalleryItemRepository galleryRepository;
    private final QuoteRequestRepository quoteRepository;
    private final BookedDateRepository bookedDateRepository;
    private final SecurityEventRepository securityEventRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CatalogService catalogService;
    private final QuoteService quoteService;
    private final SecurityAuditService auditService;
    private final InputSanitizer sanitizer;
    private final ObjectMapper objectMapper;
    private final MediaStorageService mediaStorageService;
    private final String supabaseUrl;
    private final String supabaseAnonKey;
    private final String activeDatasourceUrl;
    private final HttpClient httpClient;

    public AdminService(
            AdminUserRepository adminUserRepository,
            VenueRepository venueRepository,
            EventPackageRepository packageRepository,
            PackageAddonRepository addonRepository,
            GalleryItemRepository galleryRepository,
            QuoteRequestRepository quoteRepository,
            BookedDateRepository bookedDateRepository,
            SecurityEventRepository securityEventRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CatalogService catalogService,
            QuoteService quoteService,
            SecurityAuditService auditService,
            InputSanitizer sanitizer,
            ObjectMapper objectMapper,
            MediaStorageService mediaStorageService,
            @Value("${zafiro.supabase.url:}") String supabaseUrl,
            @Value("${zafiro.supabase.anon-key:}") String supabaseAnonKey,
            @Value("${spring.datasource.url:}") String activeDatasourceUrl
    ) {
        this.adminUserRepository = adminUserRepository;
        this.venueRepository = venueRepository;
        this.packageRepository = packageRepository;
        this.addonRepository = addonRepository;
        this.galleryRepository = galleryRepository;
        this.quoteRepository = quoteRepository;
        this.bookedDateRepository = bookedDateRepository;
        this.securityEventRepository = securityEventRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.catalogService = catalogService;
        this.quoteService = quoteService;
        this.auditService = auditService;
        this.sanitizer = sanitizer;
        this.objectMapper = objectMapper;
        this.mediaStorageService = mediaStorageService;
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.supabaseAnonKey = supabaseAnonKey == null ? "" : supabaseAnonKey.trim();
        this.activeDatasourceUrl = activeDatasourceUrl == null ? "" : activeDatasourceUrl;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public LoginResponse authenticate(LoginRequest req, String clientIp) {
        String identifier = req.email().trim().toLowerCase(Locale.ROOT);
        AdminUser user = adminUserRepository
                .findByEmailIgnoreCaseOrUsernameIgnoreCase(identifier, identifier)
                .orElse(null);

        if (user == null) {
            auditService.recordEvent("ADMIN_LOGIN_FAILED", "MEDIUM", clientIp, "/api/v1/auth/login", "Unknown email/username");
            throw new SecurityValidationException("Credenciales inválidas.");
        }

        if (user.getLockedUntil() != null) {
            Instant lockExpiry = Instant.parse(user.getLockedUntil());
            if (Instant.now().isBefore(lockExpiry)) {
                auditService.recordEvent("ADMIN_LOCKOUT_ACTIVE", "HIGH", clientIp, "/api/v1/auth/login", "Locked user attempted login");
                throw new SecurityValidationException("Cuenta bloqueada temporalmente por intentos fallidos. Intenta en 15 minutos.");
            }
            user.setLockedUntil(null);
            user.setFailedAttempts(0);
        }

        boolean authenticated = false;
        if (isSupabaseAuthEnabled() && identifier.contains("@")) {
            authenticated = verifyWithSupabaseAuth(identifier, req.password());
        }
        if (!authenticated && isBcryptHash(user.getPasswordHash())) {
            authenticated = passwordEncoder.matches(req.password(), user.getPasswordHash());
        }

        if (!authenticated) {
            int attempts = user.getFailedAttempts() + 1;
            user.setFailedAttempts(attempts);
            if (attempts >= MAX_FAILED_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCK_MINUTES, ChronoUnit.MINUTES).toString());
                auditService.recordEvent("ADMIN_ACCOUNT_LOCKED", "HIGH", clientIp, "/api/v1/auth/login", "Account locked after 5 failed attempts");
            } else {
                auditService.recordEvent("ADMIN_LOGIN_FAILED", "MEDIUM", clientIp, "/api/v1/auth/login", "Invalid password attempt " + attempts);
            }
            adminUserRepository.save(user);
            throw new SecurityValidationException("Credenciales inválidas.");
        }

        user.setFailedAttempts(0);
        user.setLockedUntil(null);
        adminUserRepository.save(user);

        String displayEmail = (user.getEmail() != null && !user.getEmail().isBlank()) ? user.getEmail() : user.getUsername();
        String token = jwtService.generateToken(displayEmail, user.getRole());
        return new LoginResponse(
                token,
                user.getUsername(),
                displayEmail,
                user.getRole(),
                jwtService.getExpirationMs(),
                mediaStorageService.getStorageProviderName()
        );
    }

    private boolean isSupabaseAuthEnabled() {
        return !supabaseUrl.isBlank() && !supabaseAnonKey.isBlank();
    }

    private boolean isBcryptHash(String hash) {
        return hash != null && (hash.startsWith("$2a$") || hash.startsWith("$2b$") || hash.startsWith("$2y$")) && hash.length() == 60;
    }

    private boolean verifyWithSupabaseAuth(String email, String password) {
        try {
            String payload = objectMapper.writeValueAsString(Map.of("email", email, "password", password));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(supabaseUrl + "/auth/v1/token?grant_type=password"))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", supabaseAnonKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() >= 200 && response.statusCode() < 300;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return false;
        } catch (Exception ex) {
            return false;
        }
    }

    public AdminConfigDto getSystemConfig() {
        boolean isPostgres = activeDatasourceUrl.toLowerCase(Locale.ROOT).contains("postgresql");
        boolean supabaseConnected = isPostgres || isSupabaseAuthEnabled() || mediaStorageService.isSupabaseStorageEnabled();
        return new AdminConfigDto(
                isPostgres ? "Supabase PostgreSQL" : "SQLite Local",
                mediaStorageService.getStorageProviderName(),
                supabaseConnected
        );
    }

    public AdminDashboardDto getDashboard() {
        long activePackages = packageRepository.findByActiveTrueOrderByDisplayOrderAsc().size();
        return new AdminDashboardDto(
                venueRepository.count(),
                activePackages,
                quoteRepository.count(),
                quoteRepository.countByStatus("NUEVA"),
                quoteRepository.countByStatus("CONFIRMADA"),
                securityEventRepository.count()
        );
    }

    public List<VenueDto> getAllVenuesAdmin() {
        return venueRepository.findAll().stream().map(catalogService::toVenueDto).toList();
    }

    @Transactional
    public VenueDto updateVenue(Long id, UpdateVenueRequest req) {
        Venue venue = venueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        if (req.maxCapacity() < req.minCapacity()) {
            throw new BusinessRuleException("La capacidad máxima no puede ser menor a la mínima.");
        }
        String heroUrl = validateSafeMediaUrl(req.heroImageUrl());

        venue.setName(sanitizer.sanitizeText(req.name()));
        venue.setShortName(sanitizer.sanitizeText(req.shortName()));
        venue.setTagline(sanitizer.sanitizeText(req.tagline()));
        venue.setDescription(sanitizer.sanitizeText(req.description()));
        venue.setAddress(sanitizer.sanitizeText(req.address()));
        venue.setCity(sanitizer.sanitizeText(req.city()));
        venue.setPhone(sanitizer.sanitizeText(req.phone()));
        venue.setWhatsappUrl(validateSafeExternalUrl(req.whatsappUrl()));
        venue.setInstagramHandle(sanitizer.sanitizeText(req.instagramHandle()));
        venue.setInstagramUrl(validateSafeExternalUrl(req.instagramUrl()));
        venue.setMapsUrl(validateSafeExternalUrl(req.mapsUrl()));
        venue.setMinCapacity(req.minCapacity());
        venue.setMaxCapacity(req.maxCapacity());
        venue.setAreaType(sanitizer.sanitizeText(req.areaType()));
        venue.setHeroImageUrl(heroUrl);
        try {
            List<String> sanitizedFeatures = req.features().stream()
                    .map(sanitizer::sanitizeText)
                    .filter(s -> !s.isBlank())
                    .toList();
            venue.setFeaturesJson(objectMapper.writeValueAsString(sanitizedFeatures));
        } catch (Exception e) {
            venue.setFeaturesJson("[]");
        }
        return catalogService.toVenueDto(venueRepository.save(venue));
    }

    public List<AdminUserDto> getAllAdminUsers() {
        return adminUserRepository.findAll().stream()
                .map(u -> new AdminUserDto(u.getId(), u.getEmail(), u.getUsername(), u.getRole(), u.getFailedAttempts()))
                .toList();
    }

    @Transactional
    public AdminUserDto createAdminUser(CreateAdminUserRequest req) {
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        if (adminUserRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            throw new BusinessRuleException("Ya existe una cuenta autorizada con ese correo.");
        }
        String baseUser = normalizedEmail.split("@")[0].replaceAll("[^a-z0-9._-]", "");
        String candidate = baseUser.isBlank() ? "admin" : baseUser;
        int idx = 2;
        while (adminUserRepository.findByUsername(candidate).isPresent()) {
            candidate = baseUser + idx++;
        }

        AdminUser user = new AdminUser();
        user.setUsername(candidate);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setFailedAttempts(0);
        user = adminUserRepository.save(user);
        return new AdminUserDto(user.getId(), user.getEmail(), user.getUsername(), user.getRole(), user.getFailedAttempts());
    }

    @Transactional
    public void deleteAdminUser(Long id) {
        if (adminUserRepository.count() <= 1) {
            throw new BusinessRuleException("No puedes eliminar la última cuenta administrativa.");
        }
        if (!adminUserRepository.existsById(id)) {
            throw new ResourceNotFoundException("Cuenta no encontrada.");
        }
        adminUserRepository.deleteById(id);
    }

    public List<QuoteResponse> getAllQuotes() {
        return quoteRepository.findAllByOrderByIdDesc().stream()
                .map(quoteService::toResponse)
                .toList();
    }

    @Transactional
    public QuoteResponse updateQuoteStatus(Long id, String status) {
        QuoteRequest quote = quoteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cotización no encontrada."));
        quote.setStatus(status);
        return quoteService.toResponse(quoteRepository.save(quote));
    }

    public List<EventPackageDto> getAllPackagesAdmin() {
        return packageRepository.findAllByOrderByVenueIdAscDisplayOrderAsc().stream()
                .map(catalogService::toPackageDto)
                .toList();
    }

    @Transactional
    public EventPackageDto createPackage(UpsertPackageRequest req) {
        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        EventPackage pkg = new EventPackage();
        applyPackageFields(pkg, venue, req);
        pkg.setSlug(generateUniquePackageSlug(venue.getSlug(), req.name()));
        return catalogService.toPackageDto(packageRepository.save(pkg));
    }

    @Transactional
    public EventPackageDto updatePackage(Long id, UpsertPackageRequest req) {
        EventPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Paquete no encontrado."));
        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        applyPackageFields(pkg, venue, req);
        return catalogService.toPackageDto(packageRepository.save(pkg));
    }

    @Transactional
    public void deletePackage(Long id) {
        if (!packageRepository.existsById(id)) {
            throw new ResourceNotFoundException("Paquete no encontrado.");
        }
        packageRepository.deleteById(id);
    }

    public List<BookedDate> getAllBookedDates() {
        return bookedDateRepository.findAllByOrderByEventDateAsc();
    }

    @Transactional
    public BookedDate addBookedDate(BookedDateRequest req) {
        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        if (bookedDateRepository.findByVenueSlugAndEventDate(req.venueSlug(), req.eventDate()).isPresent()) {
            throw new BusinessRuleException("Esa fecha ya está registrada para ese salón.");
        }
        BookedDate bd = new BookedDate();
        bd.setVenue(venue);
        bd.setEventDate(req.eventDate());
        bd.setStatus(req.status());
        bd.setNote(req.note() != null ? sanitizer.sanitizeText(req.note()) : null);
        return bookedDateRepository.save(bd);
    }

    @Transactional
    public void deleteBookedDate(Long id) {
        if (!bookedDateRepository.existsById(id)) {
            throw new ResourceNotFoundException("Fecha reservada no encontrada.");
        }
        bookedDateRepository.deleteById(id);
    }

    public List<SecurityEvent> getRecentSecurityEvents() {
        return securityEventRepository.findTop100ByOrderByIdDesc();
    }

    public List<PackageAddonDto> getAllAddonsAdmin() {
        return addonRepository.findAll().stream().map(catalogService::toAddonDto).toList();
    }

    @Transactional
    public PackageAddonDto createAddon(UpsertAddonRequest req) {
        PackageAddon addon = new PackageAddon();
        applyAddonFields(addon, req);
        return catalogService.toAddonDto(addonRepository.save(addon));
    }

    @Transactional
    public PackageAddonDto updateAddon(Long id, UpsertAddonRequest req) {
        PackageAddon addon = addonRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Extra no encontrado."));
        applyAddonFields(addon, req);
        return catalogService.toAddonDto(addonRepository.save(addon));
    }

    @Transactional
    public void deleteAddon(Long id) {
        if (!addonRepository.existsById(id)) {
            throw new ResourceNotFoundException("Extra no encontrado.");
        }
        addonRepository.deleteById(id);
    }

    public List<GalleryItemDto> getAllGalleryAdmin() {
        return galleryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(catalogService::toGalleryDto)
                .toList();
    }

    @Transactional
    public GalleryItemDto createGalleryItem(CreateGalleryItemRequest req) {
        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        String safeUrl = validateSafeMediaUrl(req.imageUrl());
        GalleryItem item = new GalleryItem();
        item.setVenue(venue);
        item.setTitle(sanitizer.sanitizeText(req.title()));
        item.setCaption(sanitizer.sanitizeText(req.caption()));
        item.setEventType(sanitizer.sanitizeText(req.eventType()));
        item.setImageUrl(safeUrl);
        item.setFeatured(req.featured());
        item.setDisplayOrder(req.displayOrder());
        return catalogService.toGalleryDto(galleryRepository.save(item));
    }

    @Transactional
    public GalleryItemDto updateGalleryItem(Long id, CreateGalleryItemRequest req) {
        GalleryItem item = galleryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Foto no encontrada."));
        Venue venue = venueRepository.findBySlug(req.venueSlug())
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        String safeUrl = validateSafeMediaUrl(req.imageUrl());
        item.setVenue(venue);
        item.setTitle(sanitizer.sanitizeText(req.title()));
        item.setCaption(sanitizer.sanitizeText(req.caption()));
        item.setEventType(sanitizer.sanitizeText(req.eventType()));
        item.setImageUrl(safeUrl);
        item.setFeatured(req.featured());
        item.setDisplayOrder(req.displayOrder());
        return catalogService.toGalleryDto(galleryRepository.save(item));
    }

    @Transactional
    public void deleteGalleryItem(Long id) {
        if (!galleryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Foto no encontrada.");
        }
        galleryRepository.deleteById(id);
    }

    private String validateSafeMediaUrl(String raw) {
        String trimmed = raw == null ? "" : raw.trim();
        if (trimmed.startsWith("/assets/") || trimmed.startsWith("/api/v1/media/") || trimmed.startsWith("https://")) {
            return trimmed;
        }
        throw new BusinessRuleException("URL de imagen inválida. Sube una imagen o usa una ruta https:// válida.");
    }

    private String validateSafeExternalUrl(String raw) {
        String trimmed = raw == null ? "" : raw.trim();
        if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
            return trimmed;
        }
        throw new BusinessRuleException("URL externa inválida. Debe iniciar con https://");
    }

    private void applyAddonFields(PackageAddon addon, UpsertAddonRequest req) {
        if (req.venueSlug() != null && !req.venueSlug().isBlank()) {
            Venue venue = venueRepository.findBySlug(req.venueSlug())
                    .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
            addon.setVenue(venue);
        } else {
            addon.setVenue(null);
        }
        addon.setName(sanitizer.sanitizeText(req.name()));
        addon.setDescription(sanitizer.sanitizeText(req.description()));
        addon.setPrice(req.price());
        addon.setPricingType(req.pricingType());
        addon.setCategory(sanitizer.sanitizeText(req.category()));
        addon.setActive(req.active());
    }

    private void applyPackageFields(EventPackage pkg, Venue venue, UpsertPackageRequest req) {
        if (req.maxGuests() < req.minGuests()) {
            throw new BusinessRuleException("El máximo de invitados no puede ser menor al mínimo de invitados.");
        }
        List<String> sanitizedIncludes = req.includes().stream()
                .map(sanitizer::sanitizeText)
                .filter(s -> s != null && !s.isBlank())
                .toList();
        if (sanitizedIncludes.isEmpty()) {
            throw new BusinessRuleException("Agrega al menos una prestación válida en el paquete.");
        }
        pkg.setVenue(venue);
        pkg.setName(sanitizer.sanitizeText(req.name()));
        pkg.setCategory(sanitizer.sanitizeText(req.category()));
        pkg.setBadge(req.badge() != null && !req.badge().isBlank() ? sanitizer.sanitizeText(req.badge()) : null);
        pkg.setSubtitle(sanitizer.sanitizeText(req.subtitle()));
        pkg.setBasePrice(req.basePrice());
        pkg.setDepositAmount(req.depositAmount());
        pkg.setMinGuests(req.minGuests());
        pkg.setMaxGuests(req.maxGuests());
        pkg.setDurationHours(req.durationHours());
        try {
            pkg.setIncludesJson(objectMapper.writeValueAsString(sanitizedIncludes));
        } catch (Exception e) {
            pkg.setIncludesJson("[]");
        }
        pkg.setHighlighted(req.highlighted());
        pkg.setActive(req.active());
        pkg.setDisplayOrder(req.displayOrder());
    }

    private String generateUniquePackageSlug(String venueSlug, String name) {
        String base = (venueSlug + "-" + name).toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        String candidate = base;
        int suffix = 2;
        while (packageRepository.findBySlug(candidate).isPresent()) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }
}
