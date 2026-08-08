import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { Album, AlbumStats } from '../../shared/models/order.models';
import { ToastrService } from 'ngx-toastr';

type AlbumStatus = 'PENDING' | 'DESIGNING' | 'SENT_FOR_PRINTING' | 'PRINTING' | 'READY' | 'DELIVERED';

const STATUS_LABELS: Record<AlbumStatus, string> = {
  PENDING: 'Pending', DESIGNING: 'Designing', SENT_FOR_PRINTING: 'Sent for Printing',
  PRINTING: 'Printing', READY: 'Ready', DELIVERED: 'Delivered'
};

const STATUS_COLORS: Record<AlbumStatus, string> = {
  PENDING: '#64748b', DESIGNING: '#db2777', SENT_FOR_PRINTING: '#d97706',
  PRINTING: '#0f766e', READY: '#2563eb', DELIVERED: '#059669'
};

@Component({
  selector: 'app-albums',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule],
  template: `
    <div class="albums-wrap">

      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#db2777,#8b5cf6)">
            <mat-icon>photo_album</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Albums</h1>
            <p class="page-sub">Track album design, printing and delivery</p>
          </div>
        </div>
      </div>

      @if (stats) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#db2777,#a855f7)"><mat-icon>design_services</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.designing }}</div>
              <div class="stat-label">Designing</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)"><mat-icon>print</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.sentForPrinting }}</div>
              <div class="stat-label">Sent for Printing</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#3b82f6,#06b6d4)"><mat-icon>inventory_2</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.readyToDeliver }}</div>
              <div class="stat-label">Ready to Deliver</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)"><mat-icon>local_shipping</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.delivered }}</div>
              <div class="stat-label">Delivered</div>
            </div>
          </div>
        </div>
      }

      <div class="filter-bar card">
        <select class="filter-select" [(ngModel)]="filterStatus" (change)="load()">
          <option value="">All Statuses</option>
          @for (s of statusOptions; track s.value) {
            <option [value]="s.value">{{ s.label }}</option>
          }
        </select>
      </div>

      <div class="albums-list card">
        @if (loading) {
          <div class="empty-state"><div class="skeleton" style="height:300px"></div></div>
        } @else if (albums.length === 0) {
          <div class="empty-state">
            <mat-icon>photo_album</mat-icon>
            <p>Albums are created automatically when an order moves to the Album Designing stage.</p>
            <button class="btn-primary" routerLink="/orders">View Orders</button>
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Client</th>
                <th>Event</th>
                <th>Album</th>
                <th>Vendor</th>
                <th>Status</th>
                <th>Expected Delivery</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (album of albums; track album.id) {
                <tr class="album-row" (click)="openEdit(album)">
                  <td>
                    <div class="album-name">{{ album.orderNumber }}</div>
                  </td>
                  <td>{{ album.clientName }}</td>
                  <td>
                    @if (album.eventType) { <span class="badge">{{ album.eventType }}</span> }
                    @if (album.eventDate) { <div class="album-sub">{{ album.eventDate | date:'dd MMM yyyy' }}</div> }
                  </td>
                  <td>
                    <div>{{ album.albumSize || '—' }}</div>
                    @if (album.totalSheets) { <div class="album-sub">{{ album.totalSheets }} sheets</div> }
                  </td>
                  <td>{{ album.vendorName || '—' }}</td>
                  <td>
                    <span class="status-pill" [style.background]="statusColor(album.status)+'18'"
                      [style.color]="statusColor(album.status)">
                      {{ statusLabel(album.status) }}
                    </span>
                  </td>
                  <td class="album-sub">{{ album.expectedDeliveryDate ? (album.expectedDeliveryDate | date:'dd MMM yyyy') : '—' }}</td>
                  <td>
                    <button class="icon-btn" (click)="openEdit(album); $event.stopPropagation()">
                      <mat-icon>edit</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          @if (totalPages > 1) {
            <div class="pagination">
              <button class="page-btn" [disabled]="currentPage===0" (click)="goPage(currentPage-1)">
                <mat-icon>chevron_left</mat-icon>
              </button>
              <span class="page-info">{{ currentPage+1 }} / {{ totalPages }}</span>
              <button class="page-btn" [disabled]="currentPage>=totalPages-1" (click)="goPage(currentPage+1)">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          }
        }
      </div>
    </div>

    @if (editAlbum) {
      <div class="modal-overlay" (click)="closeEdit()">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editAlbum.orderNumber }} — {{ editAlbum.clientName }}</h3>
            <button class="icon-btn" (click)="closeEdit()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>Status</label>
                <select class="form-control" [(ngModel)]="editForm.status">
                  @for (s of statusOptions; track s.value) {
                    <option [value]="s.value">{{ s.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Album Type</label>
                <input class="form-control" [(ngModel)]="editForm.albumType" placeholder="e.g. Coffee Table Book">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Album Size</label>
                <input class="form-control" [(ngModel)]="editForm.albumSize" placeholder="e.g. 12x36">
              </div>
              <div class="form-group">
                <label>Total Sheets</label>
                <input class="form-control" type="number" [(ngModel)]="editForm.totalSheets">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Vendor Name</label>
                <input class="form-control" [(ngModel)]="editForm.vendorName">
              </div>
              <div class="form-group">
                <label>Vendor Contact</label>
                <input class="form-control" [(ngModel)]="editForm.vendorContact">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Printing Cost (₹)</label>
                <input class="form-control" type="number" [(ngModel)]="editForm.printingCost">
              </div>
              <div class="form-group">
                <label>Tracking Number</label>
                <input class="form-control" [(ngModel)]="editForm.trackingNumber">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Expected Delivery</label>
                <input class="form-control" type="date" [(ngModel)]="editForm.expectedDeliveryDate">
              </div>
              <div class="form-group">
                <label>Actual Delivery</label>
                <input class="form-control" type="date" [(ngModel)]="editForm.actualDeliveryDate">
              </div>
            </div>
            <div class="form-group">
              <label>Notes</label>
              <textarea class="form-control" rows="3" [(ngModel)]="editForm.notes"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="closeEdit()">Cancel</button>
            <button class="btn-primary" (click)="saveEdit()" [disabled]="saving">
              {{ saving ? 'Saving…' : 'Save Changes' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .albums-wrap { padding: var(--sp-4); max-width: 1400px; margin: 0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-4); }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:var(--sp-3); margin-bottom:var(--sp-3); }
    .stat-card { display:flex; align-items:center; gap:12px; padding:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); }
    .stat-icon { width:44px; height:44px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:22px; } }
    .stat-num { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:12px; color:var(--c-text-3); margin-top:3px; }

    .filter-bar { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--sp-3); margin-bottom:var(--sp-3); flex-wrap:wrap; }
    .filter-select { padding:7px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; cursor:pointer; }

    .data-table { width:100%; border-collapse:collapse; }
    .data-table th { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.8px; color:var(--c-text-3); padding:10px 12px; border-bottom:1px solid var(--c-border); text-align:left; }
    .data-table td { padding:12px; border-bottom:1px solid var(--c-border); font-size:13px; color:var(--c-text); }
    .album-row { cursor:pointer; transition:background var(--t-fast); &:hover { background:var(--c-surface-2); } }
    .album-name { font-weight:600; color:var(--c-text); }
    .album-sub { font-size:11px; color:var(--c-text-3); margin-top:2px; }
    .status-pill { font-size:11px; font-weight:700; padding:3px 10px; border-radius:var(--r-full); white-space:nowrap; }
    .badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand); }
    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; padding:4px; border-radius:var(--r-md); &:hover { background:var(--c-surface-2); color:var(--c-text); } }

    .pagination { display:flex; align-items:center; justify-content:center; gap:var(--sp-2); padding:var(--sp-2); }
    .page-btn { background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:var(--r-md); padding:6px; cursor:pointer; color:var(--c-text-2); display:flex; align-items:center; &:disabled { opacity:0.4; cursor:not-allowed; } }
    .page-info { font-size:13px; font-weight:600; color:var(--c-text-2); }

    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:620px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }

    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }

    @media (max-width: 768px) {
      .stats-grid { grid-template-columns: 1fr 1fr; }
      .data-table { display:block; overflow-x:auto; }
    }
  `]
})
export class AlbumsComponent implements OnInit {
  albums: Album[] = [];
  stats: AlbumStats | null = null;
  loading = false;
  saving = false;

