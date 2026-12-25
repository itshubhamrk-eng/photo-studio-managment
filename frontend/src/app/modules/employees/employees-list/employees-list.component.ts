import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Employee, EmployeeStatus, EmployeeRole } from '../../../shared/models/studio.models';

@Component({
  selector: 'app-employees-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Employees</h1>
          <p class="page-subtitle">{{ totalElements }} team members</p>
        </div>
        @if (canManage) {
          <a routerLink="new" class="btn-primary">
            <mat-icon>person_add</mat-icon> Add Employee
          </a>
        }
      </div>

      <!-- Filters -->
      <div class="filter-bar animate-fade-up">
        <div class="search-wrap">
          <mat-icon class="search-ic">search</mat-icon>
          <input aria-label="Search employees" class="search-input" [formControl]="searchCtrl" placeholder="Search employees…">
        </div>

        @for (f of statusFilters; track f.value) {
          <button class="filter-chip" [class.active]="activeStatus === f.value"
            (click)="setStatus(f.value)">
            {{ f.label }}
          </button>
        }
      </div>

      <!-- Loading skeletons -->
      @if (loading) {
        <div class="grid-3 stagger-children">
          @for (s of [1,2,3,4,5,6]; track s) {
            <div class="card" style="padding:var(--card-pad)">
              <div style="display:flex;gap:12px;align-items:center;margin-bottom:14px">
                <div class="skeleton" style="width:48px;height:48px;border-radius:50%;flex-shrink:0"></div>
                <div style="flex:1">
                  <div class="skeleton" style="height:15px;width:55%;margin-bottom:6px"></div>
                  <div class="skeleton" style="height:11px;width:35%"></div>
                </div>
              </div>
              <div class="skeleton" style="height:11px;width:70%;margin-bottom:6px"></div>
              <div class="skeleton" style="height:11px;width:50%"></div>
            </div>
          }
        </div>
      }

      <!-- Empty -->
      @else if (employees.length === 0) {
        <div class="empty-state animate-fade-up">
          <div class="empty-icon"><mat-icon>badge</mat-icon></div>
          <h3>No employees yet</h3>
          <p>Add your first team member to get started.</p>
          @if (canManage) {
            <a routerLink="new" class="btn-primary" style="margin-top:12px">
              <mat-icon>person_add</mat-icon> Add Employee
            </a>
          }
        </div>
      }

      <!-- Grid -->
      @else {
        <div class="grid-3 stagger-children">
          @for (e of employees; track e.id) {
            <div class="emp-card animate-fade-up">
              <div class="emp-top">
                <div class="emp-avatar avatar-gradient" [style.background]="roleGrad(e.role)"
                  style="width:48px;height:48px;font-size:16px;font-weight:800;border-radius:var(--r-lg)">
                  {{ e.name.charAt(0) }}
                </div>
                <div class="emp-info">
                  <div class="emp-name truncate">{{ e.name }}</div>
                  <div class="emp-code">{{ e.employeeCode }}</div>
                </div>
                <span class="badge" [class]="e.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'">
                  {{ e.status | titlecase }}
                </span>
              </div>

              <div class="emp-role">
                <div class="role-chip" [style.background]="roleGrad(e.role)">
                  <mat-icon>{{ roleIcon(e.role) }}</mat-icon>
                  {{ formatRole(e.role) }}
                </div>
              </div>

              <div class="emp-meta">
                <div class="em-row"><mat-icon>phone</mat-icon>{{ e.mobile }}</div>
                <div class="em-row truncate"><mat-icon>email</mat-icon>{{ e.email }}</div>
                @if (e.joiningDate) {
                  <div class="em-row"><mat-icon>event</mat-icon>Joined {{ e.joiningDate | date:'d MMM y' }}</div>
                }
                @if (e.username) {
                  <div class="em-row"><mat-icon>person</mat-icon>&#64;{{ e.username }}</div>
                }
              </div>

              @if (canManage) {
                <div class="emp-actions">
                  <a [routerLink]="[e.id, 'edit']" class="act-btn" title="Edit" aria-label="Edit">
                    <mat-icon>edit</mat-icon>
                  </a>
                  <button class="act-btn" [class.act-danger]="e.status === 'ACTIVE'"
                    (click)="toggleStatus(e)" [title]="e.status === 'ACTIVE' ? 'Deactivate' : 'Activate'" [attr.aria-label]="e.status === 'ACTIVE' ? 'Deactivate' : 'Activate'">
                    <mat-icon>{{ e.status === 'ACTIVE' ? 'person_off' : 'person' }}</mat-icon>
                  </button>
                </div>
              }
            </div>
          }
        </div>

        @if (totalPages > 1) {
          <div class="pagination">
            <button class="pg-btn" (click)="onPage(page-1)" [disabled]="page===0" aria-label="Previous">
              <mat-icon>chevron_left</mat-icon>
            </button>
            @for (p of pageRange; track p) {
              <button class="pg-btn" [class.active]="p===page" (click)="onPage(p)">{{ p+1 }}</button>
            }
            <button class="pg-btn" (click)="onPage(page+1)" [disabled]="page===totalPages-1" aria-label="Next">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .emp-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--card-radius); padding: var(--card-pad);
      display: flex; flex-direction: column; gap: var(--sp-2);
      transition: all var(--t-base);
      &:hover { box-shadow: var(--shadow-lg); transform: translateY(-3px); border-color: var(--c-border-2); }
    }
    .emp-top  { display: flex; align-items: center; gap: 12px; }
    .emp-info { flex: 1; min-width: 0; }
    .emp-name { font-size: 15px; font-weight: 700; color: var(--c-text); }
    .emp-code { font-size: 11px; color: var(--c-text-3); font-weight: 500; margin-top: 2px; }
    .emp-role { display: flex; }
    .role-chip {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 4px 10px; border-radius: var(--r-full);
      font-size: 11.5px; font-weight: 700; color: white;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .emp-meta { display: flex; flex-direction: column; gap: 5px; }
    .em-row { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--c-text-2); mat-icon { font-size: 14px; width: 14px; height: 14px; color: var(--c-text-3); flex-shrink: 0; } }
    .emp-actions { display: flex; gap: 8px; margin-top: auto; padding-top: var(--sp-1); border-top: 1px solid var(--c-border); }
    .act-btn {
      flex: 1; height: 34px; border-radius: var(--r-md);
      background: var(--c-surface-2); border: 1px solid var(--c-border);
      display: flex; align-items: center; justify-content: center;
      text-decoration: none; color: var(--c-text-2); cursor: pointer;
      transition: all var(--t-fast);
      mat-icon { font-size: 16px; }
      &:hover { background: var(--brand-alpha); color: var(--brand-text); border-color: rgba(99,102,241,0.3); }
      &.act-danger:hover { background: rgba(239,68,68,0.1); color: var(--danger-text); border-color: rgba(239,68,68,0.3); }
    }
  `]
})
export class EmployeesListComponent implements OnInit {
  employees: Employee[] = [];
  totalElements = 0; totalPages = 1; page = 0;
  loading = true;
  activeStatus: EmployeeStatus | '' = '';
  searchCtrl = new FormControl('');

  statusFilters = [
    { value: '' as const,         label: 'All' },
    { value: 'ACTIVE' as const,   label: 'Active' },
    { value: 'INACTIVE' as const, label: 'Inactive' }
  ];

  get canManage(): boolean {
    return this.auth.isSystemAdmin() || this.auth.isStudioAdmin() || this.auth.isManager();
  }

  constructor(
    private api: ApiService,
    public auth: AuthService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.load();
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page = 0; this.load(); });
  }

  load() {
    this.loading = true;
    this.api.getEmployees({
      page: this.page, size: 15,
      search: this.searchCtrl.value || undefined,
      status: this.activeStatus || undefined
    }).subscribe(r => {
      this.employees = r.content;
      this.totalElements = r.totalElements;
      this.totalPages = r.totalPages;
      this.loading = false;
    });
  }

  setStatus(s: EmployeeStatus | '') { this.activeStatus = s; this.page = 0; this.load(); }
  onPage(p: number) { this.page = p; this.load(); }
  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }

  toggleStatus(e: Employee) {
    const next: EmployeeStatus = e.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const verb = next === 'ACTIVE' ? 'activate' : 'deactivate';
    if (!confirm(`${verb.charAt(0).toUpperCase() + verb.slice(1)} ${e.name}?`)) return;
    this.api.updateEmployee(e.id, { status: next }).subscribe(() => {
      this.toastr.success(`Employee ${verb}d`);
      this.load();
    });
  }

  roleGrad(role: EmployeeRole): string {
    const m: Record<EmployeeRole, string> = {
      MANAGER:       'linear-gradient(135deg,#6366f1,#8b5cf6)',
      PHOTOGRAPHER:  'linear-gradient(135deg,#f43f5e,#ec4899)',
      VIDEOGRAPHER:  'linear-gradient(135deg,#06b6d4,#3b82f6)',
      EDITOR:        'linear-gradient(135deg,#8b5cf6,#a855f7)',
      ALBUM_DESIGNER:'linear-gradient(135deg,#f59e0b,#f97316)',
      ACCOUNTANT:    'linear-gradient(135deg,#10b981,#059669)',
      FREELANCER:    'linear-gradient(135deg,#64748b,#94a3b8)'
    };
    return m[role] ?? 'linear-gradient(135deg,#6366f1,#8b5cf6)';
  }

  roleIcon(role: EmployeeRole): string {
    const m: Record<EmployeeRole, string> = {
      MANAGER: 'manage_accounts', PHOTOGRAPHER: 'camera_alt',
      VIDEOGRAPHER: 'videocam', EDITOR: 'auto_fix_high',
      ALBUM_DESIGNER: 'photo_album', ACCOUNTANT: 'calculate',
      FREELANCER: 'badge'
    };
    return m[role] ?? 'badge';
  }

  formatRole(role: EmployeeRole): string {
    return role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  }
}
