package com.grupozafiro.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.grupozafiro.dto.*;
import com.grupozafiro.entity.*;
import com.grupozafiro.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.List;

@Service
public class CatalogService {

    private final VenueRepository venueRepository;
    private final EventPackageRepository packageRepository;
    private final PackageAddonRepository addonRepository;
    private final GalleryItemRepository galleryRepository;
    private final BookedDateRepository bookedDateRepository;
    private final ObjectMapper objectMapper;

    public CatalogService(
            VenueRepository venueRepository,
            EventPackageRepository packageRepository,
            PackageAddonRepository addonRepository,
            GalleryItemRepository galleryRepository,
            BookedDateRepository bookedDateRepository,
            ObjectMapper objectMapper
    ) {
        this.venueRepository = venueRepository;
        this.packageRepository = packageRepository;
        this.addonRepository = addonRepository;
        this.galleryRepository = galleryRepository;
        this.bookedDateRepository = bookedDateRepository;
        this.objectMapper = objectMapper;
    }

    public List<VenueDto> getAllVenues() {
        return venueRepository.findAll().stream().map(this::toVenueDto).toList();
    }

    public VenueDto getVenueBySlug(String slug) {
        Venue venue = venueRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        return toVenueDto(venue);
    }

    public List<EventPackageDto> getPackages(String venueSlug, String category) {
        List<EventPackage> packages = (venueSlug != null && !venueSlug.isBlank())
                ? packageRepository.findByVenueSlugAndActiveTrueOrderByDisplayOrderAsc(venueSlug)
                : packageRepository.findByActiveTrueOrderByDisplayOrderAsc();

        if (category != null && !category.isBlank()) {
            String filter = category.trim().toLowerCase();
            packages = packages.stream()
                    .filter(p -> p.getCategory().toLowerCase().contains(filter))
                    .toList();
        }
        return packages.stream().map(this::toPackageDto).toList();
    }

    public List<PackageAddonDto> getAddons(String venueSlug) {
        List<PackageAddon> addons = (venueSlug != null && !venueSlug.isBlank())
                ? addonRepository.findActiveForVenue(venueSlug)
                : addonRepository.findByActiveTrueOrderByIdAsc();
        return addons.stream().map(this::toAddonDto).toList();
    }

    public List<GalleryItemDto> getGallery(String venueSlug) {
        List<GalleryItem> items = (venueSlug != null && !venueSlug.isBlank())
                ? galleryRepository.findByVenueSlugOrderByDisplayOrderAsc(venueSlug)
                : galleryRepository.findAllByOrderByDisplayOrderAsc();
        return items.stream().map(this::toGalleryDto).toList();
    }

    public MonthAvailabilityResponse getMonthAvailability(String venueSlug, int year, int month) {
        venueRepository.findBySlug(venueSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));
        String prefix = String.format("%04d-%02d", year, month);
        List<String> occupied = bookedDateRepository
                .findByVenueSlugAndEventDateStartingWithOrderByEventDateAsc(venueSlug, prefix)
                .stream()
                .map(BookedDate::getEventDate)
                .toList();
        return new MonthAvailabilityResponse(venueSlug, year, month, occupied);
    }

    public AvailabilityCheckResponse checkDateAvailability(String venueSlug, String dateStr) {
        Venue venue = venueRepository.findBySlug(venueSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Salón no encontrado."));

        LocalDate parsed;
        try {
            parsed = LocalDate.parse(dateStr);
        } catch (DateTimeParseException ex) {
            throw new BusinessRuleException("Formato de fecha inválido.");
        }

        if (parsed.isBefore(LocalDate.now())) {
            return new AvailabilityCheckResponse(
                    venueSlug,
                    dateStr,
                    false,
                    "PAST_DATE",
                    "Selecciona una fecha futura para consultar disponibilidad."
            );
        }

        return bookedDateRepository.findByVenueSlugAndEventDate(venueSlug, dateStr)
                .map(b -> new AvailabilityCheckResponse(
                        venueSlug,
                        dateStr,
                        false,
                        b.getStatus(),
                        "Esta fecha ya se encuentra apartada en " + venue.getShortName() + ". Te sugerimos consultar otra fecha o escribirnos por WhatsApp."
                ))
                .orElseGet(() -> new AvailabilityCheckResponse(
                        venueSlug,
                        dateStr,
                        true,
                        "AVAILABLE",
                        "¡Fecha disponible en " + venue.getShortName() + "! Envía tu cotización para apartarla."
                ));
    }

    public VenueDto toVenueDto(Venue v) {
        return new VenueDto(
                v.getId(),
                v.getSlug(),
                v.getName(),
                v.getShortName(),
                v.getTagline(),
                v.getDescription(),
                v.getAddress(),
                v.getCity(),
                v.getPhone(),
                v.getWhatsappUrl(),
                v.getInstagramHandle(),
                v.getInstagramUrl(),
                v.getMapsUrl(),
                v.getMinCapacity(),
                v.getMaxCapacity(),
                v.getAreaType(),
                v.getThemePrimary(),
                v.getThemeAccent(),
                v.getThemeSurface(),
                v.getLogoUrl(),
                v.getHeroImageUrl(),
                parseStringList(v.getFeaturesJson())
        );
    }

    public EventPackageDto toPackageDto(EventPackage p) {
        return new EventPackageDto(
                p.getId(),
                p.getVenue().getId(),
                p.getVenue().getSlug(),
                p.getVenue().getShortName(),
                p.getName(),
                p.getSlug(),
                p.getCategory(),
                p.getBadge(),
                p.getSubtitle(),
                p.getBasePrice(),
                p.getDepositAmount(),
                p.getMinGuests(),
                p.getMaxGuests(),
                p.getDurationHours(),
                parseStringList(p.getIncludesJson()),
                p.getHighlighted(),
                p.getActive(),
                p.getDisplayOrder()
        );
    }

    public PackageAddonDto toAddonDto(PackageAddon a) {
        return new PackageAddonDto(
                a.getId(),
                a.getVenue() != null ? a.getVenue().getSlug() : null,
                a.getName(),
                a.getDescription(),
                a.getPrice(),
                a.getPricingType(),
                a.getCategory(),
                a.getActive()
        );
    }

    public GalleryItemDto toGalleryDto(GalleryItem g) {
        return new GalleryItemDto(
                g.getId(),
                g.getVenue().getSlug(),
                g.getVenue().getShortName(),
                g.getTitle(),
                g.getCaption(),
                g.getEventType(),
                g.getImageUrl(),
                g.getFeatured(),
                g.getDisplayOrder()
        );
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
