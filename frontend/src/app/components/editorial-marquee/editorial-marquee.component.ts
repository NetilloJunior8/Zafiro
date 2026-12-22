import { Component } from '@angular/core';

@Component({
  selector: 'app-editorial-marquee',
  standalone: true,
  template: `
    <div class="marquee" aria-label="Bodas, XV Años, Bautizos, Posadas, Pool Parties, Aniversarios y Eventos Empresariales">
      <div class="marquee-track" aria-hidden="true">
        @for (copy of copies; track copy) {
          <div class="marquee-group">
            @for (w of words; track w; let odd = $odd) {
              <span class="mq-word" [class.outline]="odd">{{ w }}</span>
              <span class="mq-gem">◆</span>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .marquee {
      position: relative;
      overflow: hidden;
      padding: clamp(1.4rem, 3vw, 2.4rem) 0;
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-canvas);
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
      mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
    }

    .marquee-track {
      display: flex;
      width: max-content;
      animation: mqScroll 42s linear infinite;
      will-change: transform;
    }

    .marquee:hover .marquee-track { animation-play-state: paused; }

    .marquee-group {
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }

    .mq-word {
      padding: 0 clamp(1rem, 2.2vw, 2rem);
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-weight: 300;
      font-size: clamp(2.4rem, 6.2vw, 5.6rem);
      line-height: 1;
      white-space: nowrap;
      color: var(--text-primary);

      &.outline {
        color: transparent;
        -webkit-text-stroke: 1px var(--accent-gold);
      }
    }

    .mq-gem {
      font-size: clamp(0.7rem, 1.2vw, 1rem);
      color: var(--accent-gold);
    }

    @keyframes mqScroll {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(-50%, 0, 0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .marquee-track { animation: none !important; }
    }
  `]
})
export class EditorialMarqueeComponent {
  readonly copies = [0, 1];
  readonly words = ['Bodas', 'XV Años', 'Bautizos', 'Posadas', 'Pool Parties', 'Aniversarios', 'Empresariales'];
}
