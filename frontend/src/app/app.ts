import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { ThemeService } from './services/theme.service';
import { BrandTheme } from './models/zafiro.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private readonly router = inject(Router);
  readonly themeService = inject(ThemeService);
  readonly mobileMenuOpen = signal(false);
  readonly scrollProgress = signal(0);
  readonly isScrolled = signal(false);

  // First-visit silky Brand Reveal Veil
  readonly showVeil = signal(false);

  // Subtle desktop-only Cursor Halo
  readonly cursorX = signal(-100);
  readonly cursorY = signal(-100);
  readonly cursorVisible = signal(false);

  ngOnInit(): void {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && !sessionStorage.getItem('zafiro_veil_seen')) {
      sessionStorage.setItem('zafiro_veil_seen', '1');
      this.showVeil.set(true);
      setTimeout(() => this.showVeil.set(false), 720);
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

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    this.isScrolled.set(scrollY > 28);
    this.scrollProgress.set(docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0);
  }

  @HostListener('window:pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    this.cursorX.set(event.clientX);
    this.cursorY.set(event.clientY);
    if (!this.cursorVisible()) this.cursorVisible.set(true);
  }

  @HostListener('document:mouseleave')
  onMouseLeave(): void {
    this.cursorVisible.set(false);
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
}
