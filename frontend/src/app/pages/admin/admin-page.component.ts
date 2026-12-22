import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../services/api.service';
import {
  AdminConfig,
  AdminDashboard,
  AdminUserItem,
  BookedDateItem,
  EventPackage,
  GalleryItem,
  PackageAddon,
  QuoteResponse,
  SecurityEventItem,
  Venue
} from '../../models/zafiro.models';

type AdminTab = 'quotes' | 'venues' | 'packages' | 'addons' | 'gallery' | 'dates' | 'access' | 'security';
type StudioTarget = 'hero' | 'gallery';
type ImagePresetId = 'editorial-16-10' | 'lookbook-vertical' | 'panoramica-16-9' | 'cuadrada-1-1' | 'original' | 'custom';

interface ImagePresetOption {
  id: ImagePresetId;
  label: string;
  hint: string;
  width: number;
  height: number;
  featuredMatch?: boolean;
}

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink],
  templateUrl: './admin-page.component.html',
  styleUrl: './admin-page.component.scss'
})
export class AdminPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  @ViewChild('studioCanvas') private studioCanvasRef?: ElementRef<HTMLCanvasElement>;

  readonly token = signal<string | null>(null);
  readonly emailLabel = signal<string>('');
  readonly activeRole = signal<string>('ADMIN');
  readonly activeTab = signal<AdminTab>('quotes');

  readonly loginError = signal<string | null>(null);
  readonly loggingIn = signal(false);

  readonly systemConfig = signal<AdminConfig | null>(null);
  readonly dashboard = signal<AdminDashboard | null>(null);
  readonly venues = signal<Venue[]>([]);
  readonly quotes = signal<QuoteResponse[]>([]);
  readonly packages = signal<EventPackage[]>([]);
  readonly addons = signal<PackageAddon[]>([]);
  readonly galleryItems = signal<GalleryItem[]>([]);
  readonly bookedDates = signal<BookedDateItem[]>([]);
  readonly adminUsers = signal<AdminUserItem[]>([]);
  readonly securityEvents = signal<SecurityEventItem[]>([]);

  readonly actionMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly editingPackageId = signal<number | null>(null);
  readonly editingAddonId = signal<number | null>(null);
  readonly editingGalleryId = signal<number | null>(null);
  readonly selectedVenueId = signal<number | null>(null);

  readonly uploadingGallery = signal(false);
  readonly uploadingHero = signal(false);
  readonly savingPackage = signal(false);
  readonly savingVenue = signal(false);
  readonly dragActive = signal(false);

  // Interactive Image Framing & Size Customizer Studio
  readonly studioOpen = signal(false);
  readonly studioTarget = signal<StudioTarget>('gallery');
  readonly studioPreset = signal<ImagePresetId>('lookbook-vertical');
  readonly studioZoom = signal<number>(1);
  readonly studioPanX = signal<number>(0);
  readonly studioPanY = signal<number>(0);
  readonly customWidth = signal<number>(1400);
  readonly customHeight = signal<number>(1000);
  readonly sourceDimensions = signal<{ w: number; h: number }>({ w: 0, h: 0 });
  readonly lastUploadedInfo = signal<string | null>(null);

  private sourceImage: HTMLImageElement | null = null;
  private sourceObjectUrl: string | null = null;
  private draggingCanvas = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragOriginPanX = 0;
  private dragOriginPanY = 0;

  readonly imagePresets: ImagePresetOption[] = [
    {
      id: 'editorial-16-10',
      label: 'Horizontal Sede / Destacada (16:10)',
      hint: '1600 × 1000 px · Exacto para Portada, Dossier y foto Destacada de 2 columnas',
      width: 1600,
      height: 1000,
      featuredMatch: true
    },
    {
      id: 'lookbook-vertical',
      label: 'Vertical Galería Lookbook (4:4.6)',
      hint: '1200 × 1380 px · Exacto para tarjetas normales de la Galería Editorial',
      width: 1200,
      height: 1380,
      featuredMatch: false
    },
    {
      id: 'panoramica-16-9',
      label: 'Panorámica (16:9)',
      hint: '1600 × 900 px · Formato cine panorámico',
      width: 1600,
      height: 900,
      featuredMatch: true
    },
    {
      id: 'cuadrada-1-1',
      label: 'Cuadrada (1:1)',
      hint: '1200 × 1200 px · Formato cuadrado uniforme',
      width: 1200,
      height: 1200,
      featuredMatch: false
    },
    {
      id: 'original',
      label: 'Proporción Original Optimizada',
      hint: 'Mantiene la proporción original de tu foto (máx. 1600 px HD)',
      width: 1600,
      height: 1200
    },
    {
      id: 'custom',
      label: 'Tamaño Personalizado (px)',
      hint: 'Elige tú misma el ancho y alto exacto en píxeles (400–2000 px)',
      width: 1400,
      height: 1000
    }
  ];

  readonly studioOutputSize = computed(() => {
    const presetId = this.studioPreset();
    const src = this.sourceDimensions();
    if (presetId === 'custom') {
      const w = Math.min(2000, Math.max(400, Math.round(this.customWidth() || 1200)));
      const h = Math.min(2000, Math.max(400, Math.round(this.customHeight() || 900)));
      return { w, h };
    }
    if (presetId === 'original' && src.w > 0 && src.h > 0) {
      const maxSide = 1600;
      const ratio = Math.min(1, maxSide / Math.max(src.w, src.h));
      return {
        w: Math.max(320, Math.round(src.w * ratio)),
        h: Math.max(240, Math.round(src.h * ratio))
      };
    }
    const found = this.imagePresets.find((p) => p.id === presetId) ?? this.imagePresets[0];
    return { w: found.width, h: found.height };
  });

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  readonly venueForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    shortName: ['', [Validators.required, Validators.minLength(3)]],
    tagline: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    address: ['', [Validators.required, Validators.minLength(5)]],
    city: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(7)]],
    whatsappUrl: ['', [Validators.required]],
    instagramHandle: ['', [Validators.required]],
    instagramUrl: ['', [Validators.required]],
    mapsUrl: ['', [Validators.required]],
    minCapacity: [30, [Validators.required, Validators.min(10)]],
    maxCapacity: [200, [Validators.required, Validators.min(10)]],
    areaType: ['', [Validators.required]],
    heroImageUrl: ['', [Validators.required]],
    featuresText: ['']
  });

  readonly newDateForm = this.fb.nonNullable.group({
    venueSlug: ['imperio-zafiro', [Validators.required]],
    eventDate: ['', [Validators.required]],
    status: ['RESERVED', [Validators.required]],
    note: ['']
  });

  readonly newPackageForm = this.fb.nonNullable.group({
    venueSlug: ['imperio-zafiro', [Validators.required]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    category: ['Bodas & XV Años', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    badge: ['Ejemplo Personalizable', [Validators.maxLength(60)]],
    subtitle: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(220)]],
    basePrice: [25000, [Validators.required, Validators.min(0)]],
    depositAmount: [4000, [Validators.required, Validators.min(0)]],
    minGuests: [80, [Validators.required, Validators.min(1), Validators.max(2000)]],
    maxGuests: [180, [Validators.required, Validators.min(1), Validators.max(2000)]],
    durationHours: [5, [Validators.required, Validators.min(1), Validators.max(48)]],
    displayOrder: [10, [Validators.required, Validators.min(0)]],
    highlighted: [false],
    includesText: ['Renta de espacio por 5 horas\nMobiliario y mantelería\nServicio de facturación']
  });

  readonly newAddonForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.required, Validators.minLength(3)]],
    price: [2500, [Validators.required, Validators.min(0)]],
    pricingType: ['FLAT', [Validators.required]],
    category: ['Decoración', [Validators.required]]
  });

  readonly newGalleryForm = this.fb.nonNullable.group({
    venueSlug: ['imperio-zafiro', [Validators.required]],
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(110)]],
    caption: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(280)]],
    eventType: ['Boda', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    imageUrl: ['', [Validators.required]],
    featured: [false],
    displayOrder: [20, [Validators.required, Validators.min(0)]]
  });

  readonly newAdminUserForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(10)]],
    role: ['ADMIN', [Validators.required]]
  });

  ngOnInit(): void {
    if (typeof sessionStorage !== 'undefined') {
      const saved = sessionStorage.getItem('zafiro_admin_jwt');
      const savedEmail = sessionStorage.getItem('zafiro_admin_email');
      const savedRole = sessionStorage.getItem('zafiro_admin_role');
      if (saved) {
        this.token.set(saved);
        this.emailLabel.set(savedEmail || '');
        if (savedRole) this.activeRole.set(savedRole);
        this.loadAdminData();
      }
    }
  }

  ngOnDestroy(): void {
    this.cleanupStudioSource();
  }

  login(): void {
    this.loginError.set(null);
    if (this.loginForm.invalid) {
      this.loginError.set('Ingresa tu correo o usuario (ej. jani@grupozafiro.mx o jani) y tu contraseña.');
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.loggingIn.set(true);
    this.api.login(email.trim(), password).subscribe({
      next: (res) => {
        this.token.set(res.token);
        const identity = res.email || res.username;
        this.emailLabel.set(identity);
        this.activeRole.set(res.role || 'ADMIN');
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('zafiro_admin_jwt', res.token);
          sessionStorage.setItem('zafiro_admin_email', identity);
          sessionStorage.setItem('zafiro_admin_role', res.role || 'ADMIN');
        }
        this.loginForm.patchValue({ password: '' });
        this.loggingIn.set(false);
        this.loadAdminData();
      },
      error: (err) => {
        this.loginError.set(err?.error?.message || 'Credenciales inválidas. Verifica tu usuario/correo y contraseña.');
        this.loggingIn.set(false);
      }
    });
  }

  logout(): void {
    this.token.set(null);
    this.dashboard.set(null);
    this.closeStudio();
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('zafiro_admin_jwt');
      sessionStorage.removeItem('zafiro_admin_email');
      sessionStorage.removeItem('zafiro_admin_role');
    }
  }

  loadAdminData(): void {
    const t = this.token();
    if (!t) return;
    const isFullAdmin = this.activeRole() === 'ADMIN';
    forkJoin({
      config: this.api.getAdminConfig(t),
      dashboard: this.api.getAdminDashboard(t),
      venues: this.api.getAdminVenues(t),
      quotes: this.api.getAdminQuotes(t),
      packages: this.api.getAdminPackages(t),
      addons: this.api.getAdminAddons(t),
      gallery: this.api.getAdminGallery(t),
      dates: this.api.getAdminDates(t),
      security: this.api.getSecurityEvents(t)
    }).subscribe({
      next: (data) => {
        this.systemConfig.set(data.config);
        this.dashboard.set(data.dashboard);
        this.venues.set(data.venues);
        this.quotes.set(data.quotes);
        this.packages.set(data.packages);
        this.addons.set(data.addons);
        this.galleryItems.set(data.gallery);
        this.bookedDates.set(data.dates);
        this.securityEvents.set(data.security);

        if (isFullAdmin) {
          this.api.getAdminUsers(t).subscribe({
            next: (users) => this.adminUsers.set(users),
            error: () => this.adminUsers.set([])
          });
        }

        const currentVenueId = this.selectedVenueId();
        const activeVenue = data.venues.find((v) => v.id === currentVenueId) ?? data.venues[0];
        if (activeVenue) {
          this.selectVenueForEdit(activeVenue);
        }
      },
      error: (err) => {
        if (err?.status === 401 || err?.status === 403) {
          this.logout();
        } else {
          this.flashError('No se pudo sincronizar el panel. Verifica tu conexión.');
        }
      }
    });
  }

  selectVenueForEdit(v: Venue): void {
    this.selectedVenueId.set(v.id);
    this.venueForm.patchValue({
      name: v.name,
      shortName: v.shortName,
      tagline: v.tagline,
      description: v.description,
      address: v.address,
      city: v.city,
      phone: v.phone,
      whatsappUrl: v.whatsappUrl,
      instagramHandle: v.instagramHandle,
      instagramUrl: v.instagramUrl,
      mapsUrl: v.mapsUrl,
      minCapacity: v.minCapacity,
      maxCapacity: v.maxCapacity,
      areaType: v.areaType,
      heroImageUrl: v.heroImageUrl,
      featuresText: (v.features || []).join('\n')
    });
  }

  saveVenue(): void {
    const t = this.token();
    const id = this.selectedVenueId();
    if (!t || id === null) return;
    if (this.venueForm.invalid) {
      this.venueForm.markAllAsTouched();
      this.flashError('Completa todos los campos obligatorios de la sede (descripción mín. 10 caracteres).');
      return;
    }
    const v = this.venueForm.getRawValue();
    if (Number(v.maxCapacity) < Number(v.minCapacity)) {
      this.flashError('La capacidad máxima no puede ser menor a la capacidad mínima.');
      return;
    }
    const features = v.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    this.savingVenue.set(true);
    this.api
      .updateAdminVenue(t, id, {
        name: v.name.trim(),
        shortName: v.shortName.trim(),
        tagline: v.tagline.trim(),
        description: v.description.trim(),
        address: v.address.trim(),
        city: v.city.trim(),
        phone: v.phone.trim(),
        whatsappUrl: v.whatsappUrl.trim(),
        instagramHandle: v.instagramHandle.trim(),
        instagramUrl: v.instagramUrl.trim(),
        mapsUrl: v.mapsUrl.trim(),
        minCapacity: Number(v.minCapacity),
        maxCapacity: Number(v.maxCapacity),
        areaType: v.areaType.trim(),
        heroImageUrl: v.heroImageUrl.trim(),
        features: features.length ? features : ['Atención personalizada']
      })
      .subscribe({
        next: () => {
          this.savingVenue.set(false);
          this.flash('Información y foto principal de la sede actualizadas en vivo.');
          this.loadAdminData();
        },
        error: (err) => {
          this.savingVenue.set(false);
          this.flashError(err?.error?.message || 'No se pudo actualizar la sede.');
        }
      });
  }

  // ==========================================================
  // INTERACTIVE IMAGE FRAMING, VALIDATION & SIZE STUDIO
  // ==========================================================
  onHeroFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.openImageStudio(file, 'hero');
    input.value = '';
  }

  onGalleryFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.openImageStudio(file, 'gallery');
    input.value = '';
  }

  onDropGalleryFile(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.openImageStudio(file, 'gallery');
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(true);
  }

  private openImageStudio(file: File, target: StudioTarget): void {
    if (!file.type.startsWith('image/')) {
      this.flashError('Archivo inválido. Selecciona una imagen real (JPG, PNG o WebP).');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.flashError('El archivo original supera 25 MB. Elige una fotografía más ligera.');
      return;
    }

    this.cleanupStudioSource();
    const objUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      if (img.naturalWidth < 200 || img.naturalHeight < 200) {
        URL.revokeObjectURL(objUrl);
        this.flashError(
          `La imagen es demasiado pequeña (${img.naturalWidth}×${img.naturalHeight} px). Usa una foto de al menos 200×200 px para que no se vea borrosa.`
        );
        return;
      }

      this.sourceImage = img;
      this.sourceObjectUrl = objUrl;
      this.sourceDimensions.set({ w: img.naturalWidth, h: img.naturalHeight });
      this.studioTarget.set(target);

      // Pick smart default preset matching the exact display slot on the public page
      if (target === 'hero') {
        this.studioPreset.set('editorial-16-10');
      } else {
        const isFeatured = this.newGalleryForm.controls.featured.value;
        this.studioPreset.set(isFeatured ? 'editorial-16-10' : 'lookbook-vertical');
      }

      this.studioZoom.set(1);
      this.studioPanX.set(0);
      this.studioPanY.set(0);
      this.studioOpen.set(true);

      setTimeout(() => this.renderStudioPreview(), 25);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      this.flashError('La imagen está dañada o tiene un formato no compatible. Prueba con otra foto JPG, PNG o WebP.');
    };

    img.src = objUrl;
  }

  selectStudioPreset(presetId: ImagePresetId): void {
    this.studioPreset.set(presetId);
    this.studioPanX.set(0);
    this.studioPanY.set(0);
    setTimeout(() => this.renderStudioPreview(), 0);
  }

  onStudioTransformChange(): void {
    this.renderStudioPreview();
  }

  resetStudioFraming(): void {
    this.studioZoom.set(1);
    this.studioPanX.set(0);
    this.studioPanY.set(0);
    this.renderStudioPreview();
  }

  onCanvasPointerDown(event: PointerEvent): void {
    const canvas = this.studioCanvasRef?.nativeElement;
    if (!canvas) return;
    this.draggingCanvas = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragOriginPanX = this.studioPanX();
    this.dragOriginPanY = this.studioPanY();
    canvas.setPointerCapture?.(event.pointerId);
  }

  onCanvasPointerMove(event: PointerEvent): void {
    if (!this.draggingCanvas) return;
    const canvas = this.studioCanvasRef?.nativeElement;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const dxPct = ((event.clientX - this.dragStartX) / rect.width) * 180;
    const dyPct = ((event.clientY - this.dragStartY) / rect.height) * 180;
    this.studioPanX.set(Math.max(-100, Math.min(100, Math.round(this.dragOriginPanX - dxPct))));
    this.studioPanY.set(Math.max(-100, Math.min(100, Math.round(this.dragOriginPanY - dyPct))));
    this.renderStudioPreview();
  }

  onCanvasPointerUp(): void {
    this.draggingCanvas = false;
  }

  private renderStudioPreview(): void {
    const canvas = this.studioCanvasRef?.nativeElement;
    const img = this.sourceImage;
    if (!canvas || !img) return;

    const { w: outW, h: outH } = this.studioOutputSize();
    // Render preview at smooth display resolution (max 720px wide) with identical aspect ratio
    const previewScale = Math.min(1, 720 / outW);
    const cw = Math.max(160, Math.round(outW * previewScale));
    const ch = Math.max(120, Math.round(outH * previewScale));

    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;

    this.drawFramedImage(canvas, img, cw, ch);
  }

  private drawFramedImage(canvas: HTMLCanvasElement, img: HTMLImageElement, targetW: number, targetH: number): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0b0e15';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const baseScale = Math.max(targetW / srcW, targetH / srcH);
    const scale = baseScale * this.studioZoom();
    const drawW = srcW * scale;
    const drawH = srcH * scale;

    const maxShiftX = Math.max(0, (drawW - targetW) / 2);
    const maxShiftY = Math.max(0, (drawH - targetH) / 2);

    const offsetX = (targetW - drawW) / 2 - (this.studioPanX() / 100) * maxShiftX;
    const offsetY = (targetH - drawH) / 2 - (this.studioPanY() / 100) * maxShiftY;

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  confirmStudioAndUpload(): void {
    const t = this.token();
    const img = this.sourceImage;
    if (!t || !img) return;

    const target = this.studioTarget();
    const { w: outW, h: outH } = this.studioOutputSize();
    const presetOption = this.imagePresets.find((p) => p.id === this.studioPreset());

    if (target === 'hero') this.uploadingHero.set(true);
    else this.uploadingGallery.set(true);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = outW;
    exportCanvas.height = outH;
    this.drawFramedImage(exportCanvas, img, outW, outH);

    exportCanvas.toBlob(
      (blob) => {
        if (!blob) {
          this.uploadingHero.set(false);
          this.uploadingGallery.set(false);
          this.flashError('No se pudo procesar el encuadre de la imagen.');
          return;
        }

        const processedFile = new File([blob], `zafiro-${outW}x${outH}.jpg`, { type: 'image/jpeg' });
        const sizeKb = Math.max(1, Math.round(processedFile.size / 1024));

        this.api.uploadAdminImage(t, processedFile).subscribe({
          next: (res) => {
            this.lastUploadedInfo.set(`${outW} × ${outH} px · ${sizeKb} KB · ${res.storage}`);
            if (target === 'hero') {
              this.venueForm.patchValue({ heroImageUrl: res.url });
              this.uploadingHero.set(false);
              this.closeStudio();
              this.flash(`Foto principal lista (${outW}×${outH} px, ${sizeKb} KB). Haz clic en "Guardar Cambios de Sede".`);
            } else {
              const patch: { imageUrl: string; featured?: boolean } = { imageUrl: res.url };
              if (presetOption?.featuredMatch !== undefined) {
                patch.featured = presetOption.featuredMatch;
              }
              this.newGalleryForm.patchValue(patch);
              this.uploadingGallery.set(false);
              this.closeStudio();
              this.flash(`Foto subida con tamaño exacto (${outW}×${outH} px, ${sizeKb} KB). Completa título y publica.`);
            }
          },
          error: (err) => {
            this.uploadingHero.set(false);
            this.uploadingGallery.set(false);
            this.flashError(err?.error?.message || 'No se pudo subir la imagen al servidor.');
          }
        });
      },
      'image/jpeg',
      0.9
    );
  }

  closeStudio(): void {
    this.studioOpen.set(false);
    this.cleanupStudioSource();
  }

  private cleanupStudioSource(): void {
    if (this.sourceObjectUrl) {
      URL.revokeObjectURL(this.sourceObjectUrl);
      this.sourceObjectUrl = null;
    }
    this.sourceImage = null;
  }

  // ==========================================================
  // QUOTES, PACKAGES, ADDONS, GALLERY, DATES & USERS CRUD
  // ==========================================================
  clientReplyWhatsAppUrl(q: QuoteResponse): string {
    const digits = q.clientPhone.replace(/[^0-9]/g, '');
    const mxPhone = digits.length === 10 ? `52${digits}` : digits;
    const text = `Hola ${q.clientName}, te escribimos de Grupo Zafiro sobre tu cotización ${q.referenceCode} para ${q.venueName} (${q.eventDate}, ${q.guestCount} invitados).`;
    return `https://wa.me/${mxPhone}?text=${encodeURIComponent(text)}`;
  }

  updateStatus(id: number, event: Event): void {
    const t = this.token();
    if (!t) return;
    const status = (event.target as HTMLSelectElement).value as QuoteResponse['status'];
    this.api.updateQuoteStatus(t, id, status).subscribe({
      next: () => {
        this.flash('Estado de cotización actualizado.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo actualizar el estado.')
    });
  }

  togglePackageActive(pkg: EventPackage): void {
    const t = this.token();
    if (!t) return;
    this.api
      .updateAdminPackage(t, pkg.id, {
        venueSlug: pkg.venueSlug,
        name: pkg.name,
        category: pkg.category,
        badge: pkg.badge,
        subtitle: pkg.subtitle,
        basePrice: pkg.basePrice,
        depositAmount: pkg.depositAmount,
        minGuests: pkg.minGuests,
        maxGuests: pkg.maxGuests,
        durationHours: pkg.durationHours,
        includes: pkg.includes.length ? pkg.includes : ['Renta de espacio'],
        highlighted: pkg.highlighted,
        active: !pkg.active,
        displayOrder: pkg.displayOrder
      })
      .subscribe({
        next: () => {
          this.flash(`Paquete "${pkg.name}" ${!pkg.active ? 'activado' : 'ocultado'}.`);
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo cambiar el estado del paquete.')
      });
  }

  deletePackage(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminPackage(t, id).subscribe({
      next: () => {
        if (this.editingPackageId() === id) this.cancelPackageEdit();
        this.flash('Paquete eliminado.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo eliminar el paquete.')
    });
  }

  editPackage(pkg: EventPackage): void {
    this.editingPackageId.set(pkg.id);
    this.newPackageForm.patchValue({
      venueSlug: pkg.venueSlug,
      name: pkg.name,
      category: pkg.category,
      badge: pkg.badge || '',
      subtitle: pkg.subtitle,
      basePrice: pkg.basePrice,
      depositAmount: pkg.depositAmount,
      minGuests: pkg.minGuests,
      maxGuests: pkg.maxGuests,
      durationHours: pkg.durationHours || 5,
      displayOrder: pkg.displayOrder ?? 10,
      highlighted: pkg.highlighted ?? false,
      includesText: (pkg.includes || []).join('\n')
    });
    if (typeof document !== 'undefined') {
      document.getElementById('packageEditorForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  cancelPackageEdit(): void {
    this.editingPackageId.set(null);
    this.newPackageForm.reset({
      venueSlug: 'imperio-zafiro',
      name: '',
      category: 'Bodas & XV Años',
      badge: 'Ejemplo Personalizable',
      subtitle: '',
      basePrice: 25000,
      depositAmount: 4000,
      minGuests: 80,
      maxGuests: 180,
      durationHours: 5,
      displayOrder: 10,
      highlighted: false,
      includesText: 'Renta de espacio por 5 horas\nMobiliario y mantelería\nServicio de facturación'
    });
  }

  createPackage(): void {
    const t = this.token();
    if (!t) return;

    if (this.newPackageForm.invalid) {
      this.newPackageForm.markAllAsTouched();
      this.flashError('Revisa el formulario del paquete: completa nombre, categoría, descripción corta, precios e invitados válidos.');
      return;
    }

    const v = this.newPackageForm.getRawValue();
    const minG = Number(v.minGuests);
    const maxG = Number(v.maxGuests);
    const baseP = Number(v.basePrice);
    const depP = Number(v.depositAmount);
    const hours = Number(v.durationHours);

    if (Number.isNaN(minG) || Number.isNaN(maxG) || minG < 1 || maxG < 1) {
      this.flashError('Ingresa una capacidad de invitados válida (mínimo 1 persona).');
      return;
    }
    if (maxG < minG) {
      this.flashError('El máximo de invitados no puede ser menor al mínimo de invitados.');
      return;
    }
    if (Number.isNaN(baseP) || baseP < 0 || Number.isNaN(depP) || depP < 0) {
      this.flashError('El precio base y el apartado deben ser montos válidos (0 o mayor).');
      return;
    }
    if (Number.isNaN(hours) || hours < 1 || hours > 48) {
      this.flashError('La duración del evento debe estar entre 1 y 48 horas.');
      return;
    }

    const includes = v.includesText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .map((s) => (s.length > 220 ? s.slice(0, 220) : s))
      .slice(0, 30);

    if (includes.length === 0) {
      this.flashError('Escribe al menos una prestación en la lista "¿Qué incluye?".');
      return;
    }

    const payload = {
      venueSlug: v.venueSlug,
      name: v.name.trim(),
      category: v.category.trim(),
      badge: v.badge.trim(),
      subtitle: v.subtitle.trim(),
      basePrice: baseP,
      depositAmount: depP,
      minGuests: Math.round(minG),
      maxGuests: Math.round(maxG),
      durationHours: Math.round(hours),
      includes,
      highlighted: Boolean(v.highlighted),
      active: true,
      displayOrder: Number(v.displayOrder) || 10
    };

    this.savingPackage.set(true);
    const editId = this.editingPackageId();
    if (editId !== null) {
      const existing = this.packages().find((p) => p.id === editId);
      this.api
        .updateAdminPackage(t, editId, {
          ...payload,
          active: existing?.active ?? true
        })
        .subscribe({
          next: () => {
            this.savingPackage.set(false);
            this.flash(`Paquete "${payload.name}" actualizado correctamente.`);
            this.cancelPackageEdit();
            this.loadAdminData();
          },
          error: (err) => {
            this.savingPackage.set(false);
            this.flashError(err?.error?.message || 'Error al guardar los cambios del paquete.');
          }
        });
      return;
    }

    this.api.createAdminPackage(t, payload).subscribe({
      next: () => {
        this.savingPackage.set(false);
        this.flash(`Paquete "${payload.name}" creado y publicado correctamente.`);
        this.cancelPackageEdit();
        this.loadAdminData();
      },
      error: (err) => {
        this.savingPackage.set(false);
        this.flashError(err?.error?.message || 'No se pudo crear el paquete. Verifica los datos.');
      }
    });
  }

  toggleAddonActive(addon: PackageAddon): void {
    const t = this.token();
    if (!t) return;
    this.api
      .updateAdminAddon(t, addon.id, {
        venueSlug: addon.venueSlug || '',
        name: addon.name,
        description: addon.description,
        price: addon.price,
        pricingType: addon.pricingType,
        category: addon.category,
        active: !addon.active
      })
      .subscribe({
        next: () => {
          this.flash(`Extra "${addon.name}" actualizado.`);
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo actualizar el extra.')
      });
  }

  editAddon(addon: PackageAddon): void {
    this.editingAddonId.set(addon.id);
    this.newAddonForm.patchValue({
      name: addon.name,
      description: addon.description,
      price: addon.price,
      pricingType: addon.pricingType,
      category: addon.category
    });
  }

  cancelAddonEdit(): void {
    this.editingAddonId.set(null);
    this.newAddonForm.patchValue({ name: '', description: '', price: 2500 });
  }

  createAddon(): void {
    const t = this.token();
    if (!t) return;
    if (this.newAddonForm.invalid) {
      this.newAddonForm.markAllAsTouched();
      this.flashError('Completa nombre, categoría, precio y descripción del extra (mín. 3 caracteres).');
      return;
    }
    const v = this.newAddonForm.getRawValue();
    const payload = {
      venueSlug: '',
      name: v.name.trim(),
      description: v.description.trim(),
      price: Number(v.price),
      pricingType: v.pricingType,
      category: v.category.trim(),
      active: true
    };
    const editId = this.editingAddonId();
    if (editId !== null) {
      const existing = this.addons().find((a) => a.id === editId);
      this.api.updateAdminAddon(t, editId, { ...payload, active: existing?.active ?? true }).subscribe({
        next: () => {
          this.flash('Extra actualizado correctamente.');
          this.cancelAddonEdit();
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo actualizar el extra.')
      });
      return;
    }

    this.api.createAdminAddon(t, payload).subscribe({
      next: () => {
        this.flash('Extra creado correctamente.');
        this.cancelAddonEdit();
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo crear el extra.')
    });
  }

  deleteAddon(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminAddon(t, id).subscribe({
      next: () => {
        if (this.editingAddonId() === id) this.cancelAddonEdit();
        this.flash('Extra eliminado.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo eliminar el extra.')
    });
  }

  editGalleryItem(item: GalleryItem): void {
    this.editingGalleryId.set(item.id);
    this.newGalleryForm.patchValue({
      venueSlug: item.venueSlug,
      title: item.title,
      caption: item.caption,
      eventType: item.eventType,
      imageUrl: item.imageUrl,
      featured: item.featured,
      displayOrder: item.displayOrder ?? 20
    });
    if (typeof document !== 'undefined') {
      document.getElementById('galleryEditorForm')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  cancelGalleryEdit(): void {
    this.editingGalleryId.set(null);
    this.lastUploadedInfo.set(null);
    this.newGalleryForm.reset({
      venueSlug: 'imperio-zafiro',
      title: '',
      caption: '',
      eventType: 'Boda',
      imageUrl: '',
      featured: false,
      displayOrder: 20
    });
  }

  createGalleryItem(): void {
    const t = this.token();
    if (!t) return;
    if (this.newGalleryForm.invalid) {
      this.newGalleryForm.markAllAsTouched();
      this.flashError('Primero sube una foto (o pega su URL válida) y completa título y descripción.');
      return;
    }
    const v = this.newGalleryForm.getRawValue();
    const payload = {
      venueSlug: v.venueSlug,
      title: v.title.trim(),
      caption: v.caption.trim(),
      eventType: v.eventType.trim(),
      imageUrl: v.imageUrl.trim(),
      featured: Boolean(v.featured),
      displayOrder: Number(v.displayOrder) || 20
    };

    const editId = this.editingGalleryId();
    if (editId !== null) {
      this.api.updateAdminGalleryItem(t, editId, payload).subscribe({
        next: () => {
          this.flash('Fotografía de galería actualizada en vivo.');
          this.cancelGalleryEdit();
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo actualizar la fotografía.')
      });
      return;
    }

    this.api.createAdminGalleryItem(t, payload).subscribe({
      next: () => {
        this.flash('Foto publicada en la galería en vivo.');
        this.cancelGalleryEdit();
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo publicar la foto.')
    });
  }

  deleteGalleryItem(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminGalleryItem(t, id).subscribe({
      next: () => {
        if (this.editingGalleryId() === id) this.cancelGalleryEdit();
        this.flash('Foto eliminada de la galería.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo eliminar la foto.')
    });
  }

  addDate(): void {
    const t = this.token();
    if (!t) return;
    if (this.newDateForm.invalid) {
      this.flashError('Selecciona la sede y la fecha que deseas bloquear o apartar.');
      return;
    }
    this.api.addAdminDate(t, this.newDateForm.getRawValue()).subscribe({
      next: () => {
        this.flash('Fecha apartada registrada.');
        this.newDateForm.patchValue({ eventDate: '', note: '' });
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo registrar la fecha.')
    });
  }

  deleteDate(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminDate(t, id).subscribe({
      next: () => {
        this.flash('Fecha liberada.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo liberar la fecha.')
    });
  }

  createAdminUser(): void {
    const t = this.token();
    if (!t || this.newAdminUserForm.invalid) {
      this.flashError('Ingresa un correo válido y contraseña de al menos 10 caracteres.');
      return;
    }
    this.api.createAdminUser(t, this.newAdminUserForm.getRawValue()).subscribe({
      next: () => {
        this.flash('Cuenta administrativa autorizada.');
        this.newAdminUserForm.reset({ email: '', password: '', role: 'ADMIN' });
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se pudo crear la cuenta.')
    });
  }

  deleteAdminUser(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminUser(t, id).subscribe({
      next: () => {
        this.flash('Acceso revocado.');
        this.loadAdminData();
      },
      error: (err) => this.flashError(err?.error?.message || 'No se puede eliminar esa cuenta.')
    });
  }

  formatMxn(val: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format(val);
  }

  private flash(msg: string): void {
    this.errorMessage.set(null);
    this.actionMessage.set(msg);
    setTimeout(() => this.actionMessage.set(null), 4800);
  }

  private flashError(msg: string): void {
    this.actionMessage.set(null);
    this.errorMessage.set(msg);
    setTimeout(() => this.errorMessage.set(null), 5500);
  }
}
