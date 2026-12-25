import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ToastrService } from 'ngx-toastr';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { DriveConnectionStatus } from '../../shared/models/drive.models';
import { Studio } from '../../shared/models/studio.models';
import { humanize } from '../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatSlideToggleModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1 class="page-title">Profile & Settings</h1>
          <p class="page-subtitle">Your account, appearance and studio details</p>
        </div>
      </div>

      <div class="settings-grid">
        <section class="card card-body">
          <h2 class="card-title">Account</h2>
          <dl class="info-list">
            <div><dt>Name</dt><dd>{{ auth.currentUser()?.fullName }}</dd></div>
            <div><dt>Email</dt><dd>{{ auth.currentUser()?.email }}</dd></div>
            <div><dt>Role</dt><dd>{{ roles }}</dd></div>
            @if (auth.currentUser()?.studioName) { <div><dt>Studio</dt><dd>{{ auth.currentUser()?.studioName }}</dd></div> }
          </dl>
          <button class="btn-secondary sign-out" (click)="auth.logout()"><mat-icon>logout</mat-icon> Sign Out</button>
        </section>

        <section class="card card-body">
          <h2 class="card-title">Appearance</h2>
          <div class="setting-row">
            <div>
              <div class="setting-label">Dark mode</div>
              <div class="muted text-sm">Easier on the eyes in a dim editing room</div>
            </div>
            <mat-slide-toggle aria-label="Dark mode" [checked]="theme.isDark" (change)="theme.toggleTheme()" />
          </div>
        </section>

        @if (auth.studioId && auth.isStudioAdmin()) {
          <section class="card card-body">
            <h2 class="card-title">Billing Details for GST Invoices</h2>
            <form #billing="ngForm" (ngSubmit)="saveBillingDetails()">
              <div class="form-group">
                <label for="settings-gst">GST number (GSTIN)</label>
                <input id="settings-gst" name="gst" class="form-control upper" [(ngModel)]="studio.gstNumber" maxlength="15"
                  pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]{3}" placeholder="22AAAAA0000A1Z5" #gst="ngModel">
                @if (gst.invalid && gst.touched) { <div class="field-error">Enter the 15-character GSTIN, for example 22AAAAA0000A1Z5</div> }
              </div>
              <div class="form-group">
                <label for="settings-pan">PAN number</label>
                <input id="settings-pan" name="pan" class="form-control upper" [(ngModel)]="studio.panNumber" maxlength="10"
                  pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" placeholder="AAAAA0000A" #pan="ngModel">
                @if (pan.invalid && pan.touched) { <div class="field-error">Enter the 10-character PAN, for example AAAAA0000A</div> }
              </div>
              <button type="submit" class="btn-primary" [disabled]="studioSaving || billing.invalid"><mat-icon>save</mat-icon> Save</button>
            </form>
          </section>
        }

        @if (auth.studioId && auth.isStudioAdmin()) {
          <section class="card card-body">
            <h2 class="card-title">Integrations</h2>
            <div class="setting-row">
              <div>
                <div class="setting-label">Google Drive</div>
                <div class="muted text-sm">
                  @if (driveStatus?.connected) {
                    Connected as {{ driveStatus?.connectedEmail }}
                  } @else {
                    Connect your studio's Drive to send booking photos there and share a link with clients
                  }
                </div>
              </div>
              @if (driveStatus?.connected) {
                <button class="btn-secondary" [disabled]="driveLoading" (click)="disconnectDrive()"><mat-icon>link_off</mat-icon> Disconnect</button>
              } @else {
                <button class="btn-secondary" [disabled]="driveLoading" (click)="connectDrive()"><mat-icon>add_link</mat-icon> Connect</button>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
  styles: [`
    .settings-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr)); gap: var(--card-gap); align-items: start; }
    .setting-row { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); }
    .setting-label { font-weight: 600; color: var(--c-text); }
    .sign-out { margin-top: var(--sp-3); }
    .upper { text-transform: uppercase; &::placeholder { text-transform: none; } }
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
    if (this.auth.studioId && this.auth.isStudioAdmin()) {
      this.loadDriveStatus();
      this.api.getStudio(this.auth.studioId).subscribe(s => this.studio = s);
    }
  }

  get roles(): string {
    return (this.auth.currentUser()?.roles ?? []).map(r => humanize(r.replace('ROLE_', ''))).join(', ');
  }

  loadDriveStatus(): void {
    this.api.getGoogleDriveStatus().subscribe(s => this.driveStatus = s);
  }

  saveBillingDetails(): void {
    if (!this.auth.studioId) return;
    this.studioSaving = true;
    this.api.updateStudio(this.auth.studioId, {
      gstNumber: this.studio.gstNumber?.toUpperCase(),
      panNumber: this.studio.panNumber?.toUpperCase()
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
