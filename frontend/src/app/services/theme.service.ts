import { Injectable, effect, signal } from '@angular/core';
import { BrandTheme } from '../models/zafiro.models';

const THEME_META_COLORS: Record<BrandTheme, string> = {
  grupo: '#F6F3EC',
  'imperio-zafiro': '#0B0C10',
  'campestre-zafiro': '#EFF4FB',
  'piscina-zafiro': '#F0F9FF'
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly activeTheme = signal<BrandTheme>('grupo');

  constructor() {
    effect(() => {
      const theme = this.activeTheme();
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', theme);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', THEME_META_COLORS[theme]);
        }
      }
    });
  }

  setTheme(theme: BrandTheme): void {
    this.activeTheme.set(theme);
  }
}
