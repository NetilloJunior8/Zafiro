import { Component, EventEmitter, Output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VenueSlug } from '../../models/zafiro.models';
import { BrandSealComponent } from '../brand-seal/brand-seal.component';

interface MatchOption {
  id: string;
  label: string;
  imperioScore: number;
  campestreScore: number;
  piscinaScore: number;
}

@Component({
  selector: 'app-venue-matcher',
  standalone: true,
  imports: [CommonModule, BrandSealComponent],
  template: `
    <div class="matcher-layout">
      <div class="quiz-card">
        <span class="mini-eyebrow">Asesor · 3 Preguntas</span>
        <h3>¿Cuál es tu sede <em>ideal</em>?</h3>

        <div class="quiz-step">
          <span class="step-label">Invitados aproximados</span>
          <div class="opt-row">
            @for (o of guestOptions; track o.id) {
              <button
                type="button"
                class="opt-pill"
                [class.active]="selectedGuests() === o.id"
                (click)="selectedGuests.set(o.id)"
              >{{ o.label }}</button>
            }
          </div>
        </div>

        <div class="quiz-step">
          <span class="step-label">Atmósfera que imaginas</span>
          <div class="opt-row">
            @for (o of vibeOptions; track o.id) {
              <button
                type="button"
                class="opt-pill"
                [class.active]="selectedVibe() === o.id"
                (click)="selectedVibe.set(o.id)"
              >{{ o.label }}</button>
            }
          </div>
        </div>

        <div class="quiz-step">
          <span class="step-label">Tipo de celebración</span>
          <div class="opt-row">
            @for (o of occasionOptions; track o.id) {
              <button
                type="button"
                class="opt-pill"
                [class.active]="selectedOccasion() === o.id"
                (click)="selectedOccasion.set(o.id)"
              >{{ o.label }}</button>
            }
          </div>
        </div>

        <div class="match-result">
          <div class="match-head">
            <div class="match-logo">
              <app-brand-seal [variant]="recommendedSeal()" />
            </div>
            <div>
              <span class="match-tag">Mayor afinidad</span>
              <strong>{{ recommendedLabel() }}</strong>
            </div>
          </div>

          <div class="match-bars tabular-nums">
            <div class="m-bar">
              <div><span>Imperio</span><strong>{{ imperioPct() }}%</strong></div>
              <div class="track"><div class="fill imp" [style.width.%]="imperioPct()"></div></div>
            </div>
            <div class="m-bar">
              <div><span>Campestre</span><strong>{{ campestrePct() }}%</strong></div>
              <div class="track"><div class="fill camp" [style.width.%]="campestrePct()"></div></div>
            </div>
            <div class="m-bar">
              <div><span>Piscina</span><strong>{{ piscinaPct() }}%</strong></div>
              <div class="track"><div class="fill pool" [style.width.%]="piscinaPct()"></div></div>
            </div>
          </div>

          <p class="match-copy">{{ recommendationReason() }}</p>

          <button type="button" class="btn-primary full-btn" (click)="chooseVenue.emit(recommendedSlug())">
            Explorar {{ recommendedLabel() }} →
          </button>
        </div>
      </div>

      <div class="matrix-card">
        <span class="mini-eyebrow">Comparativa Directa</span>
        <h3>Las 3 sedes, <em>lado a lado</em></h3>
        <div class="matrix-scroll">
          <table>
            <thead>
              <tr>
                <th></th>
                <th [class.col-win]="recommendedSlug() === 'imperio-zafiro'">Imperio</th>
                <th [class.col-win]="recommendedSlug() === 'campestre-zafiro'">Campestre</th>
                <th [class.col-win]="recommendedSlug() === 'piscina-zafiro'">Piscina</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Capacidad</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'"><strong>100–500</strong></td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'"><strong>Hasta 200</strong></td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'"><strong>30–120*</strong></td>
              </tr>
              <tr>
                <td>Espacio</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'">Salón refrigerado + jardín</td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'">Palapa entelada + jardín</td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'">Alberca + área refrigerada</td>
              </tr>
              <tr>
                <td>Clima</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'">Climatizado</td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'">Aire libre / palapa</td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'">Alberca + minisplit</td>
              </tr>
              <tr>
                <td>Factura CFDI</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'">Disponible</td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'">Disponible</td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'">Disponible</td>
              </tr>
              <tr>
                <td>Tarifa IG</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'">Posada $39,900</td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'">50 pers. $6,790<br />Posada $17,900</td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'">Bajo cotización</td>
              </tr>
              <tr>
                <td>Ubicación</td>
                <td [class.col-win]="recommendedSlug() === 'imperio-zafiro'">
                  Av. Eclipse #3135
                  <button type="button" class="copy-addr" (click)="copyAddress('Av. Eclipse #3135, Col. Agustina Ramírez, C.P. 80028, Culiacán, Sinaloa', 'imp')">
                    {{ copiedKey() === 'imp' ? 'Copiada' : 'Copiar' }}
                  </button>
                </td>
                <td [class.col-win]="recommendedSlug() === 'campestre-zafiro'">
                  Magisterio Nac. #3251
                  <button type="button" class="copy-addr" (click)="copyAddress('Magisterio Nacional #3251, Col. Agustina Ramírez, C.P. 80028, Culiacán, Sinaloa', 'camp')">
                    {{ copiedKey() === 'camp' ? 'Copiada' : 'Copiar' }}
                  </button>
                </td>
                <td [class.col-win]="recommendedSlug() === 'piscina-zafiro'">
                  Dentro de Imperio
                  <button type="button" class="copy-addr" (click)="copyAddress('Piscina Zafiro (dentro de Imperio Zafiro), Av. Eclipse #3135, Col. Agustina Ramírez, C.P. 80028, Culiacán', 'pool')">
                    {{ copiedKey() === 'pool' ? 'Copiada' : 'Copiar' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <small class="matrix-note">* Capacidades y paquetes base de Piscina Zafiro son referenciales y personalizables.</small>
      </div>
    </div>
  `,
  styles: [`
    .matcher-layout {
      display: grid;
      grid-template-columns: 0.92fr 1.08fr;
      gap: 2.5rem;
      align-items: start;
    }

    .quiz-card,
    .matrix-card {
      position: relative;
      background: var(--bg-card-solid);
      border: 1px solid var(--border-subtle);
      border-top: 2px solid var(--accent-gold);
      border-radius: 3px;
      box-shadow: var(--shadow-soft);
      padding: clamp(1.5rem, 3vw, 2.25rem);
      display: flex;
      flex-direction: column;
      gap: 1.15rem;

      h3 {
        margin: 0;
        font-size: clamp(1.85rem, 2.8vw, 2.3rem);
        font-weight: 400;

        em {
          font-style: italic;
          color: var(--accent-secondary);
        }
      }
    }

    .mini-eyebrow {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.66rem;
      font-weight: 500;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: var(--accent-secondary);
    }

    .quiz-step {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .step-label {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-muted);
      letter-spacing: 0.02em;
    }

    .opt-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }

    .opt-pill {
      min-height: 38px;
      padding: 0.35rem 0.9rem;
      border-radius: 999px;
      border: 1px solid var(--border-subtle);
      background: transparent;
      color: var(--text-secondary);
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &.active {
        background: var(--bg-contrast);
        color: #f8f5ef;
        border-color: var(--bg-contrast);
      }
    }

    .match-result {
      margin-top: 0.35rem;
      padding-top: 1.25rem;
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: 0.95rem;
    }

    .match-head {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .match-logo {
      --seal-h: 36px;
      --seal-h-imperio: 30px;
      --seal-h-campestre: 38px;
      --seal-h-piscina: 40px;
      flex-shrink: 0;
    }

    .match-tag {
      display: block;
      font-size: 0.66rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--accent-secondary);
      font-weight: 600;
    }

    .match-head strong {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.55rem;
      font-weight: 500;
    }

    .match-bars {
      display: grid;
      gap: 0.55rem;
    }

    .m-bar > div:first-child {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      margin-bottom: 0.25rem;
      color: var(--text-secondary);
    }

    .track {
      height: 4px;
      border-radius: 999px;
      background: var(--border-subtle);
      overflow: hidden;
    }

    .fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);

      &.imp { background: #b08b4f; }
      &.camp { background: #153a9c; }
      &.pool { background: #0284c7; }
    }

    .match-copy {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-secondary);
      line-height: 1.55;
    }

    .full-btn {
      width: 100%;
    }

    .matrix-scroll {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;

      th,
      td {
        padding: 0.85rem 0.6rem;
        border-bottom: 1px solid var(--border-subtle);
        text-align: left;
        vertical-align: top;
      }

      th {
        font-size: 0.7rem;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--text-primary);
        font-weight: 600;
        white-space: nowrap;
      }

      td:first-child {
        color: var(--text-muted);
        font-weight: 500;
        white-space: nowrap;
      }

      th.col-win,
      td.col-win {
        background: var(--surface-tint);
        transition: background-color 0.3s ease;
      }

      th.col-win {
        color: var(--accent-primary);
        border-bottom: 2px solid var(--accent-gold);
      }

      tbody tr:last-child td.col-win {
        border-radius: 0 0 12px 12px;
      }
    }

    .copy-addr {
      display: inline-block;
      margin-top: 0.3rem;
      border: 0;
      border-bottom: 1px solid var(--border-accent);
      background: transparent;
      color: var(--accent-primary);
      font-size: 0.72rem;
      font-weight: 600;
      padding: 0 0 1px;
      cursor: pointer;
    }

    .matrix-note {
      font-size: 0.74rem;
      color: var(--text-muted);
    }

    @media (max-width: 1020px) {
      .matcher-layout {
        grid-template-columns: 1fr;
        gap: 1.5rem;
      }
    }
  `]
})
export class VenueMatcherComponent {
  @Output() chooseVenue = new EventEmitter<VenueSlug>();

