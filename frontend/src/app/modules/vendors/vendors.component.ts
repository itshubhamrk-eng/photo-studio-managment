import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-vendors',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Vendors</h1>
          <p class="page-subtitle">Manage printing vendors, equipment suppliers and service partners</p>
        </div>
        <button class="btn-primary">
          <mat-icon>add</mat-icon> Add Vendor
        </button>
      </div>

      <!-- Vendor Type Cards -->
      <div class="grid-4 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">
        @for (v of vendorTypes; track v.label) {
          <div class="vendor-type-card">
            <div class="vt-icon" [style.background]="v.color"><mat-icon>{{ v.icon }}</mat-icon></div>
            <div class="vt-label">{{ v.label }}</div>
            <div class="vt-count">{{ v.count }} vendors</div>
          </div>
        }
      </div>

      <div class="card animate-fade-up" style="padding:0;overflow:hidden">
        <div class="coming-soon">
          <div class="cs-icon" style="background:linear-gradient(135deg,#06b6d4,#3b82f6)">
            <mat-icon>storefront</mat-icon>
          </div>
          <h3>Vendor Management</h3>
          <p>Manage your printing labs, equipment rental partners, and service vendors. Track contacts, pricing and order history in one place.</p>
          <a routerLink="/dashboard" class="btn-secondary btn-sm">
            <mat-icon>arrow_back</mat-icon> Back to Dashboard
          </a>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .vendor-type-card { display:flex; flex-direction:column; align-items:center; gap:10px; padding:24px 16px; border-radius:var(--r-xl); background:var(--c-surface); border:1px solid var(--c-border); text-align:center; transition:all var(--t-fast); &:hover { box-shadow:var(--shadow-md); transform:translateY(-2px); } }
    .vt-icon { width:52px; height:52px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { font-size:24px; color:white; } }
    .vt-label { font-size:14px; font-weight:700; color:var(--c-text); }
    .vt-count { font-size:12px; color:var(--c-text-2); }
    .coming-soon { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 40px; text-align:center; gap:var(--sp-2); }
    .cs-icon { width:64px; height:64px; border-radius:var(--r-xl); display:flex; align-items:center; justify-content:center; mat-icon { font-size:32px; color:white; } }
    .coming-soon h3 { font-size:20px; font-weight:800; color:var(--c-text); margin:0; }
    .coming-soon p { font-size:14px; color:var(--c-text-2); max-width:420px; line-height:1.7; margin:0; }
  `]
})
export class VendorsComponent {
  vendorTypes = [
    { label: 'Printing Labs',    count: 0, icon: 'print',       color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { label: 'Equipment Rental', count: 0, icon: 'camera',      color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    { label: 'Album Suppliers',  count: 0, icon: 'photo_album', color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
    { label: 'Other Services',   count: 0, icon: 'storefront',  color: 'linear-gradient(135deg,#10b981,#059669)' },
  ];
}
