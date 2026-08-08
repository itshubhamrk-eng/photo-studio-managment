import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatSlideToggleModule, MatDividerModule],
  template: `
    <div class="page-header"><h1>Settings</h1></div>

    <div class="settings-grid">
      <mat-card>
        <mat-card-header><mat-card-title>Appearance</mat-card-title></mat-card-header>
        <mat-card-content>
          <div class="setting-row">
            <div>
              <div class="setting-label">Dark Mode</div>
              <div class="setting-desc">Switch between light and dark theme</div>
            </div>
            <mat-slide-toggle [checked]="theme.isDark" (change)="theme.toggleTheme()" />
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card>
        <mat-card-header><mat-card-title>Account</mat-card-title></mat-card-header>
        <mat-card-content>
          <div class="info-row"><strong>Name:</strong> {{ auth.currentUser()?.fullName }}</div>
          <div class="info-row"><strong>Email:</strong> {{ auth.currentUser()?.email }}</div>
          <div class="info-row"><strong>Role:</strong> {{ auth.currentUser()?.roles?.join(', ') }}</div>
          <mat-divider style="margin: 12px 0" />
          <button mat-stroked-button color="warn" (click)="auth.logout()">
            <mat-icon>logout</mat-icon> Sign Out
          </button>
        </mat-card-content>
      </mat-card>

      <mat-card>
        <mat-card-header><mat-card-title>System Info</mat-card-title></mat-card-header>
        <mat-card-content>
          <div class="info-row"><strong>Version:</strong> 1.0.0</div>
          <div class="info-row"><strong>Backend:</strong> Spring Boot 3.3 + PostgreSQL</div>
          <div class="info-row"><strong>Frontend:</strong> Angular 18 + Material</div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .settings-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .setting-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; }
    .setting-label { font-weight: 500; }
    .setting-desc { font-size: 12px; opacity: 0.6; }
    .info-row { padding: 6px 0; }
  `]
})
export class SettingsComponent {
  constructor(public theme: ThemeService, public auth: AuthService) {}
}
