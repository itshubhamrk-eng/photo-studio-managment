import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

/** One honest page for a module that is in the menu but not built yet. */
@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ heading }}</h1>
          <p class="page-subtitle">{{ subtitle }}</p>
        </div>
      </div>
      <div class="card coming-soon">
        <div class="empty-icon"><mat-icon>{{ icon }}</mat-icon></div>
        <h2>Not available yet</h2>
        <p>{{ message }}</p>
        <a [routerLink]="home" class="btn-secondary"><mat-icon>arrow_back</mat-icon> Back to Dashboard</a>
      </div>
    </div>
  `
})
export class ComingSoonComponent {
  @Input({ required: true }) heading = '';
  @Input() subtitle = '';
  @Input() icon = 'construction';
  @Input() message = '';
  @Input() home = '/dashboard';
}
