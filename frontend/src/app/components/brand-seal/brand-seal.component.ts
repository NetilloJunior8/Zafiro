import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-brand-seal',
  standalone: true,
  template: `
    @if (variant === 'imperio') {
      <span class="logo-mount" [class.force-light]="tone === 'light'" [class.force-dark]="tone === 'dark'">
        <img
          src="/assets/images/logos/imperio-original.png"
          alt="Imperio Zafiro · Salón de Eventos"
          class="seal-img seal-imperio"
        />
      </span>
    } @else if (variant === 'campestre') {
      <span class="logo-mount" [class.force-light]="tone === 'light'" [class.force-dark]="tone === 'dark'">
        <img
          src="/assets/images/logos/campestre-original.png"
          alt="Zafiro Campestre"
          class="seal-img seal-campestre"
        />
      </span>
    } @else if (variant === 'piscina') {
      <span class="logo-mount logo-mount-circle" [class.force-light]="tone === 'light'" [class.force-dark]="tone === 'dark'">
        <img
          src="/assets/images/logos/piscina-original.png"
          alt="Piscina Zafiro"
          class="seal-img seal-piscina"
        />
      </span>
    } @else {
      <div class="trio-seal-lockup" [class.force-light]="tone === 'light'" [class.force-dark]="tone === 'dark'">
        <span class="logo-mount trio-item">
          <img src="/assets/images/logos/imperio-original.png" alt="Imperio Zafiro" class="seal-img seal-imperio" />
        </span>
        <span class="trio-sep" aria-hidden="true"></span>
        <span class="logo-mount trio-item">
          <img src="/assets/images/logos/campestre-original.png" alt="Zafiro Campestre" class="seal-img seal-campestre" />
        </span>
        <span class="trio-sep" aria-hidden="true"></span>
        <span class="logo-mount logo-mount-circle trio-item">
          <img src="/assets/images/logos/piscina-original.png" alt="Piscina Zafiro" class="seal-img seal-piscina" />
        </span>
      </div>
    }
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      line-height: 0;
    }

    .logo-mount {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--logo-mount-bg, transparent);
      padding: var(--logo-mount-pad, 0);
      border-radius: 14px;
      border: var(--logo-mount-border, 1px solid transparent);
      box-shadow: var(--logo-mount-shadow, none);
      transition: background-color 0.35s ease, border-color 0.35s ease, padding 0.35s ease;
    }

    .logo-mount-circle {
      border-radius: 999px;
      padding: var(--logo-circle-pad, 2px);
    }

    .logo-mount.force-light {
      background: rgba(255, 255, 255, 0.96);
      padding: 0.42rem 0.85rem;
      border-color: rgba(212, 176, 106, 0.42);
      box-shadow: 0 12px 26px -12px rgba(0, 0, 0, 0.45);
    }

    .logo-mount-circle.force-light {
      padding: 0.2rem;
    }

    .seal-img {
      display: block;
      object-fit: contain;
      height: var(--seal-h, 52px);
      width: auto;
      max-width: 100%;
    }

    .seal-imperio {
      height: var(--seal-h-imperio, var(--seal-h, 46px));
    }

    .seal-campestre {
      height: var(--seal-h-campestre, var(--seal-h, 56px));
    }

    .seal-piscina {
      height: var(--seal-h-piscina, var(--seal-h, 58px));
      border-radius: 999px;
    }

    .trio-seal-lockup {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 0.85rem;
    }

    .trio-sep {
      width: 1px;
      height: 36px;
      background: var(--border-accent);
      opacity: 0.65;
    }

    @media (max-width: 560px) {
      .trio-seal-lockup {
        gap: 0.55rem;
      }

      .trio-sep {
        height: 26px;
      }
    }
  `]
})
export class BrandSealComponent {
  @Input() variant: 'imperio' | 'campestre' | 'piscina' | 'trio' = 'imperio';
  @Input() tone: 'auto' | 'light' | 'dark' = 'auto';
}
