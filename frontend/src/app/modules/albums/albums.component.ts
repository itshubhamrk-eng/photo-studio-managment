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
    <div class="page-wrapper">

      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#db2777,#8b5cf6)">
            <mat-icon>photo_album</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Albums</h1>
            <p class="page-subtitle">Track album design, printing and delivery</p>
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
        <select aria-label="Filter by Statuses" class="filter-select" [(ngModel)]="filterStatus" (change)="load()">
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
          <div class="table-scroll"><table class="data-table">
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
                    @if (album.eventDate) { <div class="album-sub">{{ album.eventDate | date:'d MMM y' }}</div> }
                  </td>
                  <td>
                    <div>{{ album.albumSize || '—' }}</div>
                    @if (album.totalSheets) { <div class="album-sub">{{ album.totalSheets }} sheets</div> }
                  </td>
                  <td>{{ album.vendorName || '—' }}</td>
                  <td>
                    <span class="status-pill tone" [style.--tone]="statusColor(album.status)">
                      {{ statusLabel(album.status) }}
                    </span>
                  </td>
                  <td class="album-sub">{{ album.expectedDeliveryDate ? (album.expectedDeliveryDate | date:'d MMM y') : '—' }}</td>
                  <td>
                    <button class="icon-btn" (click)="openEdit(album); $event.stopPropagation()" aria-label="Edit">
                      <mat-icon>edit</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table></div>

          @if (totalPages > 1) {
            <div class="pagination">
              <button class="pg-btn" [disabled]="currentPage===0" (click)="goPage(currentPage-1)" aria-label="Previous">
                <mat-icon>chevron_left</mat-icon>
              </button>
              <span class="page-info">{{ currentPage+1 }} / {{ totalPages }}</span>
              <button class="pg-btn" [disabled]="currentPage>=totalPages-1" (click)="goPage(currentPage+1)" aria-label="Next">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          }
        }
      </div>
    </div>

    @if (editAlbum) {
      <div class="modal-overlay" (click)="closeEdit()">
        <div class="modal-panel" style="max-width:620px" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ editAlbum.orderNumber }} — {{ editAlbum.clientName }}</h3>
            <button class="icon-btn" (click)="closeEdit()" aria-label="Close"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label for="albums-status">Status</label>
                <select id="albums-status" class="form-control" [(ngModel)]="editForm.status">
                  @for (s of statusOptions; track s.value) {
                    <option [value]="s.value">{{ s.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label for="albums-album-type">Album Type</label>
                <input id="albums-album-type" class="form-control" [(ngModel)]="editForm.albumType" placeholder="e.g. Coffee Table Book">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="albums-album-size">Album Size</label>
                <input id="albums-album-size" class="form-control" [(ngModel)]="editForm.albumSize" placeholder="e.g. 12x36">
              </div>
              <div class="form-group">
                <label for="albums-total-sheets">Total Sheets</label>
                <input id="albums-total-sheets" class="form-control" type="number" [(ngModel)]="editForm.totalSheets">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="albums-vendor-name">Vendor Name</label>
                <input id="albums-vendor-name" class="form-control" [(ngModel)]="editForm.vendorName">
              </div>
              <div class="form-group">
                <label for="albums-vendor-contact">Vendor Contact</label>
                <input id="albums-vendor-contact" class="form-control" [(ngModel)]="editForm.vendorContact">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="albums-printing-cost">Printing Cost (₹)</label>
                <input id="albums-printing-cost" class="form-control" type="number" [(ngModel)]="editForm.printingCost">
              </div>
              <div class="form-group">
                <label for="albums-tracking-number">Tracking Number</label>
                <input id="albums-tracking-number" class="form-control" [(ngModel)]="editForm.trackingNumber">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="albums-expected-delivery">Expected Delivery</label>
                <input id="albums-expected-delivery" class="form-control" type="date" [(ngModel)]="editForm.expectedDeliveryDate">
              </div>
              <div class="form-group">
                <label for="albums-actual-delivery">Actual Delivery</label>
                <input id="albums-actual-delivery" class="form-control" type="date" [(ngModel)]="editForm.actualDeliveryDate">
              </div>
            </div>
            <div class="form-group">
              <label for="albums-notes">Notes</label>
              <textarea id="albums-notes" class="form-control" rows="3" [(ngModel)]="editForm.notes"></textarea>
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



    .filter-bar { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--sp-3); margin-bottom:var(--sp-3); flex-wrap:wrap; }

    .album-row { cursor:pointer; transition:background var(--t-fast); &:hover { background:var(--c-surface-2); } }
    .album-name { white-space:nowrap; font-weight:600; color:var(--c-text); }
    .album-sub { font-size:11px; color:var(--c-text-3); margin-top:2px; }
    .badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand-text); }

    .page-info { font-size:13px; font-weight:600; color:var(--c-text-2); }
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
