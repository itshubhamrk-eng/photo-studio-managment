import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { DriveConnectionStatus } from '../../shared/models/drive.models';
import { Studio } from '../../shared/models/studio.models';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatCardModule, MatButtonModule, MatIconModule,
    MatSlideToggleModule, MatDividerModule, MatFormFieldModule, MatInputModule],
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

      @if (auth.studioId && auth.isStudioAdmin()) {
        <mat-card>
          <mat-card-header><mat-card-title>Billing Details (for GST Invoices)</mat-card-title></mat-card-header>
          <mat-card-content>
            <div class="billing-fields">
              <mat-form-field appearance="outline">
                <mat-label>GST Number (GSTIN)</mat-label>
                <input matInput [(ngModel)]="studio.gstNumber" maxlength="15" placeholder="22AAAAA0000A1Z5">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>PAN Number</mat-label>
                <input matInput [(ngModel)]="studio.panNumber" maxlength="10" placeholder="AAAAA0000A">
              </mat-form-field>
            </div>
            <button mat-raised-button color="primary" [disabled]="studioSaving" (click)="saveBillingDetails()">
              <mat-icon>save</mat-icon> Save
            </button>
          </mat-card-content>
        </mat-card>
      }

      <mat-card>
        <mat-card-header><mat-card-title>Integrations</mat-card-title></mat-card-header>
        <mat-card-content>
          <div class="setting-row">
            <div>
              <div class="setting-label">Google Drive</div>
              <div class="setting-desc">
                @if (driveStatus?.connected) {
                  Connected as {{ driveStatus?.connectedEmail }}
                } @else {
                  Connect your studio's Drive to push order photos and share a link with clients
                }
              </div>
            </div>
            @if (driveStatus?.connected) {
              <button mat-stroked-button color="warn" [disabled]="driveLoading" (click)="disconnectDrive()">
                <mat-icon>link_off</mat-icon> Disconnect
              </button>
            } @else {
              <button mat-stroked-button color="primary" [disabled]="driveLoading" (click)="connectDrive()">
                <mat-icon>add_link</mat-icon> Connect
              </button>
            }
          </div>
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
    .setting-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; gap: 12px; }
    .setting-label { font-weight: 500; }
    .setting-desc { font-size: 12px; opacity: 0.6; }
    .info-row { padding: 6px 0; }
    .billing-fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
  `]
})
export class SettingsComponent implements OnInit {
  driveStatus: DriveConnectionStatus | null = null;
  driveLoading = false;
  studio: Partial<Studio> = {};
  studioSaving = false;

  constructor(
    public theme: ThemeService,
    public auth: AuthService,
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParams;
    if (params['driveConnected']) {
      this.toastr.success('Google Drive connected successfully');
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
    } else if (params['driveError']) {
      this.toastr.error('Could not connect Google Drive. Please try again.');
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
    }
    this.loadDriveStatus();
    if (this.auth.studioId && this.auth.isStudioAdmin()) {
      this.api.getStudio(this.auth.studioId).subscribe(s => this.studio = s);
    }
  }

  loadDriveStatus(): void {
    this.api.getGoogleDriveStatus().subscribe(s => this.driveStatus = s);
  }

  saveBillingDetails(): void {
    if (!this.auth.studioId) return;
    this.studioSaving = true;
    this.api.updateStudio(this.auth.studioId, {
      gstNumber: this.studio.gstNumber,
      panNumber: this.studio.panNumber
    }).subscribe({
      next: s => { this.studio = s; this.studioSaving = false; this.toastr.success('Billing details saved'); },
      error: () => { this.studioSaving = false; }
    });
  }

  connectDrive(): void {
    this.driveLoading = true;
    this.api.getGoogleDriveConnectUrl().subscribe({
      next: r => window.location.href = r.url,
      error: () => { this.driveLoading = false; this.toastr.error('Could not start Google Drive connection'); }
    });
  }

  disconnectDrive(): void {
    if (!confirm('Disconnect Google Drive? Existing shared folders will remain accessible, but new pushes will require reconnecting.')) return;
    this.driveLoading = true;
    this.api.disconnectGoogleDrive().subscribe({
      next: () => {
        this.driveLoading = false;
        this.toastr.success('Google Drive disconnected');
        this.loadDriveStatus();
      },
      error: () => { this.driveLoading = false; }
    });
  }
}
