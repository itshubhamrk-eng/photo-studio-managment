import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-impersonation-banner',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    @if (auth.isImpersonating()) {
      <div class="imp-banner">
        <div class="imp-left">
          <div class="imp-pulse"></div>
          <mat-icon class="imp-icon">admin_panel_settings</mat-icon>
          <div class="imp-text">
            <strong>Viewing as Studio Admin</strong>
            <span class="imp-studio">{{ auth.impersonation()?.studioName }}</span>
          </div>
          <div class="imp-divider"></div>
          <span class="imp-hint">
            <mat-icon>info_outline</mat-icon>
            All actions are audited
          </span>
        </div>
        <button class="imp-exit-btn" (click)="exit()" [disabled]="exiting">
          <mat-icon>logout</mat-icon>
          {{ exiting ? 'Returning…' : 'Return to System Admin' }}
        </button>
      </div>
    }
  `,
  styles: [`
    .imp-banner {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
      padding: 10px 24px;
      background: linear-gradient(135deg, #f59e0b, #f97316);
      color: white;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 13px;
      z-index: 200;
      box-shadow: 0 2px 8px rgba(245,158,11,0.4);
      position: relative;
    }
    .imp-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .imp-pulse {
      width: 10px; height: 10px; border-radius: 50%; background: white;
      animation: pulse-white 1.8s ease-in-out infinite; flex-shrink: 0;
    }
    @keyframes pulse-white {
      0%,100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(255,255,255,0.5); }
      50%      { opacity: 0.8; transform: scale(1.1); box-shadow: 0 0 0 6px rgba(255,255,255,0); }
    }
    .imp-icon { font-size: 18px; width: 18px; height: 18px; opacity: 0.9; }
    .imp-text { display: flex; align-items: center; gap: 8px; }
    .imp-text strong { font-weight: 700; font-size: 13px; }
    .imp-studio {
      background: rgba(255,255,255,0.25); border-radius: 999px;
      padding: 2px 10px; font-size: 12px; font-weight: 600;
    }
    .imp-divider { width: 1px; height: 18px; background: rgba(255,255,255,0.4); }
    .imp-hint { display: flex; align-items: center; gap: 4px; font-size: 11.5px; opacity: 0.85;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .imp-exit-btn {
      display: flex; align-items: center; gap: 6px;
      padding: 6px 16px; border-radius: 999px;
      border: 2px solid rgba(255,255,255,0.8); background: rgba(255,255,255,0.15);
      color: white; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12.5px;
      font-weight: 700; cursor: pointer; transition: all 0.2s; white-space: nowrap;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:hover:not(:disabled) { background: rgba(255,255,255,0.3); border-color: white; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
  `]
})
export class ImpersonationBannerComponent {
  auth    = inject(AuthService);
  api     = inject(ApiService);
  router  = inject(Router);
  toastr  = inject(ToastrService);
  exiting = false;

  exit(): void {
    const session = this.auth.impersonation();
    if (!session || this.exiting) return;
    this.exiting = true;

    // Restore original session first (token swap), then call exit API with admin token
    this.auth.exitImpersonation();

    this.api.exitImpersonation(session.auditId).subscribe({
      next: () => {
        this.exiting = false;
        this.toastr.success(`Returned from ${session.studioName}`);
        this.router.navigate(['/system-admin/studios']);
      },
      error: () => {
        // Session already restored; just navigate even if audit log update fails
        this.exiting = false;
        this.router.navigate(['/system-admin/studios']);
      }
    });
  }
}
