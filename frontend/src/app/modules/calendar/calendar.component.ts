import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { ApiService } from '../../core/services/api.service';
import { HumanizePipe, humanize } from '../../shared/pipes/humanize.pipe';

// White event text sits on c1, so every c1 keeps at least 4.5:1 against white
const EVENT_COLORS: Record<string, { c1: string; c2: string }> = {
  WEDDING:     { c1: '#be185d', c2: '#f43f5e' },
  ENGAGEMENT:  { c1: '#7e22ce', c2: '#d946ef' },
  PRE_WEDDING: { c1: '#a21caf', c2: '#c026d3' },
  BIRTHDAY:    { c1: '#b45309', c2: '#f97316' },
  MATERNITY:   { c1: '#0f766e', c2: '#06b6d4' },
  CORPORATE:   { c1: '#1d4ed8', c2: '#2563eb' },
  PORTRAIT:    { c1: '#4f46e5', c2: '#8b5cf6' },
  OTHER:       { c1: '#475569', c2: '#94a3b8' },
};

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, FullCalendarModule, HumanizePipe],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Calendar</h1>
          <p class="page-subtitle">Every shoot and event, at a glance</p>
        </div>
        <a routerLink="/orders/new" class="btn-primary">
          <mat-icon>add</mat-icon> New Booking
        </a>
      </div>

      <div class="legend animate-fade-up">
        @for (entry of legendItems; track entry.type) {
          <div class="legend-item" [style.--l1]="entry.color.c1" [style.--l2]="entry.color.c2">
            <span class="dot"></span>
            {{ entry.type | humanize }}
          </div>
        }
      </div>

      <div class="cal-card card card-3d animate-fade-up">
        <full-calendar [options]="calendarOptions" />
      </div>

    </div>
  `,
  styles: [`
    .legend { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: var(--sp-3); }
    .legend-item {
      display: flex; align-items: center; gap: 6px;
      font-size: 12px; font-weight: 600; color: var(--c-text-2);
      padding: 5px 12px 5px 8px; border-radius: 100px;
      background: var(--c-surface); border: 1px solid var(--c-border);
      transition: all var(--t-fast);
    }
    .legend-item:hover { border-color: var(--l2); background: color-mix(in srgb, var(--l1) 8%, var(--c-surface)); }
    .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; background: linear-gradient(135deg, var(--l1), var(--l2)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--l1) 18%, transparent); }

    .cal-card { padding: var(--card-pad); }

    ::ng-deep .cal-card {
      .fc { font-family: 'Plus Jakarta Sans', sans-serif; }

      .fc-toolbar-title { font-size: 19px !important; font-weight: 800; letter-spacing: -0.3px; color: var(--c-text); }

      .fc-toolbar.fc-header-toolbar { margin-bottom: 18px !important; flex-wrap: wrap; gap: 10px; }

      .fc-button {
        background: var(--c-surface) !important;
        border: 1.5px solid var(--c-border) !important;
        color: var(--c-text-2) !important;
        font-weight: 600 !important;
        font-size: 12.5px !important;
        text-transform: capitalize !important;
        box-shadow: none !important;
        padding: 6px 13px !important;
        border-radius: var(--r-md) !important;
        transition: all var(--t-fast) !important;
      }
      .fc-button:hover:not(:disabled) { background: var(--brand-alpha) !important; border-color: var(--brand) !important; color: var(--brand-text) !important; }
      .fc-button-primary:not(:disabled).fc-button-active,
      .fc-button-primary:not(:disabled):active {
        background: linear-gradient(135deg, var(--brand), var(--brand-dark)) !important;
        border-color: var(--brand) !important;
        color: #fff !important;
      }
      .fc-today-button { text-transform: capitalize !important; }
      .fc-today-button:disabled { opacity: 0.4 !important; }

      .fc-icon { font-size: 15px !important; }

      .fc-theme-standard td, .fc-theme-standard th, .fc-theme-standard .fc-scrollgrid {
        border-color: var(--c-border) !important;
      }
      .fc-scrollgrid { border-radius: var(--r-lg); overflow: hidden; }

      .fc-col-header-cell {
        background: var(--c-surface-2);
        padding: 9px 0 !important;
        .fc-col-header-cell-cushion { font-size: 11px; font-weight: 700; color: var(--c-text-3); text-transform: uppercase; letter-spacing: 0.5px; text-decoration: none; }
      }

      .fc-daygrid-day { transition: background var(--t-fast); }
      .fc-daygrid-day:hover { background: var(--c-surface-2); }
      .fc-day-today { background: var(--brand-alpha) !important; }
      .fc-daygrid-day-number {
        font-size: 12.5px; font-weight: 600; color: var(--c-text-2);
        padding: 6px 8px !important; text-decoration: none;
      }
      .fc-day-today .fc-daygrid-day-number {
        color: #fff; background: linear-gradient(135deg, var(--brand), var(--brand-dark));
        width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;
        border-radius: 50%; margin: 4px; font-weight: 700;
      }
      .fc-day-other .fc-daygrid-day-number { color: var(--c-text-3); }

      .fc-event {
        cursor: pointer; border: none !important; border-radius: var(--r-sm) !important;
        padding: 2px 6px !important; font-size: 11.5px !important; font-weight: 600 !important;
        box-shadow: 0 1px 3px rgba(0,0,0,0.12);
        transition: transform var(--t-fast), box-shadow var(--t-fast);
      }
      .fc-event:hover { transform: translateY(-1px) scale(1.01); box-shadow: 0 4px 10px rgba(0,0,0,0.18); }
      .fc-event-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .fc-daygrid-more-link { white-space: normal; font-size: 11px; }
      .fc-daygrid-event-dot { display: none; }

      .fc-timegrid-slot-label-cushion { font-size: 11.5px; color: var(--c-text-3); }
      .fc-timegrid-axis-cushion { font-size: 11px; color: var(--c-text-3); }
      .fc-timegrid-now-indicator-line { border-color: var(--danger) !important; }
      .fc-timegrid-now-indicator-arrow { border-color: var(--danger) !important; color: var(--danger-text) !important; }

      .fc-more-link { font-size: 11px; font-weight: 600; color: var(--brand-text); }
      .fc-popover { border-radius: var(--r-lg) !important; border-color: var(--c-border) !important; box-shadow: 0 12px 32px rgba(0,0,0,0.18) !important; overflow: hidden; }
      .fc-popover-header { background: var(--c-surface-2) !important; color: var(--c-text) !important; font-weight: 700 !important; }
    }
  `]
})
export class CalendarViewComponent implements OnInit {
  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    events: [],
    eventDidMount: info => info.el.title = info.event.title,
    eventClick: (info) => this.onEventClick(info),
    height: 'auto',
    editable: false,
    selectable: true,
    dayMaxEvents: 3
  };

  legendItems = Object.entries(EVENT_COLORS).map(([type, color]) => ({ type, color }));

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    // Past shoots stay on the calendar too; only cancelled bookings are left out
    this.api.getOrders({ size: 1000 }).subscribe(page => {
      const events: EventInput[] = page.content.filter(o => o.eventDate && o.status !== 'CANCELLED').map(o => {
        const color = (EVENT_COLORS[o.eventType] || EVENT_COLORS['OTHER']).c1;
        const title = `${o.clientName} — ${humanize(o.eventType)}`;
        return { id: String(o.id), title, start: o.eventDate, backgroundColor: color, borderColor: color };
      });
      this.calendarOptions = { ...this.calendarOptions, events };
    });
  }

  onEventClick(info: { event: { id: string } }): void {
    this.router.navigate(['/orders', info.event.id]);
  }
}