  readonly copiedKey = signal<'imp' | 'camp' | 'pool' | null>(null);

  readonly guestOptions: MatchOption[] = [
    { id: 'small', label: '30 – 90', imperioScore: 10, campestreScore: 42, piscinaScore: 52 },
    { id: 'mid', label: '90 – 200', imperioScore: 36, campestreScore: 40, piscinaScore: 22 },
    { id: 'large', label: '200 – 500', imperioScore: 85, campestreScore: 0, piscinaScore: 0 }
  ];

  readonly vibeOptions: MatchOption[] = [
    { id: 'gala', label: 'Gala climatizada', imperioScore: 48, campestreScore: 10, piscinaScore: 18 },
    { id: 'garden', label: 'Jardín & Palapa', imperioScore: 14, campestreScore: 52, piscinaScore: 14 },
    { id: 'pool', label: 'Alberca + Salón', imperioScore: 20, campestreScore: 8, piscinaScore: 62 }
  ];

  readonly occasionOptions: MatchOption[] = [
    { id: 'boda', label: 'Boda / XV Años', imperioScore: 38, campestreScore: 28, piscinaScore: 18 },
    { id: 'poolparty', label: 'Pool Party', imperioScore: 10, campestreScore: 20, piscinaScore: 56 },
    { id: 'empresarial', label: 'Posada / Empresa', imperioScore: 36, campestreScore: 28, piscinaScore: 20 }
  ];

