package com.grupozafiro.controller;

import com.grupozafiro.dto.*;
import com.grupozafiro.entity.BookedDate;
import com.grupozafiro.entity.SecurityEvent;
import com.grupozafiro.security.InputSanitizer;
import com.grupozafiro.service.AdminService;
import com.grupozafiro.service.MediaStorageService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;
    private final MediaStorageService mediaStorageService;
    private final InputSanitizer sanitizer;

    public AdminController(
            AdminService adminService,
            MediaStorageService mediaStorageService,
            InputSanitizer sanitizer
    ) {
        this.adminService = adminService;
        this.mediaStorageService = mediaStorageService;
        this.sanitizer = sanitizer;
    }

    @GetMapping("/config")
    public AdminConfigDto config() {
        return adminService.getSystemConfig();
    }

    @GetMapping("/dashboard")
    public AdminDashboardDto dashboard() {
        return adminService.getDashboard();
    }

    @GetMapping("/venues")
    public List<VenueDto> venues() {
        return adminService.getAllVenuesAdmin();
    }

    @PutMapping("/venues/{id}")
    public VenueDto updateVenue(@PathVariable Long id, @Valid @RequestBody UpdateVenueRequest req) {
        return adminService.updateVenue(id, req);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public UploadedMediaDto uploadImage(@RequestParam("file") MultipartFile file, HttpServletRequest request) {
        return mediaStorageService.storeImage(file, sanitizer.extractClientIp(request));
    }

    @GetMapping("/users")
    public List<AdminUserDto> users() {
        return adminService.getAllAdminUsers();
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminUserDto createUser(@Valid @RequestBody CreateAdminUserRequest req) {
        return adminService.createAdminUser(req);
    }

    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUser(@PathVariable Long id) {
        adminService.deleteAdminUser(id);
    }

    @GetMapping("/quotes")
    public List<QuoteResponse> quotes() {
        return adminService.getAllQuotes();
    }

    @PatchMapping("/quotes/{id}/status")
    public QuoteResponse updateQuoteStatus(@PathVariable Long id, @Valid @RequestBody UpdateQuoteStatusRequest req) {
        return adminService.updateQuoteStatus(id, req.status());
    }

    @GetMapping("/packages")
    public List<EventPackageDto> packages() {
        return adminService.getAllPackagesAdmin();
    }

    @PostMapping("/packages")
    @ResponseStatus(HttpStatus.CREATED)
    public EventPackageDto createPackage(@Valid @RequestBody UpsertPackageRequest req) {
        return adminService.createPackage(req);
    }

    @PutMapping("/packages/{id}")
    public EventPackageDto updatePackage(@PathVariable Long id, @Valid @RequestBody UpsertPackageRequest req) {
        return adminService.updatePackage(id, req);
    }

    @DeleteMapping("/packages/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePackage(@PathVariable Long id) {
        adminService.deletePackage(id);
    }

    @GetMapping("/dates")
    public List<BookedDate> dates() {
        return adminService.getAllBookedDates();
    }

    @PostMapping("/dates")
    @ResponseStatus(HttpStatus.CREATED)
    public BookedDate addDate(@Valid @RequestBody BookedDateRequest req) {
        return adminService.addBookedDate(req);
    }

    @DeleteMapping("/dates/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDate(@PathVariable Long id) {
        adminService.deleteBookedDate(id);
    }

    @GetMapping("/security-events")
    public List<SecurityEvent> securityEvents() {
        return adminService.getRecentSecurityEvents();
    }

    @GetMapping("/addons")
    public List<PackageAddonDto> addons() {
        return adminService.getAllAddonsAdmin();
    }

    @PostMapping("/addons")
    @ResponseStatus(HttpStatus.CREATED)
    public PackageAddonDto createAddon(@Valid @RequestBody UpsertAddonRequest req) {
        return adminService.createAddon(req);
    }

    @PutMapping("/addons/{id}")
    public PackageAddonDto updateAddon(@PathVariable Long id, @Valid @RequestBody UpsertAddonRequest req) {
        return adminService.updateAddon(id, req);
    }

    @DeleteMapping("/addons/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddon(@PathVariable Long id) {
        adminService.deleteAddon(id);
    }

    @GetMapping("/gallery")
    public List<GalleryItemDto> gallery() {
        return adminService.getAllGalleryAdmin();
    }

    @PostMapping("/gallery")
    @ResponseStatus(HttpStatus.CREATED)
    public GalleryItemDto createGalleryItem(@Valid @RequestBody CreateGalleryItemRequest req) {
        return adminService.createGalleryItem(req);
    }

    @PutMapping("/gallery/{id}")
    public GalleryItemDto updateGalleryItem(@PathVariable Long id, @Valid @RequestBody CreateGalleryItemRequest req) {
        return adminService.updateGalleryItem(id, req);
    }

    @DeleteMapping("/gallery/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGalleryItem(@PathVariable Long id) {
        adminService.deleteGalleryItem(id);
    }
}
