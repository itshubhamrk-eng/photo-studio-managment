import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { ApiService } from '../../core/services/api.service';
import { HumanizePipe, humanize } from '../../shared/pipes/humanize.pipe';

const EVENT_COLORS: Record<string, string> = {
  WEDDING: '#e91e63', ENGAGEMENT: '#9c27b0', PRE_WEDDING: '#673ab7',
  BIRTHDAY: '#ff9800', MATERNITY: '#4caf50', CORPORATE: '#2196f3',
  PORTRAIT: '#00bcd4', OTHER: '#9e9e9e'
};

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatChipsModule, FullCalendarModule, HumanizePipe],
  template: `
    <div class="page-header">
      <h1>Calendar</h1>
      <button mat-raised-button color="primary" routerLink="/orders/new">
        <mat-icon>add</mat-icon> New Booking
      </button>
    </div>

    <!-- Legend -->
    <div class="legend">
      @for (entry of legendItems; track entry.type) {
        <div class="legend-item">
          <span class="dot" [style.background]="entry.color"></span>
          {{ entry.type | humanize }}
        </div>
      }
    </div>

    <mat-card>
      <mat-card-content>
        <full-calendar [options]="calendarOptions" />
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .legend { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .legend-item { display: flex; align-items: center; gap: 6px; font-size: 13px; }
    .dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    ::ng-deep .fc-event { cursor: pointer; border: none !important; }
    ::ng-deep .fc-toolbar-title { font-size: 18px !important; }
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
    eventClick: (info) => this.onEventClick(info),
    height: 'auto',
    editable: false,
    selectable: true
  };

  legendItems = Object.entries(EVENT_COLORS).map(([type, color]) => ({ type, color }));

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getUpcomingEvents(365).subscribe(events => {
      const calEvents: EventInput[] = events.map(e => ({
        id: e.orderId.toString(),
        title: `${e.clientName} — ${humanize(e.eventType)}`,
        start: e.eventDate,
        backgroundColor: EVENT_COLORS[e.eventType] || '#9e9e9e',
        extendedProps: e
      }));
      this.calendarOptions = { ...this.calendarOptions, events: calEvents };
    });
  }

  onEventClick(info: any): void {
    const orderId = info.event.id;
    window.location.href = `/orders/${orderId}`;
  }
}
