import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-ornament',
  standalone: true,
  template: `
    @if (variant === 'divider') {
      <div class="orn-divider" [class.light]="tone === 'light'" aria-hidden="true">
        <svg viewBox="0 0 320 26" class="orn-divider-svg" fill="none">
          <path d="M10 13 H122" stroke="currentColor" stroke-width="0.9" opacity="0.6" />
          <path d="M198 13 H310" stroke="currentColor" stroke-width="0.9" opacity="0.6" />
          <!-- Left botanical scroll & leaf -->
          <path d="M118 13 C128 13 132 5 142 5 C148 5 150 9 144 12" stroke="currentColor" stroke-width="1" />
          <path d="M126 13 C133 17 139 20 146 18" stroke="currentColor" stroke-width="0.9" opacity="0.7" />
          <circle cx="110" cy="13" r="1.8" fill="currentColor" opacity="0.75" />
          <!-- Right botanical scroll & leaf -->
          <path d="M202 13 C192 13 188 5 178 5 C172 5 170 9 176 12" stroke="currentColor" stroke-width="1" />
          <path d="M194 13 C187 17 181 20 174 18" stroke="currentColor" stroke-width="0.9" opacity="0.7" />
          <circle cx="210" cy="13" r="1.8" fill="currentColor" opacity="0.75" />
          <!-- Central Faceted Sapphire Diamond Jewel -->
          <polygon points="160,3 171,13 160,23 149,13" stroke="currentColor" stroke-width="1.2" fill="rgba(22,51,138,0.18)" />
          <polygon points="160,7.5 166,13 160,18.5 154,13" fill="currentColor" opacity="0.9" />
          <circle cx="137" cy="13" r="1.5" fill="currentColor" opacity="0.65" />
          <circle cx="183" cy="13" r="1.5" fill="currentColor" opacity="0.65" />
        </svg>
      </div>
    } @else if (variant === 'corners') {
      <div class="orn-corners" [class.light]="tone === 'light'" aria-hidden="true">
        <svg class="corner tl" viewBox="0 0 38 38" fill="none">
          <path d="M2 36 V10 Q2 2 10 2 H36" stroke="currentColor" stroke-width="1.25" />
          <path d="M6 30 V12 Q6 6 12 6 H30" stroke="currentColor" stroke-width="0.75" opacity="0.55" />
          <polygon points="10,10 13,13 10,16 7,13" fill="currentColor" opacity="0.85" />
        </svg>
        <svg class="corner tr" viewBox="0 0 38 38" fill="none">
          <path d="M2 36 V10 Q2 2 10 2 H36" stroke="currentColor" stroke-width="1.25" />
          <path d="M6 30 V12 Q6 6 12 6 H30" stroke="currentColor" stroke-width="0.75" opacity="0.55" />
          <polygon points="10,10 13,13 10,16 7,13" fill="currentColor" opacity="0.85" />
        </svg>
        <svg class="corner bl" viewBox="0 0 38 38" fill="none">
          <path d="M2 36 V10 Q2 2 10 2 H36" stroke="currentColor" stroke-width="1.25" />
          <path d="M6 30 V12 Q6 6 12 6 H30" stroke="currentColor" stroke-width="0.75" opacity="0.55" />
          <polygon points="10,10 13,13 10,16 7,13" fill="currentColor" opacity="0.85" />
        </svg>
        <svg class="corner br" viewBox="0 0 38 38" fill="none">
          <path d="M2 36 V10 Q2 2 10 2 H36" stroke="currentColor" stroke-width="1.25" />
          <path d="M6 30 V12 Q6 6 12 6 H30" stroke="currentColor" stroke-width="0.75" opacity="0.55" />
          <polygon points="10,10 13,13 10,16 7,13" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
    } @else if (variant === 'botanical') {
      <div class="orn-botanical" [class.flip]="flip" aria-hidden="true">
        <svg viewBox="0 0 180 280" fill="none">
          <path d="M12 270 C36 210 42 135 128 24" stroke="currentColor" stroke-width="1.1" />
          <path d="M40 202 C18 190 14 166 28 158 C44 150 56 172 40 202 Z" stroke="currentColor" stroke-width="0.95" />
          <path d="M52 170 C74 168 92 184 82 200 C70 212 52 192 52 170 Z" stroke="currentColor" stroke-width="0.95" />
          <path d="M68 128 C44 114 42 88 58 80 C74 74 84 100 68 128 Z" stroke="currentColor" stroke-width="0.95" />
          <path d="M84 96 C108 92 128 106 118 122 C108 136 86 118 84 96 Z" stroke="currentColor" stroke-width="0.95" />
          <path d="M108 58 C88 46 92 22 108 18 C122 16 124 40 108 58 Z" stroke="currentColor" stroke-width="0.95" />
          <circle cx="132" cy="20" r="3" fill="currentColor" opacity="0.65" />
          <circle cx="96" cy="144" r="2.2" fill="currentColor" opacity="0.55" />
          <circle cx="56" cy="224" r="2" fill="currentColor" opacity="0.45" />
        </svg>
      </div>
    } @else {
      <div class="orn-chandelier" aria-hidden="true">
        <svg viewBox="0 0 600 44" preserveAspectRatio="none" fill="none">
          <path d="M0 4 Q100 32 200 10 Q300 42 400 10 Q500 32 600 4" stroke="currentColor" stroke-width="0.9" opacity="0.6" />
          <path d="M0 4 Q150 22 300 6 Q450 22 600 4" stroke="currentColor" stroke-width="0.65" opacity="0.4" />
          @for (drop of drops; track drop.x) {
            <line [attr.x1]="drop.x" [attr.y1]="drop.y1" [attr.x2]="drop.x" [attr.y2]="drop.y2" stroke="currentColor" stroke-width="0.65" opacity="0.45" />
            <polygon [attr.points]="drop.pts" fill="currentColor" opacity="0.88" />
          }
        </svg>
      </div>
    }
  `,
  styles: [`
    :host {
      display: contents;
    }

    .orn-divider {
      display: flex;
      justify-content: center;
      margin-top: 1.05rem;
      color: var(--accent-gold);

      &.light {
        color: #e4c788;
      }
    }

    .orn-divider-svg {
      width: min(310px, 84%);
      height: 24px;
      display: block;
    }

    .orn-corners {
      position: absolute;
      inset: 9px;
      pointer-events: none;
      z-index: 3;
      color: var(--accent-gold);

      &.light {
        color: #e4c788;
      }
    }

    .corner {
      position: absolute;
      width: 28px;
      height: 28px;
      opacity: 0.72;
    }

    .corner.tl { top: 0; left: 0; }
    .corner.tr { top: 0; right: 0; transform: scaleX(-1); }
    .corner.bl { bottom: 0; left: 0; transform: scaleY(-1); }
    .corner.br { bottom: 0; right: 0; transform: scale(-1, -1); }

    .orn-botanical {
      position: absolute;
      top: 1.25rem;
      left: -14px;
      width: 148px;
      color: var(--accent-gold);
      opacity: 0.17;
      pointer-events: none;
      z-index: 0;

      &.flip {
        left: auto;
        right: -14px;
        transform: scaleX(-1);
      }

      svg {
        width: 100%;
        height: auto;
        display: block;
      }
    }

    .orn-chandelier {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 36px;
      pointer-events: none;
      z-index: 4;
      color: #e4c788;
      opacity: 0.72;

      svg {
        width: 100%;
        height: 100%;
        display: block;
      }
    }

    @media (max-width: 768px) {
      .orn-botanical {
        display: none;
      }

      .corner {
        width: 20px;
        height: 20px;
      }
    }
  `]
})
export class OrnamentComponent {
  @Input() variant: 'divider' | 'corners' | 'botanical' | 'chandelier' = 'divider';
  @Input() tone: 'auto' | 'light' = 'auto';
  @Input() flip = false;

  readonly drops = [60, 120, 180, 240, 300, 360, 420, 480, 540].map((x, idx) => {
    const len = idx % 2 === 0 ? 22 : 14;
    const y2 = 6 + len;
    return {
      x,
      y1: 5,
      y2,
      pts: `${x},${y2 - 3} ${x + 3},${y2 + 1} ${x},${y2 + 6} ${x - 3},${y2 + 1}`
    };
  });
}
