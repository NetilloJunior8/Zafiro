import { Directive, ElementRef, Input, NgZone, OnDestroy, afterNextRender, inject } from '@angular/core';

/**
 * High-performance word-by-word editorial reveal (8x fewer DOM nodes than char-split).
 * Runs completely outside NgZone with zero scroll jank.
 */
@Directive({
  selector: '[appSplitReveal]',
  standalone: true
})
export class SplitRevealDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private observer?: IntersectionObserver;

  @Input() splitStagger = 42;

  constructor() {
    afterNextRender(() => this.ngZone.runOutsideAngular(() => this.init()));
  }

  private init(): void {
    const host = this.el.nativeElement;
    if (host.classList.contains('split-ready')) return;

    const label = (host.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (label) host.setAttribute('aria-label', label);

    let wordIndex = 0;
    const walk = (node: Node): void => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          const text = child.textContent ?? '';
          if (!text.trim()) continue;
          const frag = document.createDocumentFragment();
          for (const part of text.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
              continue;
            }
            const word = document.createElement('span');
            word.className = 'split-word';
            word.setAttribute('aria-hidden', 'true');
            word.style.setProperty('--wi', String(Math.min(wordIndex++, 14)));
            word.textContent = part;
            frag.appendChild(word);
          }
          child.parentNode?.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      }
    };

    walk(host);
    host.style.setProperty('--split-stagger', `${Math.max(24, this.splitStagger)}ms`);
    host.classList.add('split-ready');

    if (typeof IntersectionObserver === 'undefined') {
      host.classList.add('split-in');
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          host.classList.add('split-in');
          this.observer?.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' }
    );
    this.observer.observe(host);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
