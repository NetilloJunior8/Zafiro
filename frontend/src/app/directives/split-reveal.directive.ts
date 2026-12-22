import { Directive, ElementRef, Input, NgZone, OnDestroy, afterNextRender, inject } from '@angular/core';

/**
 * Editorial letter-by-letter reveal.
 * Splits STATIC text of the host (keeping inline elements like <em>) into
 * per-character spans and reveals them with a stagger when scrolled into view.
 * Runs fully outside Angular's zone for zero change-detection cost.
 */
@Directive({
  selector: '[appSplitReveal]',
  standalone: true
})
export class SplitRevealDirective implements OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private observer?: IntersectionObserver;

  @Input() splitStagger = 22;

  constructor() {
    afterNextRender(() => this.ngZone.runOutsideAngular(() => this.init()));
  }

  private init(): void {
    const host = this.el.nativeElement;
    if (host.classList.contains('split-ready')) return;

    const label = (host.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (label) host.setAttribute('aria-label', label);

    let index = 0;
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
            for (const ch of Array.from(part)) {
              const c = document.createElement('span');
              c.className = 'split-char';
              c.style.setProperty('--ci', String(index++));
              c.textContent = ch;
              word.appendChild(c);
            }
            frag.appendChild(word);
          }
          child.parentNode?.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      }
    };

    walk(host);
    host.style.setProperty('--split-stagger', `${this.splitStagger}ms`);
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
      { threshold: 0.2, rootMargin: '0px 0px -40px 0px' }
    );
    this.observer.observe(host);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
