import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type CardThemeId = 'zafiro-imperial' | 'jardin-botanico' | 'oro-obsidiana' | 'piscina-aqua';

interface CardTheme {
  id: CardThemeId;
  label: string;
  bg: string;
  ink: string;
  accent: string;
  sub: string;
  img: string;
}

@Component({
  selector: 'app-invitation-studio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="inv-shell">
      <div class="inv-controls">
        <span class="mini-eyebrow">Detalle Digital</span>
        <h3>Crea tu <em>Save the Date</em></h3>
        <p class="inv-desc">
          Previsualiza cómo luciría la invitación digital de tu evento y descárgala gratis en alta calidad (1080×1350 px) para Instagram o WhatsApp.
        </p>

        <div class="field">
          <label for="invTitle">Título o nombre de festejados</label>
          <input id="invTitle" type="text" [(ngModel)]="titleText" maxlength="42" placeholder="Ej. Sofía & Mateo" />
        </div>

        <div class="field-row">
          <div class="field">
            <label for="invEvent">Tipo de evento</label>
            <select id="invEvent" [(ngModel)]="eventLabel">
              <option value="Nuestra Boda">Nuestra Boda</option>
              <option value="Mis XV Años">Mis XV Años</option>
              <option value="Bautizo">Bautizo</option>
              <option value="Posada de Gala">Posada de Gala</option>
              <option value="Aniversario">Aniversario</option>
            </select>
          </div>
          <div class="field">
            <label for="invDate">Fecha</label>
            <input id="invDate" type="date" [(ngModel)]="eventDate" />
          </div>
        </div>

        <div class="field">
          <label for="invVenue">Sede Zafiro</label>
          <select id="invVenue" [(ngModel)]="venueSlug">
            <option value="imperio-zafiro">Imperio Zafiro · Av. Eclipse #3135</option>
            <option value="campestre-zafiro">Campestre Zafiro · Magisterio Nacional #3251</option>
            <option value="piscina-zafiro">Piscina Zafiro · Área Refrigerada y Alberca</option>
          </select>
        </div>

        <div class="theme-row">
          @for (t of themes; track t.id) {
            <button type="button" class="tpl-btn" [class.active]="activeThemeId() === t.id" (click)="activeThemeId.set(t.id)">
              {{ t.label }}
            </button>
          }
        </div>

        <button type="button" class="btn-gold full-btn" (click)="downloadPng()">
          {{ downloaded() ? '¡Descargada en HD ✓' : 'Descargar Invitación PNG (HD)' }}
        </button>
      </div>

      <div class="inv-preview-wrap">
        <div class="inv-pedestal facet-frame">
          <div
            class="inv-card"
            [style.background-image]="'linear-gradient(180deg, rgba(11,12,16,0.22), rgba(11,12,16,0.72)), url(' + currentTheme().img + ')'"
            [style.color]="currentTheme().ink"
            [style.border-color]="currentTheme().accent"
          >
            <div class="inv-inner-frame" [style.border-color]="currentTheme().accent">
              <span class="inv-kicker" [style.color]="currentTheme().accent">SAVE THE DATE · CULIACÁN</span>
              <span class="inv-event">{{ eventLabel }}</span>
              <h4 class="inv-names">{{ titleText || 'Tu Celebración' }}</h4>
              <div class="inv-gem" [style.color]="currentTheme().accent">─── ◆ ───</div>
              <strong class="inv-date tabular-nums">{{ formattedDate() }}</strong>
              <span class="inv-venue">{{ venueDisplay() }}</span>
              <small class="inv-address">{{ venueAddress() }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .inv-shell {
      position: relative;
      background: var(--bg-card-solid);
      border: 1px solid var(--border-subtle);
      border-top: 2px solid var(--accent-gold);
      border-radius: 3px;
      box-shadow: var(--shadow-soft);
      padding: clamp(1.5rem, 3.5vw, 2.75rem);
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 2.5rem;
      align-items: center;
    }

    .inv-controls {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;

      h3 {
        margin: 0;
        font-size: clamp(2rem, 3.5vw, 2.6rem);

        em {
          font-style: italic;
          color: var(--accent-secondary);
        }
      }
    }

    .mini-eyebrow {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.68rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent-secondary);
    }

    .inv-desc {
      margin: 0;
      font-size: 0.92rem;
      color: var(--text-secondary);
      line-height: 1.55;
    }

    .field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;

      label {
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-secondary);
      }

      input,
      select {
        min-height: 44px;
        padding: 0.6rem 0.85rem;
        border-radius: 12px;
        border: 1px solid var(--border-subtle);
        background: var(--bg-card-solid);
        color: var(--text-primary);
      }
    }

    .theme-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .tpl-btn {
      min-height: 40px;
      padding: 0.45rem 0.95rem;
      border-radius: 999px;
      border: 1px solid var(--border-subtle);
      background: var(--bg-card-solid);
      color: var(--text-secondary);
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;

      &.active {
        background: var(--bg-contrast);
        color: #e4c788;
        border-color: var(--accent-gold);
      }
    }

    .full-btn {
      width: 100%;
    }

    .inv-preview-wrap {
      display: flex;
      justify-content: center;
    }

    .inv-pedestal {
      width: min(392px, 100%);
      padding: 1.1rem;
      border-radius: 4px;
      background: var(--surface-tint);
      border: 1px solid var(--border-subtle);
      display: flex;
      justify-content: center;
    }

    .inv-card {
      width: 100%;
      aspect-ratio: 4 / 5;
      border-radius: 3px;
      background-size: cover;
      background-position: center;
      border: 2px solid;
      padding: 14px;
      box-shadow: 0 28px 60px -22px rgba(11, 12, 16, 0.5);
      display: flex;
      transition: background-image 0.35s ease, transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .inv-pedestal:hover .inv-card {
      transform: translateY(-4px);
    }

    .inv-inner-frame {
      flex: 1;
      border: 1px solid;
      border-radius: 14px;
      padding: 1.5rem 1.25rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 0.6rem;
      background: rgba(11, 12, 16, 0.28);
      -webkit-backdrop-filter: blur(2px);
      backdrop-filter: blur(2px);
    }

    .inv-kicker {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.64rem;
      letter-spacing: 0.2em;
    }

    .inv-event {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 1.3rem;
      opacity: 0.9;
    }

    .inv-names {
      margin: 0;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: clamp(2rem, 4vw, 2.7rem);
      line-height: 1.04;
      font-weight: 700;
    }

    .inv-gem {
      font-size: 0.72rem;
      letter-spacing: 0.1em;
    }

    .inv-date {
      font-size: 1.02rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .inv-venue {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.76rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .inv-address {
      font-size: 0.74rem;
      opacity: 0.85;
    }

    @media (max-width: 900px) {
      .inv-shell {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 520px) {
      .field-row {
        grid-template-columns: 1fr;
      }

      .inv-pedestal {
        padding: 0.7rem;
      }
    }
  `]
})
export class InvitationStudioComponent {
  titleText = 'Sofía & Mateo';
  eventLabel = 'Nuestra Boda';
  eventDate = '2027-05-15';
  venueSlug: 'imperio-zafiro' | 'campestre-zafiro' | 'piscina-zafiro' = 'imperio-zafiro';

  readonly activeThemeId = signal<CardThemeId>('oro-obsidiana');
  readonly downloaded = signal(false);

  readonly themes: CardTheme[] = [
    {
      id: 'oro-obsidiana',
      label: 'Oro & Obsidiana',
      bg: '#0B0C10',
      ink: '#F8F5EE',
      accent: '#E4C788',
      sub: '#CBD5E1',
      img: '/assets/images/brand/sapphire-obsidian-art.jpg'
    },
    {
      id: 'zafiro-imperial',
      label: 'Zafiro Imperial',
      bg: '#0E1E54',
      ink: '#FFFFFF',
      accent: '#E4C788',
      sub: '#DBEAFE',
      img: '/assets/images/venues/imperio/imperio-04.jpg'
    },
    {
      id: 'jardin-botanico',
      label: 'Seda & Jardín',
      bg: '#1D4E3E',
      ink: '#F8F5EE',
      accent: '#F0DFB8',
      sub: '#E2E8F0',
      img: '/assets/images/venues/campestre/campestre-06.jpg'
    },
    {
      id: 'piscina-aqua',
      label: 'Piscina Aqua',
      bg: '#0C4A6E',
      ink: '#F0F9FF',
      accent: '#7DD3FC',
      sub: '#BAE6FD',
      img: '/assets/images/venues/piscina/piscina-02.jpg'
    }
  ];

  readonly currentTheme = computed(
    () => this.themes.find((t) => t.id === this.activeThemeId()) ?? this.themes[0]
  );

  venueDisplay(): string {
    if (this.venueSlug === 'piscina-zafiro') return 'Piscina Zafiro';
    return this.venueSlug === 'campestre-zafiro'
      ? 'Salón Campestre Zafiro'
      : 'Salón Imperio Zafiro';
  }

  venueAddress(): string {
    if (this.venueSlug === 'piscina-zafiro') {
      return 'Dentro de Imperio Zafiro · Av. Eclipse #3135, Culiacán';
    }
    return this.venueSlug === 'campestre-zafiro'
      ? 'Magisterio Nacional #3251 · Culiacán, Sin.'
      : 'Av. Eclipse #3135 · Culiacán, Sin.';
  }

  formattedDate(): string {
    if (!this.eventDate) return 'Fecha por confirmar';
    const [y, m, d] = this.eventDate.split('-');
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${Number(d)} de ${months[Number(m) - 1] ?? m} · ${y}`;
  }

  downloadPng(): void {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = this.currentTheme();
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, theme.bg);
    grad.addColorStop(1, '#090D1F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle luxury border frame
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, 968, 1238);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(76, 76, 928, 1198);

    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accent;
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('SAVE THE DATE  ·  CULIACÁN', 540, 270);

    ctx.fillStyle = theme.ink;
    ctx.font = 'italic 54px Georgia, serif';
    ctx.fillText(this.eventLabel, 540, 440);

    ctx.font = '700 84px Georgia, serif';
    ctx.fillText(this.titleText || 'Tu Celebración', 540, 590);

    ctx.fillStyle = theme.accent;
    ctx.font = '400 32px Georgia, serif';
    ctx.fillText('────────  ◆  ────────', 540, 690);

    ctx.fillStyle = theme.ink;
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText(this.formattedDate().toUpperCase(), 540, 810);

    ctx.fillStyle = theme.accent;
    ctx.font = '600 34px Georgia, serif';
    ctx.fillText(this.venueDisplay().toUpperCase(), 540, 960);

    ctx.fillStyle = theme.sub;
    ctx.font = '400 26px sans-serif';
    ctx.fillText(this.venueAddress(), 540, 1015);
    ctx.fillText('WhatsApp Oficial: +52 667 198 4514', 540, 1140);

    const link = document.createElement('a');
    link.download = `grupo-zafiro-${this.venueSlug}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    this.downloaded.set(true);
    setTimeout(() => this.downloaded.set(false), 2600);
  }
}
