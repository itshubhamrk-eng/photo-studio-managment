import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { Client } from '../../../shared/models/order.models';

@Component({
  selector: 'app-clients-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, FormsModule, MatIconModule],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Clients</h1>
          <p class="page-subtitle">{{ totalElements }} registered clients</p>
        </div>
        <button class="btn-primary" (click)="openNew()">
          <mat-icon>person_add</mat-icon> Add Client
        </button>
      </div>

      <!-- Search -->
      <div class="toolbar animate-fade-up">
        <div class="search-wrap">
          <mat-icon class="search-ic">search</mat-icon>
          <input class="search-input" [formControl]="searchCtrl" placeholder="Search by name, mobile, city…">
        </div>
        @if (searchCtrl.value) {
          <button class="btn-ghost btn-sm" (click)="searchCtrl.setValue('')">
            <mat-icon>close</mat-icon> Clear
          </button>
        }
      </div>

      <!-- Table card -->
      <div class="table-card animate-fade-up">

        <!-- Loading skeleton -->
        @if (loading) {
          <table class="data-table">
            <thead>
              <tr>
                <th>Client</th><th>Mobile</th><th>Email</th><th>City</th><th>Orders</th><th></th>
              </tr>
            </thead>
            <tbody>
              @for (s of skeletons; track s) {
                <tr>
                  <td><div class="row-skeleton" style="width:160px"></div></td>
                  <td><div class="row-skeleton" style="width:110px"></div></td>
                  <td><div class="row-skeleton" style="width:150px"></div></td>
                  <td><div class="row-skeleton" style="width:80px"></div></td>
                  <td><div class="row-skeleton" style="width:50px"></div></td>
                  <td><div class="row-skeleton" style="width:60px"></div></td>
                </tr>
              }
            </tbody>
          </table>
        }

        <!-- Empty state -->
        @else if (clients.length === 0) {
          <div class="empty-state">
            <div class="empty-icon"><mat-icon>people_outline</mat-icon></div>
            <h3>No clients found</h3>
            <p>{{ searchCtrl.value ? 'Try a different search term.' : 'Add your first client to start managing bookings.' }}</p>
            @if (!searchCtrl.value) {
              <button class="btn-primary" style="margin-top:12px" (click)="openNew()">
                <mat-icon>person_add</mat-icon> Add Client
              </button>
            }
          </div>
        }

        <!-- Data table -->
        @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>City</th>
                <th>Orders</th>
                <th style="text-align:right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of clients; track c.id) {
                <tr class="data-row">
                  <td>
                    <div class="client-cell">
                      <div class="cl-avatar" [style.background]="avatarGrad(c.name)">
                        {{ c.name.charAt(0).toUpperCase() }}
                      </div>
                      <a [routerLink]="[c.id]" class="cl-name">{{ c.name }}</a>
                    </div>
                  </td>
                  <td class="td-mono">{{ c.mobile }}</td>
                  <td class="td-muted">{{ c.email || '—' }}</td>
                  <td class="td-muted">{{ c.city || '—' }}</td>
                  <td>
                    <span class="badge badge-blue">{{ c.totalOrders || 0 }}</span>
                  </td>
                  <td>
                    <div class="row-actions">
                      <a [routerLink]="[c.id]" class="icon-action" title="View">
                        <mat-icon>open_in_new</mat-icon>
                      </a>
                      <a [routerLink]="[c.id, 'edit']" class="icon-action" title="Edit">
                        <mat-icon>edit</mat-icon>
                      </a>
                      <button class="icon-action danger" (click)="delete(c)" title="Delete">
                        <mat-icon>delete_outline</mat-icon>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Pagination -->
          @if (totalPages > 1) {
            <div class="table-footer">
              <span class="pg-info">
                Showing {{ page * pageSize + 1 }}–{{ min((page + 1) * pageSize, totalElements) }} of {{ totalElements }}
              </span>
              <div class="pagination">
                <button class="pg-btn" (click)="onPage(page - 1)" [disabled]="page === 0">
                  <mat-icon>chevron_left</mat-icon>
                </button>
                @for (p of pageRange; track p) {
                  <button class="pg-btn" [class.active]="p === page" (click)="onPage(p)">{{ p + 1 }}</button>
                }
                <button class="pg-btn" (click)="onPage(page + 1)" [disabled]="page === totalPages - 1">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </div>
            </div>
          }
        }
      </div>

    </div>

    <!-- New Client Modal -->
    @if (showNewForm) {
      <div class="modal-overlay" (click)="showNewForm=false">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add New Client</h3>
            <button class="icon-action" (click)="showNewForm=false"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>Full Name *</label>
                <input class="form-control" [(ngModel)]="newClient.name" placeholder="Client full name">
              </div>
              <div class="form-group">
                <label>Mobile *</label>
                <input class="form-control" [(ngModel)]="newClient.mobile" type="tel" placeholder="10-digit mobile">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Email</label>
                <input class="form-control" [(ngModel)]="newClient.email" type="email" placeholder="Email address">
              </div>
              <div class="form-group">
                <label>City</label>
                <input class="form-control" [(ngModel)]="newClient.city" placeholder="City">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>State</label>
                <input class="form-control" [(ngModel)]="newClient.state" placeholder="State">
              </div>
              <div class="form-group">
                <label>Pincode</label>
                <input class="form-control" [(ngModel)]="newClient.pincode" placeholder="Pincode">
              </div>
            </div>
            <div class="form-group">
              <label>Address</label>
              <textarea class="form-control" rows="2" [(ngModel)]="newClient.address" placeholder="Street address"></textarea>
            </div>
            <div class="form-group">
              <label>Notes</label>
              <textarea class="form-control" rows="3" [(ngModel)]="newClient.notes" placeholder="Notes about this client..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="showNewForm=false">Cancel</button>
            <button class="btn-primary" (click)="createClient()" [disabled]="saving || !newClient.name || !newClient.mobile">
              {{ saving ? 'Saving…' : 'Create Client' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    /* Toolbar */
    .toolbar { display: flex; align-items: center; gap: 10px; margin-bottom: var(--sp-3); }
    .search-wrap { position: relative; flex: 1; max-width: 400px; }
    .search-ic { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); font-size: 18px; color: var(--c-text-3); pointer-events: none; }
    .search-input { width: 100%; padding: 8px 12px 8px 38px; background: var(--c-surface); border: 1.5px solid var(--c-border); border-radius: var(--r-lg); font-size: 13px; color: var(--c-text); outline: none; font-family: 'Plus Jakarta Sans', sans-serif; box-sizing: border-box; transition: border-color var(--t-fast); &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-alpha); } }

    /* Table card */
    .table-card { background: var(--c-surface); border: 1px solid var(--c-border); border-radius: var(--card-radius); overflow: hidden; }

    /* Table */
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead tr { border-bottom: 1px solid var(--c-border); }
    .data-table th { padding: 11px 16px; font-size: 11.5px; font-weight: 700; color: var(--c-text-3); text-transform: uppercase; letter-spacing: 0.5px; text-align: left; background: var(--c-surface-2); white-space: nowrap; }
    .data-table td { padding: 13px 16px; font-size: 13.5px; color: var(--c-text); vertical-align: middle; border-bottom: 1px solid var(--c-border); }
    .data-row:last-child td { border-bottom: none; }
    .data-row { transition: background var(--t-fast); &:hover { background: var(--c-surface-2); } }

    /* Client cell */
    .client-cell { display: flex; align-items: center; gap: 10px; }
    .cl-avatar { width: 34px; height: 34px; border-radius: var(--r-md); display: flex; align-items: center; justify-content: center; color: white; font-size: 13px; font-weight: 800; flex-shrink: 0; }
    .cl-name { font-weight: 600; color: var(--c-text); text-decoration: none; &:hover { color: var(--brand); text-decoration: underline; } }

    /* Cell variants */
    .td-mono  { font-family: monospace; font-size: 13px; color: var(--c-text); }
    .td-muted { color: var(--c-text-2); }

    /* Row actions */
    .row-actions { display: flex; gap: 4px; justify-content: flex-end; }
    .icon-action { width: 30px; height: 30px; border-radius: var(--r-md); background: transparent; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--c-text-3); text-decoration: none; transition: all var(--t-fast); mat-icon { font-size: 16px; width: 16px; height: 16px; } &:hover { background: var(--c-surface-2); color: var(--brand); } &.danger:hover { background: rgba(239,68,68,0.08); color: var(--danger); } }

    /* Skeleton rows */
    .row-skeleton { height: 14px; border-radius: 4px; background: var(--c-border); animation: shimmer 1.5s infinite; }
    @keyframes shimmer { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }

    /* Table footer */
    .table-footer { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-top: 1px solid var(--c-border); background: var(--c-surface-2); }
    .pg-info { font-size: 12.5px; color: var(--c-text-2); }
    .pagination { display: flex; gap: 4px; }
    .pg-btn { min-width: 32px; height: 32px; border-radius: var(--r-md); border: 1px solid var(--c-border); background: var(--c-surface); cursor: pointer; font-size: 13px; font-weight: 600; color: var(--c-text-2); display: flex; align-items: center; justify-content: center; padding: 0 6px; transition: all var(--t-fast); mat-icon { font-size: 18px; } &:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); background: var(--brand-alpha); } &.active { background: var(--brand); color: white; border-color: var(--brand); } &:disabled { opacity: 0.3; cursor: not-allowed; } }

    /* New Client Modal */
    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:620px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }
    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }
    textarea.form-control { resize:vertical; }
    @media (max-width: 600px) {
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class ClientsListComponent implements OnInit {
  clients: Client[] = [];
  totalElements = 0;
  totalPages = 1;
  page = 0;
  pageSize = 20;
  loading = true;
  skeletons = Array(8).fill(0);
  searchCtrl = new FormControl('');

  showNewForm = false;
  saving = false;
  newClient: any = {};

  private gradients = [
    'linear-gradient(135deg,#6366f1,#8b5cf6)',
    'linear-gradient(135deg,#10b981,#059669)',
    'linear-gradient(135deg,#f59e0b,#f97316)',
    'linear-gradient(135deg,#f43f5e,#ec4899)',
    'linear-gradient(135deg,#06b6d4,#3b82f6)',
    'linear-gradient(135deg,#8b5cf6,#a855f7)'
  ];

  constructor(private api: ApiService, private toastr: ToastrService) {}

  ngOnInit() {
    this.load();
    this.searchCtrl.valueChanges.pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(() => { this.page = 0; this.load(); });
  }

  load() {
    this.loading = true;
    this.api.getClients({ page: this.page, size: this.pageSize, search: this.searchCtrl.value || '' })
      .subscribe(r => {
        this.clients = r.content;
        this.totalElements = r.totalElements;
        this.totalPages = r.totalPages;
        this.loading = false;
      });
  }

  onPage(p: number) { this.page = p; this.load(); }
  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }
  avatarGrad(name: string) { return this.gradients[name.charCodeAt(0) % this.gradients.length]; }
  min(a: number, b: number) { return Math.min(a, b); }

  delete(c: Client) {
    if (!confirm(`Delete "${c.name}"? This cannot be undone.`)) return;
    this.api.deleteClient(c.id).subscribe(() => {
      this.toastr.success('Client deleted');
      this.load();
    });
  }

  openNew() {
    this.newClient = {};
    this.showNewForm = true;
  }

  createClient() {
    if (!this.newClient.name || !this.newClient.mobile) return;
    this.saving = true;
    this.api.createClient(this.newClient).subscribe({
      next: () => {
        this.toastr.success('Client created successfully');
        this.showNewForm = false;
        this.saving = false;
        this.page = 0;
        this.load();
      },
      error: () => { this.saving = false; }
    });
  }
}
