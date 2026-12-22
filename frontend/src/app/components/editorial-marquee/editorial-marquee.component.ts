import { Component, ElementRef, NgZone, OnDestroy, afterNextRender, inject, signal } from '@angular/core';

@Component({
  selector: 'app-editorial-marquee',
  standalone: true,
  template: `
    <div
      class="marquee"
      [class.offscreen]="!visible()"
      aria-label="Bodas, XV Años, Bautizos, Posadas, Pool Parties, Aniversarios y Eventos Empresariales"
    >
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
      contain: layout paint;
      padding: clamp(1.3rem, 2.8vw, 2.2rem) 0;
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-canvas);
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
      mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
    }

    .marquee-track {
      display: flex;
      width: max-content;
      animation: mqScroll 44s linear infinite;
    }

    .marquee:hover .marquee-track,
    .marquee.offscreen .marquee-track {
      animation-play-state: paused;
    }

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
      font-size: clamp(2.3rem, 5.8vw, 5.2rem);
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
export class EditorialMarqueeComponent implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private observer?: IntersectionObserver;

  readonly visible = signal(false);
  readonly copies = [0, 1];
  readonly words = ['Bodas', 'XV Años', 'Bautizos', 'Posadas', 'Pool Parties', 'Aniversarios', 'Empresariales'];

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.visible.set(true);
        return;
      }
      this.ngZone.runOutsideAngular(() => {
        this.observer = new IntersectionObserver(
          (entries) => {
            const isVis = entries.some((e) => e.isIntersecting);
            if (isVis !== this.visible()) {
              this.ngZone.run(() => this.visible.set(isVis));
            }
          },
          { rootMargin: '100px 0px' }
        );
        this.observer.observe(this.host.nativeElement);
      });
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
