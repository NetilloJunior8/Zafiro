import { Directive, ElementRef, HostListener, inject } from '@angular/core';

@Directive({
  selector: '[appTiltGlow]',
  standalone: true
})
export class TiltGlowDirective {
  private readonly el = inject(ElementRef<HTMLElement>);

  @HostListener('pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const node = this.el.nativeElement;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rx = (0.5 - y) * 5;
    const ry = (x - 0.5) * 6;

    node.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    node.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    node.style.setProperty('--glow-op', '1');
    node.style.transform = `perspective(960px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
  }

  @HostListener('pointerleave')
  onPointerLeave(): void {
    const node = this.el.nativeElement;
    node.style.setProperty('--glow-op', '0');
    node.style.transform = '';
  }
}
