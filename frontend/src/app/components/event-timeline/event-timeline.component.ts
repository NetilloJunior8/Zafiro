import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

interface TimelineSlot {
  offsetLabel: string;
  title: string;
  detail: string;
}

@Component({
  selector: 'app-event-timeline',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="tl-shell glass-panel">
      <div class="tl-controls">
        <div class="tl-group" role="group" aria-label="Tipo de evento">
          @for (ev of eventModes; track ev) {
            <button type="button" [class.active]="selectedEvent() === ev" (click)="selectedEvent.set(ev)">
              {{ ev }}
            </button>
          }
        </div>
        <div class="tl-group hours" role="group" aria-label="Duración">
          @for (h of durations; track h) {
            <button type="button" [class.active]="selectedHours() === h" (click)="selectedHours.set(h)">
              {{ h }} horas
            </button>
          }
        </div>
      </div>

      <div class="tl-track">
        @for (slot of activeSlots(); track slot.offsetLabel; let i = $index) {
          <article class="tl-node">
            <div class="tl-marker">
              <span class="tl-dot"></span>
              <span class="tl-hour tabular-nums">{{ slot.offsetLabel }}</span>
            </div>
            <div class="tl-content">
              <h4>{{ slot.title }}</h4>
              <p>{{ slot.detail }}</p>
            </div>
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    .tl-shell {
      border-radius: 26px;
      padding: clamp(1.25rem, 3vw, 2.2rem);
      display: flex;
      flex-direction: column;
      gap: 1.75rem;
    }

    .tl-controls {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .tl-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;

      button {
        min-height: 40px;
        padding: 0.45rem 0.95rem;
        border-radius: 999px;
        border: 1px solid var(--border-subtle);
        background: var(--bg-card-solid);
        color: var(--text-secondary);
        font-size: 0.82rem;
        font-weight: 600;
        cursor: pointer;

        &.active {
          background: var(--bg-contrast);
          color: #e4c788;
          border-color: var(--accent-gold);
        }
      }

      &.hours button.active {
        background: var(--btn-gradient);
        color: #ffffff;
        border-color: transparent;
      }
    }

    .tl-track {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 1rem;
      position: relative;
    }

    .tl-node {
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      padding: 1rem;
      border-radius: 18px;
      background: var(--surface-tint);
      border: 1px solid var(--border-subtle);
    }

    .tl-marker {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .tl-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--accent-gold);
      box-shadow: 0 0 10px rgba(182, 141, 76, 0.65);
      flex-shrink: 0;
    }

    .tl-hour {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--accent-primary);
    }

    .tl-content {
      h4 {
        margin: 0 0 0.25rem;
        font-size: 1.25rem;
        font-family: 'Cormorant Garamond', Georgia, serif;
      }

      p {
        margin: 0;
        font-size: 0.82rem;
        color: var(--text-secondary);
        line-height: 1.48;
      }
    }

    @media (max-width: 1024px) {
      .tl-track {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 560px) {
      .tl-track {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class EventTimelineComponent {
  readonly eventModes = ['Boda', 'XV Años', 'Posada', 'Empresarial'];
  readonly durations = [5, 6, 7];

  readonly selectedEvent = signal('Boda');
  readonly selectedHours = signal(6);

  readonly activeSlots = computed<TimelineSlot[]>(() => {
    const h = this.selectedHours();
    const ev = this.selectedEvent();
    const startHour = ev === 'Empresarial' ? 19 : 20;
    const fmt = (offset: number) => `${(startHour + Math.floor(offset)) % 24}:${offset % 1 >= 0.5 ? '30' : '00'}`;

    const presets: Record<string, Array<{ title: string; detail: string }>> = {
      Boda: [
        { title: 'Recepción & Cóctel', detail: 'Bienvenida en jardín o túnel floral con música ambiental y sesión fotográfica.' },
        { title: 'Entrada de Novios', detail: 'Iluminación arquitectónica Zafiro y presentación oficial hacia la mesa de honor.' },
        { title: 'Banquete de Gala', detail: 'Servicio coordinado de platillos, cristalería y bebidas en cada mesa.' },
        { title: 'Vals & Brindis', detail: 'Momento protagonista en pista iluminada junto a familia e invitados.' },
        { title: 'Fiesta & Cierre', detail: 'Banda en vivo o DJ, cabina 360° y despedida con recuerdos.' }
      ],
      'XV Años': [
        { title: 'Alfombra & Fotos', detail: 'Recibimiento frente al backdrop floral con velas y letrero neón.' },
        { title: 'Entrada Triunfal', detail: 'Apertura de puertas, presentación de corte y llegada de la quinceañera.' },
        { title: 'Cena & Bebidas', detail: 'Atención de meseros, plato base dorado y barra de bebidas.' },
        { title: 'Vals & Sorpresa', detail: 'Vals familiar, cambio de luces y baile moderno en pista.' },
        { title: 'Pista Abierta', detail: 'Música continua, mesa de snacks y celebración hasta el cierre.' }
      ],
      Posada: [
        { title: 'Bienvenida Festiva', detail: 'Recepción con vasos personalizados y música ambiental de temporada.' },
        { title: 'Convivencia & Juegos', detail: 'Dinámicas de equipo, inflable navideño (Campestre) y fotos.' },
        { title: 'Comida & Cerveza', detail: 'Servicio completo de comida incluida y bebidas frías.' },
        { title: 'Rifas & Brindis', detail: 'Entrega de regalos, agradecimiento y brindis grupal.' },
        { title: 'Baile de Cierre', detail: 'Ambiente musical y despedida (opción a hora extra).' }
      ],
      Empresarial: [
        { title: 'Registro & Cóctel', detail: 'Acreditación de asistentes y recepción formal en salón climatizado.' },
        { title: 'Mensaje Directivo', detail: 'Audio profesional, escenario listo y proyección de presentaciones.' },
        { title: 'Cena Ejecutiva', detail: 'Banquete y servicio de meseros uniformados con facturación CFDI.' },
        { title: 'Reconocimientos', detail: 'Premiación anual y brindis corporativo.' },
        { title: 'Networking & Música', detail: 'Cierre musical elegante y convivencia de equipo.' }
      ]
    };

    const list = presets[ev] ?? presets['Boda'];
    const step = h / 5;
    return list.map((item, idx) => ({
      offsetLabel: `${fmt(idx * step)} hrs`,
      title: item.title,
      detail: item.detail
    }));
  });
}
