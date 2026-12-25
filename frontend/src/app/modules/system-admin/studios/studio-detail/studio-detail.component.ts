import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../../core/services/api.service';
import { Studio } from '../../../../shared/models/studio.models';

@Component({
  selector: 'app-studio-detail',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ studio?.studioName }}</h1>
          <p class="page-subtitle">Studio Details</p>
        </div>
        <div style="display:flex;gap:8px">
          <a routerLink="/system-admin/studios" class="btn-ghost">
            <mat-icon>arrow_back</mat-icon> Back
          </a>
          <a [routerLink]="['/system-admin/studios', studioId, 'edit']" class="btn-secondary">
            <mat-icon>edit</mat-icon> Edit
          </a>
          @if (studio?.status === 'ACTIVE') {
            <button class="btn-danger" (click)="toggleStatus('SUSPENDED')">
              <mat-icon>block</mat-icon> Suspend
            </button>
          } @else {
            <button class="btn-primary" (click)="toggleStatus('ACTIVE')">
              <mat-icon>check_circle</mat-icon> Activate
            </button>
          }
        </div>
      </div>

      @if (!studio) {
        <div class="grid-3">
          @for (i of [1,2,3]; track i) {
            <div class="card" style="padding:var(--card-pad)">
              <div class="skeleton" style="height:80px"></div>
            </div>
          }
        </div>
      } @else {
        <div class="grid-main-aside animate-fade-up">

          <!-- Main info -->
          <div class="flex-col gap-4">

            <div class="card" style="padding:var(--card-pad)">
              <div class="heading-sm mb-3">Studio Information</div>
              <div class="info-grid">
                <div class="info-item"><span class="info-label">Studio Name</span><span class="info-val">{{ studio.studioName }}</span></div>
                <div class="info-item"><span class="info-label">Owner</span><span class="info-val">{{ studio.ownerName }}</span></div>
                <div class="info-item"><span class="info-label">Email</span><span class="info-val">{{ studio.email }}</span></div>
                <div class="info-item"><span class="info-label">Mobile</span><span class="info-val">{{ studio.mobile }}</span></div>
                <div class="info-item"><span class="info-label">City</span><span class="info-val">{{ studio.city || '—' }}</span></div>
                <div class="info-item"><span class="info-label">State</span><span class="info-val">{{ studio.state || '—' }}</span></div>
                <div class="info-item" style="grid-column:1/-1"><span class="info-label">Address</span><span class="info-val">{{ studio.address || '—' }}</span></div>
                <div class="info-item"><span class="info-label">Created</span><span class="info-val">{{ studio.createdAt | date:'d MMM y' }}</span></div>
                <div class="info-item"><span class="info-label">Status</span>
                  <span style="justify-self:start;align-self:flex-start" class="badge" [class]="statusBadge(studio.status)">{{ studio.status | titlecase }}</span>
                </div>
              </div>
            </div>

            <div class="card" style="padding:var(--card-pad)">
              <div class="heading-sm mb-3">Subscription & Storage</div>
              <div class="info-grid">
                <div class="info-item"><span class="info-label">Plan</span><span class="info-val">{{ studio.subscriptionPlan | titlecase }}</span></div>
                <div class="info-item"><span class="info-label">Storage Limit</span><span class="info-val">{{ studio.storageLimitGb }} GB</span></div>
                <div class="info-item"><span class="info-label">Used</span><span class="info-val">{{ studio.storageUsedGb }} GB</span></div>
              </div>
              <div class="progress-track" style="margin-top:12px">
                <div class="progress-fill"
                  [style.width.%]="(studio.storageUsedGb / studio.storageLimitGb) * 100"></div>
              </div>
              <div class="text-sm muted mt-1">
                {{ studio.storageUsedGb }} / {{ studio.storageLimitGb }} GB used
              </div>
            </div>

          </div>

          <!-- Side stats -->
          <div class="flex-col gap-3">
            <div class="card" style="padding:var(--card-pad)">
              <div class="heading-sm mb-3">Quick Stats</div>
              <div class="flex-col gap-3">
                <div class="stat-row">
                  <div class="sr-icon bg-brand"><mat-icon>assignment</mat-icon></div>
                  <div><div class="sr-val">{{ studio.totalOrders }}</div><div class="sr-lbl">Total Orders</div></div>
                </div>
                <div class="stat-row">
                  <div class="sr-icon bg-green"><mat-icon>badge</mat-icon></div>
                  <div><div class="sr-val">{{ studio.totalEmployees }}</div><div class="sr-lbl">Active Employees</div></div>
                </div>
              </div>
            </div>

            <div class="card" style="padding:var(--card-pad)">
              <div class="heading-sm mb-3">Actions</div>
              <div class="flex-col gap-2">
                <a [routerLink]="['/system-admin/studios', studioId, 'edit']" class="btn-secondary w-full">
                  <mat-icon>edit</mat-icon> Edit Studio
                </a>
                @if (studio.status === 'ACTIVE') {
                  <button class="btn-danger w-full" (click)="toggleStatus('SUSPENDED')">
                    <mat-icon>block</mat-icon> Suspend Studio
                  </button>
                } @else {
                  <button class="btn-primary w-full" (click)="toggleStatus('ACTIVE')">
                    <mat-icon>check_circle</mat-icon> Activate Studio
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .info-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 12px 24px; }
    .info-item { display: flex; flex-direction: column; gap: 3px; }
    .info-label{ font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--c-text-3); }
    .info-val  { font-size: 14px; font-weight: 500; color: var(--c-text); }
    .stat-row  { display: flex; align-items: center; gap: 12px; }
    .sr-icon   { width: 40px; height: 40px; border-radius: var(--r-lg); display: flex; align-items: center; justify-content: center; mat-icon { font-size: 20px; color: white; } }
    .sr-val    { font-size: 20px; font-weight: 800; color: var(--c-text); letter-spacing: -0.4px; }
    .sr-lbl    { font-size: 11px; color: var(--c-text-2); font-weight: 500; }
    @media(max-width:600px) { .info-grid { grid-template-columns: 1fr; } }
  `]
})
export class StudioDetailComponent implements OnInit {
  studio?: Studio;
  studioId!: number;

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.studioId = +this.route.snapshot.params['id'];
    this.api.getStudio(this.studioId).subscribe(s => this.studio = s);
  }

  toggleStatus(status: string) {
    const verb = status === 'ACTIVE' ? 'activate' : 'suspend';
    if (!confirm(`Are you sure you want to ${verb} this studio?`)) return;
    this.api.updateStudioStatus(this.studioId, status).subscribe(s => {
      this.studio = s;
      this.toastr.success(`Studio ${status === 'ACTIVE' ? 'activated' : 'suspended'}`);
    });
  }

  statusBadge(status: string): string {
    return { ACTIVE: 'badge badge-green', SUSPENDED: 'badge badge-red', INACTIVE: 'badge badge-gray' }[status] ?? 'badge';
  }
}
