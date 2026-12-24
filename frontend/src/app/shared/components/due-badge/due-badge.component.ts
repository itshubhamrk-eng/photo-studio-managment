import { Component, Input } from '@angular/core';
import { DatePipe } from '@angular/common';

/** Local calendar date as yyyy-mm-dd, the format the server uses for due dates. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "3 days late", "Due today" or "Due 4 Jan" for a workflow step. */
@Component({
  selector: 'app-due-badge',
  standalone: true,
  imports: [DatePipe],
  template: `
    @if (daysLate > 0) {
      <span class="badge badge-red">{{ daysLate }} {{ daysLate === 1 ? 'day' : 'days' }} late</span>
    } @else if (dueDate === today) {
      <span class="badge badge-amber">Due today</span>
    } @else if (dueDate) {
      <span class="badge badge-gray">Due {{ dueDate | date:'d MMM' }}</span>
    }
  `
})
export class DueBadgeComponent {
  @Input() dueDate?: string;
  @Input() daysLate = 0;
  today = todayIso();
}
