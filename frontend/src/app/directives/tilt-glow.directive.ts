import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

@Directive({
  selector: '[appTiltGlow]',
  standalone: true
})
export class TiltGlowDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private rafId: number | null = null;
  private latestEvent: PointerEvent | null = null;

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.latestEvent = event;
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      const ev = this.latestEvent;
      if (!ev) return;
      const node = this.el.nativeElement;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = (ev.clientX - rect.left) / rect.width;
      const y = (ev.clientY - rect.top) / rect.height;
      const rx = (0.5 - y) * 4.5;
      const ry = (x - 0.5) * 5.5;

      node.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      node.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      node.style.setProperty('--glow-op', '1');
      node.style.transform = `perspective(960px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
    });
  };

  private readonly onLeave = (): void => {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.latestEvent = null;
    const node = this.el.nativeElement;
    node.style.setProperty('--glow-op', '0');
    node.style.transform = '';
  };

  ngOnInit(): void {
    const node = this.el.nativeElement;
    this.ngZone.runOutsideAngular(() => {
      node.addEventListener('pointermove', this.onMove, { passive: true });
      node.addEventListener('pointerleave', this.onLeave, { passive: true });
    });
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    const node = this.el.nativeElement;
    node.removeEventListener('pointermove', this.onMove);
    node.removeEventListener('pointerleave', this.onLeave);
  }
}
