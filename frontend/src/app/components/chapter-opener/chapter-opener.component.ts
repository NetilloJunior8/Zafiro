import { Component, input } from '@angular/core';
import { SplitRevealDirective } from '../../directives/split-reveal.directive';

@Component({
  selector: 'app-chapter-opener',
  standalone: true,
  imports: [SplitRevealDirective],
  template: `
    <section class="chapter" [attr.aria-label]="'Capítulo ' + numeral() + ': ' + title()">
      <div class="ch-media" aria-hidden="true">
        <img [src]="image()" alt="" loading="lazy" decoding="async" />
      </div>
      <div class="ch-scrim" aria-hidden="true"></div>
      <span class="ch-numeral" aria-hidden="true">{{ numeral() }}</span>

      <div class="ch-inner">
        <span class="ch-kicker">Capítulo {{ numeral() }} &nbsp;·&nbsp; {{ kicker() }}</span>
        <h2 class="ch-title" appSplitReveal [splitStagger]="26">{{ title() }}</h2>
        <span class="ch-rule" aria-hidden="true"></span>
        <p class="ch-quote">“{{ quote() }}”</p>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }

    .chapter {
      position: relative;
      min-height: min(84svh, 780px);
      overflow: hidden;
      isolation: isolate;
      display: flex;
      align-items: flex-end;
      background: #06080e;
      color: #ffffff;
    }

    .ch-media {
      position: absolute;
      inset: 0;
      z-index: 0;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transform: scale(1.06);
        will-change: transform;
      }
    }

    @supports (animation-timeline: view()) {
      .ch-media img {
        animation: chParallax linear both;
        animation-timeline: view();
        animation-range: cover 0% cover 100%;
      }
    }

    @keyframes chParallax {
      from { transform: translate3d(0, -7%, 0) scale(1.16); }
      to { transform: translate3d(0, 7%, 0) scale(1.16); }
    }

    .ch-scrim {
      position: absolute;
      inset: 0;
      z-index: 1;
      background:
        linear-gradient(180deg, rgba(5, 7, 14, 0.55) 0%, rgba(5, 7, 14, 0.15) 35%, rgba(5, 7, 14, 0.88) 100%),
        linear-gradient(90deg, rgba(5, 7, 14, 0.55) 0%, transparent 60%);
    }

    .ch-numeral {
      position: absolute;
      right: clamp(1rem, 4vw, 4rem);
      top: 50%;
      z-index: 2;
      transform: translateY(-50%);
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-weight: 300;
      font-size: clamp(10rem, 30vw, 26rem);
      line-height: 0.8;
      color: transparent;
      -webkit-text-stroke: 1px rgba(237, 215, 166, 0.55);
      pointer-events: none;
      user-select: none;
    }

    .ch-inner {
      position: relative;
      z-index: 3;
      width: min(1320px, 100% - 3rem);
      margin-inline: auto;
      padding: 6rem 0 clamp(3rem, 7vw, 5.5rem);
      max-width: 1320px;
    }

    .ch-kicker {
      display: inline-block;
      font-family: 'Cinzel', Georgia, serif;
      font-size: 0.66rem;
      letter-spacing: 0.3em;
      text-transform: uppercase;
      color: #edd7a6;
    }

    .ch-title {
      margin: 0.8rem 0 0;
      max-width: 15ch;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-weight: 300;
      font-size: clamp(3.1rem, 8.4vw, 7.6rem);
      line-height: 0.92;
      letter-spacing: -0.025em;
      color: #ffffff;
    }

    .ch-rule {
      display: block;
      width: 72px;
      height: 1px;
      margin: 1.6rem 0 1.2rem;
      background: #edd7a6;
    }

    .ch-quote {
      margin: 0;
      max-width: 46ch;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: clamp(1.15rem, 1.8vw, 1.5rem);
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.86);
    }

    @media (max-width: 640px) {
      .chapter { min-height: 72svh; }
      .ch-inner { width: min(1320px, 100% - 1.6rem); }
      .ch-numeral { top: 32%; }
    }

    @media (prefers-reduced-motion: reduce) {
      .ch-media img { animation: none !important; transform: scale(1.04); }
    }
  `]
})
export class ChapterOpenerComponent {
  readonly numeral = input('I');
  readonly kicker = input('');
  readonly title = input('');
  readonly quote = input('');
  readonly image = input('');
}
