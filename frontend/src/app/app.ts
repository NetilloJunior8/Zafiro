import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { ThemeService } from './services/theme.service';
import { BrandTheme } from './models/zafiro.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  readonly themeService = inject(ThemeService);

  @ViewChild('progressBar') private progressBarRef?: ElementRef<HTMLDivElement>;
  @ViewChild('cursorHalo') private cursorHaloRef?: ElementRef<HTMLDivElement>;

  readonly mobileMenuOpen = signal(false);
  readonly isScrolled = signal(false);
  readonly showMobileDock = signal(false);
  readonly activeSection = signal<string>('');
  readonly showVeil = signal(false);

  private scrollRaf: number | null = null;
  private cursorRaf: number | null = null;
  private targetX = -100;
  private targetY = -100;
  private currentX = -100;
  private currentY = -100;
  private cursorActive = false;
  private sectionObserver?: IntersectionObserver;
  private routerSub?: Subscription;
  private readonly observedIds = ['salones', 'comparador', 'paquetes', 'galeria', 'contacto'];

  private readonly onScrollPassive = (): void => {
    if (this.scrollRaf !== null) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = null;
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

      if (this.progressBarRef?.nativeElement) {
        this.progressBarRef.nativeElement.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const scrolledNow = scrollY > 28;
      if (scrolledNow !== this.isScrolled()) {
        this.ngZone.run(() => this.isScrolled.set(scrolledNow));
      }

      const dockNow = scrollY > 420;
      if (dockNow !== this.showMobileDock()) {
        this.ngZone.run(() => this.showMobileDock.set(dockNow));
      }
    });
  };

  private readonly onPointerMovePassive = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.targetX = event.clientX;
    this.targetY = event.clientY;

    const halo = this.cursorHaloRef?.nativeElement;
    if (halo) {
      if (!this.cursorActive) {
        this.cursorActive = true;
        this.currentX = this.targetX;
        this.currentY = this.targetY;
        halo.classList.add('visible');
      }
      const targetEl = event.target as HTMLElement | null;
      const interactive = targetEl?.closest('a, button, [role="button"], select, input[type="range"]');
      halo.classList.toggle('hovered', Boolean(interactive));
    }

    if (this.cursorRaf === null) {
      this.cursorRaf = requestAnimationFrame(this.stepCursor);
    }
  };

  private readonly stepCursor = (): void => {
    this.currentX += (this.targetX - this.currentX) * 0.22;
    this.currentY += (this.targetY - this.currentY) * 0.22;

    const halo = this.cursorHaloRef?.nativeElement;
    if (halo) {
      halo.style.transform = `translate3d(${this.currentX.toFixed(1)}px, ${this.currentY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }

    if (Math.abs(this.targetX - this.currentX) > 0.4 || Math.abs(this.targetY - this.currentY) > 0.4) {
      this.cursorRaf = requestAnimationFrame(this.stepCursor);
    } else {
      this.cursorRaf = null;
    }
  };

  private readonly onDocLeave = (): void => {
    this.cursorActive = false;
    this.cursorHaloRef?.nativeElement.classList.remove('visible', 'hovered');
  };

  ngOnInit(): void {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && !sessionStorage.getItem('zafiro_veil_seen')) {
      sessionStorage.setItem('zafiro_veil_seen', '1');
      this.showVeil.set(true);
      setTimeout(() => this.showVeil.set(false), 780);
    }
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.onScrollPassive, { passive: true });
      window.addEventListener('pointermove', this.onPointerMovePassive, { passive: true });
      document.addEventListener('mouseleave', this.onDocLeave);
      this.setupSectionObserver();
    });

    this.routerSub = this.router.events
      .pipe(filter((ev) => ev instanceof NavigationEnd))
      .subscribe(() => {
        setTimeout(() => this.setupSectionObserver(), 180);
      });
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onScrollPassive);
      window.removeEventListener('pointermove', this.onPointerMovePassive);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('mouseleave', this.onDocLeave);
    }
    if (this.scrollRaf !== null) cancelAnimationFrame(this.scrollRaf);
    if (this.cursorRaf !== null) cancelAnimationFrame(this.cursorRaf);
    this.sectionObserver?.disconnect();
    this.routerSub?.unsubscribe();
  }

  private setupSectionObserver(): void {
    if (typeof IntersectionObserver === 'undefined' || typeof document === 'undefined') return;
    this.sectionObserver?.disconnect();

    const targets = this.observedIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (!targets.length) {
      if (this.activeSection()) {
        this.ngZone.run(() => this.activeSection.set(''));
      }
      return;
    }

    this.sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id && visible.target.id !== this.activeSection()) {
          this.ngZone.run(() => this.activeSection.set(visible.target.id));
        }
      },
      { rootMargin: '-28% 0px -55% 0px', threshold: [0.05, 0.2, 0.4] }
    );

    for (const el of targets) {
      this.sectionObserver.observe(el);
    }
  }

  @HostListener('window:keydown', ['$event'])
  onSecretShortcut(event: KeyboardEvent): void {
    // Discreet admin shortcut: Ctrl + Shift + Z
    if (event.ctrlKey && event.shiftKey && (event.key === 'Z' || event.key === 'z')) {
      event.preventDefault();
      this.closeMenu();
      this.router.navigateByUrl('/acceso-privado');
    }
  }

  setTheme(theme: BrandTheme): void {
    this.themeService.setTheme(theme);
  }

  toggleMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  scrollToQuote(event: Event): void {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('cotizador');
    if (el) {
      event.preventDefault();
      this.closeMenu();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
