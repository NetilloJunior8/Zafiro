import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-page.component.html',
  styleUrl: './admin-page.component.scss'
})
export class AdminPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);

  readonly token = signal<string | null>(null);
  readonly emailLabel = signal<string>('');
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
  readonly selectedVenueId = signal<number | null>(null);

  readonly uploadingGallery = signal(false);
  readonly uploadingHero = signal(false);
  readonly dragActive = signal(false);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  readonly venueForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    shortName: ['', [Validators.required, Validators.minLength(3)]],
    tagline: ['', [Validators.required]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    address: ['', [Validators.required]],
    city: ['', [Validators.required]],
    phone: ['', [Validators.required]],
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
    name: ['', [Validators.required, Validators.minLength(3)]],
    category: ['Bodas & XV Años', [Validators.required]],
    badge: ['Ejemplo Personalizable'],
    subtitle: ['', [Validators.required]],
    basePrice: [25000, [Validators.required, Validators.min(1000)]],
    depositAmount: [4000, [Validators.required, Validators.min(0)]],
    minGuests: [80, [Validators.required, Validators.min(10)]],
    maxGuests: [180, [Validators.required, Validators.min(10)]],
    durationHours: [5, [Validators.required, Validators.min(1)]],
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
    title: ['', [Validators.required, Validators.minLength(3)]],
    caption: ['', [Validators.required, Validators.minLength(3)]],
    eventType: ['Boda', [Validators.required]],
    imageUrl: ['', [Validators.required]],
    featured: [false]
  });

  readonly newAdminUserForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(10)]],
    role: ['EDITOR', [Validators.required]]
  });

  ngOnInit(): void {
    if (typeof sessionStorage !== 'undefined') {
      const saved = sessionStorage.getItem('zafiro_admin_jwt');
      const savedEmail = sessionStorage.getItem('zafiro_admin_email');
      if (saved) {
        this.token.set(saved);
        this.emailLabel.set(savedEmail || '');
        this.loadAdminData();
      }
    }
  }

  login(): void {
    this.loginError.set(null);
    if (this.loginForm.invalid) {
      this.loginError.set('Ingresa un correo electrónico válido y tu contraseña.');
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    this.loggingIn.set(true);
    this.api.login(email, password).subscribe({
      next: (res) => {
        this.token.set(res.token);
        const identity = res.email || res.username;
        this.emailLabel.set(identity);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('zafiro_admin_jwt', res.token);
          sessionStorage.setItem('zafiro_admin_email', identity);
        }
        this.loginForm.patchValue({ password: '' });
        this.loggingIn.set(false);
        this.loadAdminData();
      },
      error: (err) => {
        this.loginError.set(err?.error?.message || 'Credenciales inválidas.');
        this.loggingIn.set(false);
      }
    });
  }

  logout(): void {
    this.token.set(null);
    this.dashboard.set(null);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('zafiro_admin_jwt');
      sessionStorage.removeItem('zafiro_admin_email');
    }
  }

  loadAdminData(): void {
    const t = this.token();
    if (!t) return;
    forkJoin({
      config: this.api.getAdminConfig(t),
      dashboard: this.api.getAdminDashboard(t),
      venues: this.api.getAdminVenues(t),
      quotes: this.api.getAdminQuotes(t),
      packages: this.api.getAdminPackages(t),
      addons: this.api.getAdminAddons(t),
      gallery: this.api.getAdminGallery(t),
      dates: this.api.getAdminDates(t),
      users: this.api.getAdminUsers(t),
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
        this.adminUsers.set(data.users);
        this.securityEvents.set(data.security);

        const currentVenueId = this.selectedVenueId();
        const activeVenue = data.venues.find((v) => v.id === currentVenueId) ?? data.venues[0];
        if (activeVenue) {
          this.selectVenueForEdit(activeVenue);
        }
      },
      error: () => {
        this.logout();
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
    if (!t || id === null || this.venueForm.invalid) return;
    const v = this.venueForm.getRawValue();
    const features = v.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    this.api
      .updateAdminVenue(t, id, {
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
        minCapacity: Number(v.minCapacity),
        maxCapacity: Number(v.maxCapacity),
        areaType: v.areaType,
        heroImageUrl: v.heroImageUrl,
        features
      })
      .subscribe({
        next: () => {
          this.flash('Información de la sede actualizada en vivo.');
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo actualizar la sede.')
      });
  }

  onHeroFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadFile(file, 'hero');
    input.value = '';
  }

  onGalleryFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadFile(file, 'gallery');
    input.value = '';
  }

  onDropGalleryFile(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.uploadFile(file, 'gallery');
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(true);
  }

  private uploadFile(file: File, target: 'hero' | 'gallery'): void {
    const t = this.token();
    if (!t) return;
    if (target === 'hero') this.uploadingHero.set(true);
    else this.uploadingGallery.set(true);

    this.api.uploadAdminImage(t, file).subscribe({
      next: (res) => {
        if (target === 'hero') {
          this.venueForm.patchValue({ heroImageUrl: res.url });
          this.uploadingHero.set(false);
          this.flash(`Foto principal subida (${res.storage}). Presiona "Guardar Cambios de Sede".`);
        } else {
          this.newGalleryForm.patchValue({ imageUrl: res.url });
          this.uploadingGallery.set(false);
          this.flash(`Imagen verificada y subida (${res.storage}). Completa título y guarda.`);
        }
      },
      error: (err) => {
        this.uploadingHero.set(false);
        this.uploadingGallery.set(false);
        this.flashError(err?.error?.message || 'Archivo rechazado. Sube una imagen JPG, PNG o WebP válida.');
      }
    });
  }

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
      }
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
        includes: pkg.includes,
        highlighted: pkg.highlighted,
        active: !pkg.active,
        displayOrder: pkg.displayOrder
      })
      .subscribe({
        next: () => {
          this.flash(`Paquete ${pkg.name} actualizado.`);
          this.loadAdminData();
        }
      });
  }

  deletePackage(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminPackage(t, id).subscribe({
      next: () => {
        this.flash('Paquete eliminado.');
        this.loadAdminData();
      }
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
      durationHours: pkg.durationHours,
      includesText: pkg.includes.join('\n')
    });
  }

  cancelPackageEdit(): void {
    this.editingPackageId.set(null);
    this.newPackageForm.patchValue({
      name: '',
      subtitle: '',
      badge: 'Ejemplo Personalizable',
      basePrice: 25000,
      depositAmount: 4000
    });
  }

  createPackage(): void {
    const t = this.token();
    if (!t || this.newPackageForm.invalid) return;
    const v = this.newPackageForm.getRawValue();
    const includes = v.includesText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const payload = {
      venueSlug: v.venueSlug,
      name: v.name,
      category: v.category,
      badge: v.badge,
      subtitle: v.subtitle,
      basePrice: Number(v.basePrice),
      depositAmount: Number(v.depositAmount),
      minGuests: Number(v.minGuests),
      maxGuests: Number(v.maxGuests),
      durationHours: Number(v.durationHours),
      includes: includes.length ? includes : ['Renta de espacio'],
      highlighted: false,
      active: true,
      displayOrder: 10
    };

    const editId = this.editingPackageId();
    if (editId !== null) {
      const existing = this.packages().find((p) => p.id === editId);
      this.api
        .updateAdminPackage(t, editId, {
          ...payload,
          highlighted: existing?.highlighted ?? false,
          active: existing?.active ?? true,
          displayOrder: existing?.displayOrder ?? 10
        })
        .subscribe({
          next: () => {
            this.flash('Paquete actualizado correctamente.');
            this.cancelPackageEdit();
            this.loadAdminData();
          }
        });
      return;
    }

    this.api.createAdminPackage(t, payload).subscribe({
      next: () => {
        this.flash('Paquete creado correctamente.');
        this.cancelPackageEdit();
        this.loadAdminData();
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
          this.flash(`Extra ${addon.name} actualizado.`);
          this.loadAdminData();
        }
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
    if (!t || this.newAddonForm.invalid) return;
    const v = this.newAddonForm.getRawValue();
    const payload = {
      venueSlug: '',
      name: v.name,
      description: v.description,
      price: Number(v.price),
      pricingType: v.pricingType,
      category: v.category,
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
        }
      });
      return;
    }

    this.api.createAdminAddon(t, payload).subscribe({
      next: () => {
        this.flash('Extra creado correctamente.');
        this.cancelAddonEdit();
        this.loadAdminData();
      }
    });
  }

  deleteAddon(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminAddon(t, id).subscribe({
      next: () => {
        this.flash('Extra eliminado.');
        this.loadAdminData();
      }
    });
  }

  createGalleryItem(): void {
    const t = this.token();
    if (!t || this.newGalleryForm.invalid) {
      this.flashError('Sube una imagen o escribe una URL válida y completa título y descripción.');
      return;
    }
    const v = this.newGalleryForm.getRawValue();
    this.api
      .createAdminGalleryItem(t, {
        venueSlug: v.venueSlug,
        title: v.title,
        caption: v.caption,
        eventType: v.eventType,
        imageUrl: v.imageUrl,
        featured: v.featured,
        displayOrder: 20
      })
      .subscribe({
        next: () => {
          this.flash('Foto agregada a la galería en vivo.');
          this.newGalleryForm.patchValue({ title: '', caption: '', imageUrl: '', featured: false });
          this.loadAdminData();
        },
        error: (err) => this.flashError(err?.error?.message || 'No se pudo agregar la foto.')
      });
  }

  deleteGalleryItem(id: number): void {
    const t = this.token();
    if (!t) return;
    this.api.deleteAdminGalleryItem(t, id).subscribe({
      next: () => {
        this.flash('Foto eliminada de la galería.');
        this.loadAdminData();
      }
    });
  }

  addDate(): void {
    const t = this.token();
    if (!t || this.newDateForm.invalid) return;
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
      }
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
        this.newAdminUserForm.reset({ email: '', password: '', role: 'EDITOR' });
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
    setTimeout(() => this.actionMessage.set(null), 4000);
  }

  private flashError(msg: string): void {
    this.actionMessage.set(null);
    this.errorMessage.set(msg);
    setTimeout(() => this.errorMessage.set(null), 4500);
  }
}