  readonly selectedGuests = signal('mid');
  readonly selectedVibe = signal('pool');
  readonly selectedOccasion = signal('poolparty');

  private readonly rawScores = computed(() => {
    const g = this.guestOptions.find((x) => x.id === this.selectedGuests())!;
    const v = this.vibeOptions.find((x) => x.id === this.selectedVibe())!;
    const t = this.occasionOptions.find((x) => x.id === this.selectedOccasion())!;
    return {
      imp: g.imperioScore + v.imperioScore + t.imperioScore,
      camp: g.campestreScore + v.campestreScore + t.campestreScore,
      pool: g.piscinaScore + v.piscinaScore + t.piscinaScore
    };
  });

  readonly imperioPct = computed(() => {
    const { imp, camp, pool } = this.rawScores();
    return Math.round((imp / Math.max(1, imp + camp + pool)) * 100);
  });

  readonly campestrePct = computed(() => {
    const { imp, camp, pool } = this.rawScores();
    return Math.round((camp / Math.max(1, imp + camp + pool)) * 100);
  });

  readonly piscinaPct = computed(() => Math.max(0, 100 - this.imperioPct() - this.campestrePct()));

  readonly recommendedSlug = computed<VenueSlug>(() => {
    if (this.selectedGuests() === 'large') return 'imperio-zafiro';
    const { imp, camp, pool } = this.rawScores();
    if (pool >= imp && pool >= camp) return 'piscina-zafiro';
    if (camp >= imp) return 'campestre-zafiro';
    return 'imperio-zafiro';
  });

  readonly recommendedSeal = computed<'imperio' | 'campestre' | 'piscina'>(() => {
    const slug = this.recommendedSlug();
    if (slug === 'piscina-zafiro') return 'piscina';
    if (slug === 'campestre-zafiro') return 'campestre';
    return 'imperio';
  });

  readonly recommendedLabel = computed(() => {
    const slug = this.recommendedSlug();
    if (slug === 'piscina-zafiro') return 'Piscina Zafiro';
    if (slug === 'campestre-zafiro') return 'Campestre Zafiro';
    return 'Imperio Zafiro';
  });

  readonly recommendationReason = computed(() => {
    const slug = this.recommendedSlug();
    if (slug === 'piscina-zafiro') {
      return 'Alberca privada, terraza soleada y salón interior refrigerado dentro de Imperio Zafiro.';
    }
    if (slug === 'campestre-zafiro') {
      return 'Palapa entelada, túnel floral y jardín natural al aire libre para hasta 200 invitados.';
    }
    return 'Gran área refrigerada con candelabros y jardín para celebraciones de 100 a 500 personas.';
  });

  copyAddress(addr: string, key: 'imp' | 'camp' | 'pool'): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(addr).then(() => {
        this.copiedKey.set(key);
        setTimeout(() => this.copiedKey.set(null), 2200);
      });
    }
  }
}
