import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';

interface CalendarCell {
  iso: string | null;
  dayNum: number | null;
  past: boolean;
  occupied: boolean;
}

@Component({
  selector: 'app-availability-calendar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cal-box">
      <div class="cal-head">
        <button type="button" class="cal-nav-btn" (click)="shiftMonth(-1)" aria-label="Mes anterior">‹</button>
        <strong class="cal-title">{{ monthLabel() }}</strong>
        <button type="button" class="cal-nav-btn" (click)="shiftMonth(1)" aria-label="Mes siguiente">›</button>
      </div>

      <div class="cal-weekdays">
        <span>Do</span><span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span><span>Sá</span>
      </div>

      <div class="cal-grid tabular-nums">
        @for (cell of cells(); track $index) {
          @if (cell.iso) {
            <button
              type="button"
              class="cal-day"
              [class.selected]="selectedDate === cell.iso"
              [class.occupied]="cell.occupied"
              [class.past]="cell.past"
              [disabled]="cell.past"
              (click)="selectDay(cell.iso)"
            >
              {{ cell.dayNum }}
            </button>
          } @else {
            <span class="cal-empty"></span>
          }
        }
      </div>

      <div class="cal-legend">
        <span><i class="dot free"></i> Disponible</span>
        <span><i class="dot busy"></i> Apartada</span>
        <span><i class="dot sel"></i> Seleccionada</span>
      </div>
    </div>
  `,
  styles: [`
    .cal-box {
      padding: 0.9rem;
      border-radius: 18px;
      background: var(--bg-card-solid);
      border: 1px solid var(--border-subtle);
      margin-bottom: 1rem;
    }

    .cal-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.65rem;
    }

    .cal-title {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 1.35rem;
      text-transform: capitalize;
    }

    .cal-nav-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid var(--border-subtle);
      background: var(--surface-tint);
      color: var(--text-primary);
      font-size: 1.2rem;
      cursor: pointer;
    }

    .cal-weekdays,
    .cal-grid {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 4px;
      text-align: center;
    }

    .cal-weekdays span {
      font-size: 0.7rem;
      font-weight: 700;
      color: var(--text-muted);
      padding-bottom: 0.25rem;
    }

    .cal-day {
      min-height: 40px;
      border-radius: 10px;
      border: 1px solid rgba(15, 118, 110, 0.25);
      background: rgba(15, 118, 110, 0.08);
      color: var(--text-primary);
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
      transition: all 0.18s ease;

      &.occupied {
        background: rgba(217, 119, 6, 0.16);
        border-color: rgba(217, 119, 6, 0.45);
        color: #b45309;
      }

      &.past {
        opacity: 0.3;
        background: transparent;
        border-color: transparent;
        cursor: not-allowed;
      }

      &.selected {
        background: var(--btn-gradient);
        border-color: transparent;
        color: #ffffff;
        box-shadow: 0 6px 14px -4px var(--glow-a);
      }
    }

    .cal-empty {
      min-height: 40px;
    }

    .cal-legend {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 0.9rem;
      margin-top: 0.7rem;
      font-size: 0.72rem;
      color: var(--text-muted);

      i {
        display: inline-block;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        margin-right: 4px;
      }

      .free { background: #0f766e; }
      .busy { background: #d97706; }
      .sel { background: #16338a; }
    }
  `]
})
export class AvailabilityCalendarComponent implements OnChanges {
  private readonly api = inject(ApiService);

  @Input() venueSlug = 'imperio-zafiro';
  @Input() selectedDate = '';
  @Output() datePicked = new EventEmitter<string>();

  readonly viewYear = signal(new Date().getFullYear());
  readonly viewMonth = signal(new Date().getMonth()); // 0..11
  private readonly occupied = signal<Set<string>>(new Set());

  readonly monthLabel = computed(() => {
    const names = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return `${names[this.viewMonth()]} ${this.viewYear()}`;
  });

  readonly cells = computed<CalendarCell[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayIso = new Date().toISOString().split('T')[0];
    const occ = this.occupied();

    const list: CalendarCell[] = [];
    for (let i = 0; i < firstDow; i++) {
      list.push({ iso: null, dayNum: null, past: false, occupied: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({
        iso,
        dayNum: d,
        past: iso < todayIso,
        occupied: occ.has(iso)
      });
    }
    return list;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['venueSlug']) {
      this.fetchMonth();
    }
  }

  shiftMonth(delta: number): void {
    let m = this.viewMonth() + delta;
    let y = this.viewYear();
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    this.viewMonth.set(m);
    this.viewYear.set(y);
    this.fetchMonth();
  }

  selectDay(iso: string): void {
    this.datePicked.emit(iso);
  }

  private fetchMonth(): void {
    this.api.getMonthAvailability(this.venueSlug, this.viewYear(), this.viewMonth() + 1).subscribe({
      next: (res) => this.occupied.set(new Set(res.occupiedDates)),
      error: () => this.occupied.set(new Set())
    });
  }
}