  filterStatus = '';
  currentPage = 0;
  totalPages = 0;
  pageSize = 20;

  editAlbum: Album | null = null;
  editForm: Partial<Album> = {};

  statusOptions = (Object.keys(STATUS_LABELS) as AlbumStatus[]).map(value => ({
    value, label: STATUS_LABELS[value]
  }));

  constructor(private api: ApiService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.load();
    this.loadStats();
  }

  load(): void {
    this.loading = true;
    this.api.getAlbums({
      page: this.currentPage,
      size: this.pageSize,
      status: this.filterStatus || undefined
    }).subscribe({
      next: res => {
        this.albums = res.content;
        this.totalPages = res.totalPages;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  loadStats(): void {
    this.api.getAlbumStats().subscribe(s => this.stats = s);
  }

  goPage(page: number): void {
    this.currentPage = page;
    this.load();
  }

  statusLabel(status: string): string {
    return STATUS_LABELS[status as AlbumStatus] || status;
  }

  statusColor(status: string): string {
    return STATUS_COLORS[status as AlbumStatus] || '#64748b';
  }

  openEdit(album: Album): void {
    this.editAlbum = album;
    this.editForm = { ...album };
  }

  closeEdit(): void {
    this.editAlbum = null;
    this.editForm = {};
  }

  saveEdit(): void {
    if (!this.editAlbum) return;
    this.saving = true;
    this.api.updateAlbum(this.editAlbum.id, this.editForm).subscribe({
      next: () => {
        this.saving = false;
        this.toastr.success('Album updated');
        this.closeEdit();
        this.load();
        this.loadStats();
      },
      error: () => { this.saving = false; }
    });
  }
}
