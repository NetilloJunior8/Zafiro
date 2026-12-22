import {
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { Venue, VenueSlug } from '../../models/zafiro.models';

interface CoverSlide {
  slug: VenueSlug;
  no: string;
  name: string;
  line: string;
  headline: string;
  deck: string;
  img: string;
  fallbackCapacity: string;
}

@Component({
  selector: 'app-editorial-cover',
  standalone: true,
  template: `
    <section
      class="cover"
      [class.paused]="paused()"
      (mouseenter)="hovering.set(true)"
      (mouseleave)="hovering.set(false)"
      (touchstart)="onTouchStart($event)"
      (touchend)="onTouchEnd($event)"
      aria-roledescription="carrusel"
      aria-label="Portada Grupo Zafiro"
    >
      @for (s of slides; track s.slug; let i = $index) {
        <div class="cover-slide" [class.active]="i === idx()" [attr.aria-hidden]="i !== idx()">
          <img
            [src]="imageFor(s)"
            [alt]="s.name + ' Zafiro'"
            [attr.loading]="i === 0 ? 'eager' : 'lazy'"
            [attr.fetchpriority]="i === 0 ? 'high' : 'low'"
            decoding="async"
          />
        </div>
      }
      <div class="cover-scrim" aria-hidden="true"></div>
      <span class="cover-side" aria-hidden="true">Desplázate para leer &nbsp;↓</span>

      <div class="cover-grid">
        <div class="cover-meta">
          <span>N.º 03 — Edición Culiacán</span>
          <span class="meta-center">Revista de Celebraciones · Grupo Zafiro</span>
          <span>Temporada 2026–27</span>
        </div>

        <nav class="cover-lines" aria-label="Sedes en portada">
          @for (s of slides; track s.slug; let i = $index) {
            <button
              type="button"
              class="cover-line"
              [class.active]="i === idx()"
              [attr.aria-current]="i === idx() ? 'true' : null"
              (click)="go(i)"
            >
              <span class="cl-no">{{ s.no }}</span>
              <span class="cl-text">
                <strong>{{ s.name }} <i>Zafiro</i></strong>
                <em>{{ s.line }}</em>
              </span>
            </button>
          }
        </nav>

        @for (s of currentList(); track s.slug) {
          <div class="cover-feature">
            <span class="feat-kicker">En portada · {{ capacityFor(s) }}</span>
            <h2 class="feat-title" [attr.aria-label]="s.headline">
              @for (w of headlineWords(); track $index) {
                <span class="feat-word" [style.--wi]="$index" aria-hidden="true">{{ w }}</span>{{ ' ' }}
              }
            </h2>
            <p class="feat-deck">{{ s.deck }}</p>
            <div class="feat-actions">
              <button type="button" class="btn-silk" (click)="explore.emit(s.slug)">Descubrir la sede →</button>
              <button type="button" class="cover-ghost" (click)="quote.emit()">Cotizar evento</button>
            </div>
          </div>
        }

        <h1 class="cover-wordmark" aria-label="Grupo Zafiro">
          <small aria-hidden="true">Grupo</small>
          @for (ch of wordmark; track $index) {
            <span class="wm-ch" [style.--ci]="$index" aria-hidden="true">{{ ch }}</span>
          }
        </h1>

        <div class="cover-progress">
          @for (s of slides; track s.slug; let i = $index) {
            <button
              type="button"
              class="pbar"
              [class.active]="i === idx()"
              [class.done]="i < idx()"
              (click)="go(i)"
              [attr.aria-label]="'Ver ' + s.name + ' Zafiro'"
            >
              <span class="pbar-label">{{ s.no }} · {{ s.name }}</span>
              <span class="pbar-track"><span class="pbar-fill" (animationend)="onFillEnd(i)"></span></span>
            </button>
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .cover {
      position: relative;
      height: 100svh;
      min-height: 680px;
      max-height: 1080px;
      overflow: hidden;
      isolation: isolate;
      background: #06080e;
      color: #ffffff;
    }

    .cover-slide {
      position: absolute;
      inset: 0;
      z-index: 0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 1.15s cubic-bezier(0.22, 1, 0.36, 1);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 45%;
        transform: scale(1.06);
        transition: transform 7s ease-out;
      }

      &.active {
        opacity: 1;

        img {
          will-change: transform;
          transform: scale(1.01);
        }
      }
    }

    .cover-scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background:
        radial-gradient(ellipse at 12% 55%, rgba(5, 7, 14, 0.55) 0%, transparent 55%),
        linear-gradient(180deg, rgba(5, 7, 14, 0.7) 0%, rgba(5, 7, 14, 0.12) 30%, rgba(5, 7, 14, 0.18) 55%, rgba(5, 7, 14, 0.9) 100%);
    }

    .cover-side {
      position: absolute;
      right: 1.15rem;
      top: 50%;
      z-index: 3;
      transform: translateY(-50%) rotate(180deg);
      writing-mode: vertical-rl;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.6rem;
      letter-spacing: 0.34em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.6);
    }

    .cover-grid {
      position: relative;
      z-index: 2;
      height: 100%;
      width: min(1320px, 100% - 3rem);
      margin-inline: auto;
      padding: 5.75rem 0 1.25rem;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-rows: auto minmax(0, 1fr) auto auto;
      column-gap: 2rem;
    }

    .cover-meta {
      grid-column: 1 / -1;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.24);
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.62rem;
      letter-spacing: 0.26em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.8);
      animation: fadeDown 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .cover-lines {
      grid-column: 1;
      align-self: center;
      display: flex;
      flex-direction: column;
      max-width: 340px;
      animation: fadeUp 1s cubic-bezier(0.22, 1, 0.36, 1) 0.35s both;
    }

    .cover-line {
      position: relative;
      display: grid;
      grid-template-columns: 2.6rem 1fr;
      align-items: start;
      padding: 0.9rem 0;
      border: 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.16);
      background: transparent;
      color: rgba(255, 255, 255, 0.58);
      text-align: left;
      cursor: pointer;
      transition: color 0.35s ease;

      &::after {
        content: '';
        position: absolute;
        left: 0;
        bottom: -1px;
        width: 100%;
        height: 1px;
        background: #edd7a6;
        transform: scaleX(0);
        transform-origin: left;
        transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
      }

      &:hover { color: rgba(255, 255, 255, 0.9); }

      &.active {
        color: #ffffff;

        .cl-no { color: #edd7a6; }
        &::after { transform: scaleX(1); }
      }
    }

    .cl-no {
      padding-top: 0.42rem;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.7rem;
      letter-spacing: 0.2em;
      transition: color 0.35s ease;
    }

    .cl-text {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;

      strong {
        font-family: 'Cormorant Garamond', Georgia, serif;
        font-size: 1.55rem;
        font-weight: 500;
        line-height: 1.1;

        i { font-weight: 400; color: #edd7a6; }
      }

      em {
        font-family: 'Cormorant Garamond', Georgia, serif;
        font-size: 1rem;
        opacity: 0.82;
      }
    }

    .cover-feature {
      grid-column: 2;
      align-self: end;
      justify-self: end;
      max-width: 480px;
      padding-bottom: 1.6rem;
      text-align: right;
    }

    .feat-kicker {
      display: inline-block;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.64rem;
      letter-spacing: 0.26em;
      text-transform: uppercase;
      color: #edd7a6;
      animation: fadeUp 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .feat-title {
      margin: 0.45rem 0 0.65rem;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-weight: 300;
      font-size: clamp(2.4rem, min(4.4vw, 7.2svh), 4.2rem);
      line-height: 0.96;
      letter-spacing: -0.015em;
      color: #ffffff;
    }

    .feat-word {
      display: inline-block;
      white-space: nowrap;
      animation: wordRise 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
      animation-delay: calc(var(--wi) * 55ms + 80ms);
    }

    .feat-deck {
      margin: 0 0 1.25rem auto;
      max-width: 400px;
      font-size: 0.92rem;
      line-height: 1.6;
      color: rgba(255, 255, 255, 0.84);
      animation: fadeUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.45s both;
    }

    .feat-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.6rem;
      animation: fadeUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.6s both;
    }

    .cover-ghost {
      min-height: 44px;
      padding: 0.7rem 1.4rem;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.5);
      background: rgba(255, 255, 255, 0.04);
      color: #ffffff;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
      transition: background-color 0.25s ease, transform 0.25s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.16);
        transform: translateY(-2px);
      }
    }

    .cover-wordmark {
      position: relative;
      grid-column: 1 / -1;
      margin: 0.35rem 0 0;
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-weight: 300;
      text-transform: uppercase;
      font-size: clamp(4.2rem, min(15.5vw, 20.5svh), 13.5rem);
      line-height: 0.78;
      letter-spacing: 0.02em;
      color: rgba(255, 255, 255, 0.96);
      user-select: none;

      small {
        position: absolute;
        top: -1.15rem;
        left: 0.2rem;
        font-family: 'Cinzel', Georgia, serif;
        font-size: clamp(0.62rem, 0.85vw, 0.8rem);
        font-weight: 500;
        letter-spacing: 0.44em;
        text-transform: uppercase;
        color: #edd7a6;
        animation: fadeUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both;
      }
    }

    .wm-ch {
      display: inline-block;
      animation: wmRise 1.3s cubic-bezier(0.22, 1, 0.36, 1) both;
      animation-delay: calc(var(--ci) * 75ms + 150ms);
    }

    .cover-progress {
      grid-column: 1 / -1;
      margin-top: 1.1rem;
      padding-right: 3.75rem;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.75rem;
    }

    .pbar {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      padding: 0.2rem 0;
      border: 0;
      background: transparent;
      color: rgba(255, 255, 255, 0.55);
      text-align: left;
      cursor: pointer;
      transition: color 0.3s ease;

      &.active { color: #ffffff; }
    }

    .pbar-label {
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.6rem;
      letter-spacing: 0.24em;
      text-transform: uppercase;
    }

    .pbar-track {
      position: relative;
      height: 2px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.24);
      overflow: hidden;
    }

    .pbar-fill {
      position: absolute;
      inset: 0;
      background: #edd7a6;
      transform: scaleX(0);
      transform-origin: left center;
    }

    .pbar.done .pbar-fill { transform: scaleX(1); }

    .pbar.active .pbar-fill {
      animation: fillBar 6.8s linear forwards;
    }

    .cover.paused .pbar.active .pbar-fill {
      animation-play-state: paused;
    }

    @keyframes fillBar {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }

    @keyframes wordRise {
      from { opacity: 0; transform: translate3d(0, 0.42em, 0); }
      to { opacity: 1; transform: none; }
    }

    @keyframes wmRise {
      from { opacity: 0; transform: translate3d(0, 0.35em, 0); }
      to { opacity: 1; transform: none; }
    }

    @keyframes fadeUp {
      from { opacity: 0; transform: translate3d(0, 14px, 0); }
      to { opacity: 1; transform: none; }
    }

    @keyframes fadeDown {
      from { opacity: 0; transform: translate3d(0, -10px, 0); }
      to { opacity: 1; transform: none; }
    }

    @media (max-height: 760px) and (min-width: 961px) {
      .cover {
        min-height: 600px;
      }

      .cover-line {
        padding: 0.6rem 0;
      }

      .cover-feature {
        padding-bottom: 0.8rem;
      }

      .cover-wordmark {
        font-size: clamp(3.8rem, 16svh, 9.5rem);
      }
    }

    @media (max-width: 960px) {
      .cover {
        height: auto;
        min-height: calc(100svh - 66px);
        max-height: none;
      }

      .cover-grid {
        width: min(1320px, 100% - 1.6rem);
        padding-top: 1rem;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto auto 1fr auto auto auto;
      }

      .cover-side,
      .meta-center {
        display: none;
      }

      .cover-lines {
        grid-column: 1;
        align-self: start;
        flex-direction: row;
        max-width: none;
        margin-top: 0.9rem;
        gap: 0.35rem;
      }

      .cover-line {
        flex: 1;
        grid-template-columns: 1fr;
        justify-items: center;
        text-align: center;
        padding: 0.5rem 0.2rem 0.6rem;
        border-bottom-color: rgba(255, 255, 255, 0.22);

        .cl-no { padding-top: 0; font-size: 0.58rem; }
        .cl-text strong { font-size: 1.08rem; i { display: none; } }
        .cl-text em { display: none; }
      }

      .cover-feature {
        grid-column: 1;
        grid-row: 4;
        justify-self: start;
        text-align: left;
        max-width: 100%;
        padding-bottom: 1.1rem;
      }

      .feat-title { font-size: clamp(2.3rem, 10vw, 3rem); }

      .feat-deck {
        margin-left: 0;
        font-size: 0.86rem;
      }

      .feat-actions { justify-content: flex-start; }

      .cover-wordmark {
        grid-row: 5;
        font-size: clamp(3.4rem, 16.5vw, 5.4rem);

        small { top: -0.95rem; }
      }

      .cover-progress { margin-top: 0.85rem; padding-right: 0; }

      .pbar-label { font-size: 0.52rem; letter-spacing: 0.16em; }
    }
  `]
})
export class EditorialCoverComponent implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);

  readonly venues = input<Venue[]>([]);
  readonly explore = output<VenueSlug>();
  readonly quote = output<void>();

  readonly idx = signal(0);
  readonly hovering = signal(false);
  readonly inView = signal(true);
  readonly paused = computed(() => this.hovering() || !this.inView());

  readonly wordmark = Array.from('Zafiro');

  readonly slides: CoverSlide[] = [
    {
      slug: 'imperio-zafiro',
      no: '01',
      name: 'Imperio',
      line: 'La gala climatizada',
      headline: 'Gala bajo cristal',
      deck: 'Candelabros, área refrigerada y jardín para recepciones de 100 a 500 invitados sobre Av. Eclipse.',
      img: '/assets/images/venues/imperio/imperio-04.jpg',
      fallbackCapacity: '100–500 invitados'
    },
    {
      slug: 'campestre-zafiro',
      no: '02',
      name: 'Campestre',
      line: 'Jardín, palapa y flores',
      headline: 'Donde florece el jardín',
      deck: 'Palapa entelada, túnel floral y cielo abierto para bodas, bautizos y posadas de hasta 200 invitados.',
      img: '/assets/images/venues/campestre/campestre-01.jpg',
      fallbackCapacity: 'Hasta 200 invitados'
    },
    {
      slug: 'piscina-zafiro',
      no: '03',
      name: 'Piscina',
      line: 'Agua, luz y verano',
      headline: 'Verano sin final',
      deck: 'Alberca privada, terraza y salón refrigerado dentro del complejo Imperio Zafiro.',
      img: '/assets/images/venues/piscina/piscina-03.jpg',
      fallbackCapacity: '30–120 invitados'
    }
  ];

  readonly current = computed(() => this.slides[this.idx()]);
  readonly currentList = computed(() => [this.current()]);

  readonly headlineWords = computed(() => this.current().headline.split(' '));

  private reducedMotion = false;
  private touchX = 0;
  private observer?: IntersectionObserver;

  constructor() {
    afterNextRender(() => {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof IntersectionObserver === 'undefined') return;
      this.ngZone.runOutsideAngular(() => {
        this.observer = new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            if (visible !== this.inView()) {
              this.ngZone.run(() => this.inView.set(visible));
            }
          },
          { threshold: 0.15 }
        );
        this.observer.observe(this.host.nativeElement);
      });
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  imageFor(slide: CoverSlide): string {
    const v = this.venues().find((x) => x.slug === slide.slug);
    return v?.heroImageUrl ? v.heroImageUrl : slide.img;
  }

  capacityFor(slide: CoverSlide): string {
    const v = this.venues().find((x) => x.slug === slide.slug);
    return v ? `${v.minCapacity}–${v.maxCapacity} invitados` : slide.fallbackCapacity;
  }

  go(i: number): void {
    this.idx.set(((i % this.slides.length) + this.slides.length) % this.slides.length);
  }

  next(): void {
    this.go(this.idx() + 1);
  }

  prev(): void {
    this.go(this.idx() - 1);
  }

  onFillEnd(i: number): void {
    if (this.reducedMotion || i !== this.idx()) return;
    this.next();
  }

  onTouchStart(event: TouchEvent): void {
    this.touchX = event.changedTouches[0]?.clientX ?? 0;
  }

  onTouchEnd(event: TouchEvent): void {
    const delta = (event.changedTouches[0]?.clientX ?? 0) - this.touchX;
    if (Math.abs(delta) < 45) return;
    if (delta < 0) this.next();
    else this.prev();
  }
}
