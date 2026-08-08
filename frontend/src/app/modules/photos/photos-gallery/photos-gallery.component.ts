import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { Photo, PhotoType, OrderSummary } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-photos-gallery',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatProgressBarModule, MatTooltipModule, HumanizePipe],
  template: `
    <div class="page-wrapper">

      <!-- Order picker mode -->
      @if (!orderId) {
        <div class="page-header">
          <div>
            <h1 class="page-title">Photo Gallery</h1>
            <p class="page-subtitle">Select an order to manage photos</p>
          </div>
        </div>

        <div class="order-picker-grid animate-fade-up stagger-children">
          @if (orders.length === 0) {
            <div class="empty-state">
              <div class="empty-icon"><mat-icon>photo_library</mat-icon></div>
              <h3>No orders yet</h3>
              <p>Create a booking first to start uploading photos.</p>
              <a routerLink="/orders/new" class="btn-primary" style="margin-top:12px">
                <mat-icon>add</mat-icon> Create Booking
              </a>
            </div>
          } @else {
            @for (o of orders; track o.id) {
              <div class="order-pick-card animate-fade-up" (click)="selectOrder(o.id)">
                <div class="opc-icon" [class]="'et-' + o.eventType.toLowerCase()">
                  <mat-icon>{{ eventIcon(o.eventType) }}</mat-icon>
                </div>
                <div class="opc-info">
                  <div class="opc-num">{{ o.orderNumber }}</div>
                  <div class="opc-client">{{ o.clientName }}</div>
                  <div class="opc-meta">{{ o.eventType | humanize }} · {{ o.eventDate }}</div>
                </div>
                <mat-icon class="opc-arrow">chevron_right</mat-icon>
              </div>
            }
          }
        </div>
      }

      <!-- Gallery mode -->
      @if (orderId) {
        <div class="page-header">
          <div>
            <h1 class="page-title">Photo Gallery</h1>
            <p class="page-subtitle">{{ orderLabel }}</p>
          </div>
          <div class="gallery-actions">
            <mat-form-field appearance="outline" style="width:130px">
              <mat-label>Filter</mat-label>
              <mat-select [formControl]="filterTypeCtrl">
                <mat-option value="">All types</mat-option>
                @for (t of photoTypes; track t) {
                  <mat-option [value]="t">{{ t | titlecase }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" style="width:130px">
              <mat-label>Upload as</mat-label>
              <mat-select [formControl]="uploadTypeCtrl">
                <mat-option value="RAW">RAW</mat-option>
                <mat-option value="PREVIEW">Preview</mat-option>
                <mat-option value="EDITED">Edited</mat-option>
                <mat-option value="ALBUM">Album</mat-option>
              </mat-select>
            </mat-form-field>

            <button class="btn-primary" (click)="fileInput.click()" [disabled]="uploading">
              <mat-icon>{{ uploading ? 'hourglass_empty' : 'cloud_upload' }}</mat-icon>
              {{ uploading ? 'Uploading…' : 'Upload' }}
            </button>

            <input #fileInput type="file" multiple accept="image/*,.cr2,.nef,.arw,.dng"
              style="display:none" (change)="onFilesSelected($event)">
          </div>
        </div>

        <!-- Upload progress -->
        @if (uploading) {
          <div class="upload-progress-bar animate-fade-down">
            <div class="upb-label">
              <mat-icon>cloud_upload</mat-icon>
              Uploading {{ pendingCount }} file(s) as {{ uploadTypeCtrl.value }}…
            </div>
            <mat-progress-bar mode="indeterminate" color="accent" />
          </div>
        }

        <!-- Stats row -->
        <div class="grid-4 animate-fade-up" style="margin-bottom:var(--sp-3)">
          <div class="stat-card-premium">
            <div class="stat-icon-wrap bg-amber">
              <mat-icon style="color:white;font-size:22px;width:22px;height:22px">camera_alt</mat-icon>
            </div>
            <div class="stat-num">{{ stats.rawCount }}</div>
            <div class="stat-lbl">RAW Files</div>
          </div>
          <div class="stat-card-premium">
            <div class="stat-icon-wrap bg-blue">
              <mat-icon style="color:white;font-size:22px;width:22px;height:22px">photo</mat-icon>
            </div>
            <div class="stat-num">{{ stats.previewCount }}</div>
            <div class="stat-lbl">Previews</div>
          </div>
          <div class="stat-card-premium">
            <div class="stat-icon-wrap bg-rose">
              <mat-icon style="color:white;font-size:22px;width:22px;height:22px">favorite</mat-icon>
            </div>
            <div class="stat-num">{{ stats.selectedCount }}</div>
            <div class="stat-lbl">Selected</div>
          </div>
          <div class="stat-card-premium">
            <div class="stat-icon-wrap bg-brand">
              <mat-icon style="color:white;font-size:22px;width:22px;height:22px">auto_fix_high</mat-icon>
            </div>
            <div class="stat-num">{{ stats.editedCount }}</div>
            <div class="stat-lbl">Edited</div>
          </div>
        </div>

        <!-- Drop zone (when no photos) -->
        @if (photos.length === 0 && !uploading) {
          <div class="upload-zone animate-scale-in"
            [class.drag-over]="isDragging"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave()"
            (drop)="onDrop($event)"
            (click)="fileInput.click()">
            <mat-icon class="upload-icon">cloud_upload</mat-icon>
            <div class="heading-sm">Drop photos here or click to upload</div>
            <p class="muted text-sm">Supports JPG, PNG, RAW, CR2, NEF, ARW, DNG</p>
          </div>
        }

        <!-- Masonry gallery -->
        @if (photos.length > 0) {
          <div class="masonry-grid animate-fade-up"
            [class.drag-active]="isDragging"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave()"
            (drop)="onDrop($event)">

            @for (photo of photos; track photo.id) {
              <div class="masonry-item"
                [class.selected]="photo.selectedByClient"
                [class.fav]="photo.markedForAlbum"
                (click)="toggleSelect(photo)">

                <img [src]="photo.previewUrl" [alt]="photo.fileName"
                  loading="lazy" (error)="onImgError($event)">

                <!-- Select circle -->
                <div class="masonry-select">
                  @if (photo.selectedByClient) {
                    <mat-icon style="font-size:14px;width:14px;height:14px;color:white">check</mat-icon>
                  }
                </div>

                <!-- Overlay -->
                <div class="masonry-overlay">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="badge badge-gray" style="font-size:9px;backdrop-filter:blur(8px)">
                      {{ photo.photoType | titlecase }}
                    </span>
                    @if (photo.markedForAlbum) {
                      <mat-icon style="font-size:16px;width:16px;height:16px;color:#f59e0b">bookmark</mat-icon>
                    }
                  </div>
                </div>

                <!-- Actions on hover -->
                <div class="photo-actions" (click)="$event.stopPropagation()">
                  <button class="ph-action-btn" (click)="deletePhoto(photo)" matTooltip="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>

              </div>
            }
          </div>

          <!-- Selection bar -->
          @if (selectedCount > 0) {
            <div class="selection-bar animate-fade-up">
              <div class="sel-info">
                <div class="sel-count">{{ selectedCount }}</div>
                <div class="sel-label">selected</div>
              </div>
              <div class="sel-divider"></div>
              <button class="sel-btn" (click)="clearSelection()">
                <mat-icon>close</mat-icon> Clear
              </button>
              <button class="sel-btn sel-btn-primary" (click)="saveSelection()">
                <mat-icon>save</mat-icon> Save Selection
              </button>
            </div>
          }
        }

      }
    </div>
  `,
  styles: [`
    /* Order picker grid */
    .order-picker-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }

    .order-pick-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-xl); padding: 16px 18px;
      display: flex; align-items: center; gap: 14px;
      cursor: pointer; transition: all var(--t-base);
      &:hover {
        box-shadow: var(--shadow-md); transform: translateY(-2px);
        border-color: var(--brand); background: var(--brand-alpha);
      }
    }
    .opc-icon {
      width: 48px; height: 48px; border-radius: var(--r-lg);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      mat-icon { font-size: 24px; width: 24px; height: 24px; color: white; }
    }
    .et-wedding    { background: var(--grad-rose); }
    .et-engagement { background: var(--grad-brand); }
    .et-pre_wedding{ background: var(--grad-cool); }
    .et-birthday   { background: var(--grad-amber); }
    .et-maternity  { background: var(--grad-green); }
    .et-corporate  { background: var(--grad-blue); }
    .et-other      { background: linear-gradient(135deg,#64748b,#94a3b8); }

    .opc-info { flex: 1; min-width: 0; }
    .opc-num    { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .opc-client { font-size: 13px; color: var(--c-text-2); margin-top: 1px; }
    .opc-meta   { font-size: 11px; color: var(--c-text-3); margin-top: 2px; }
    .opc-arrow  { color: var(--c-text-3); font-size: 20px; flex-shrink: 0; }

    /* Gallery header */
    .gallery-actions { display: flex; gap: 10px; align-items: flex-start; flex-wrap: wrap; }

    /* Upload progress */
    .upload-progress-bar {
      background: var(--brand-alpha); border: 1px solid rgba(99,102,241,0.2);
      border-radius: var(--r-lg); padding: 12px 16px; margin-bottom: 20px;
      .upb-label {
        display: flex; align-items: center; gap: 8px;
        font-size: 13px; font-weight: 600; color: var(--brand); margin-bottom: 8px;
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
      }
    }

    /* Photo hover actions */
    .photo-actions {
      position: absolute; top: 6px; left: 6px;
      opacity: 0; transition: opacity var(--t-base);
    }
    .masonry-item:hover .photo-actions { opacity: 1; }

    .ph-action-btn {
      width: 30px; height: 30px; border-radius: var(--r-md);
      background: rgba(239,68,68,0.85); backdrop-filter: blur(8px);
      border: none; cursor: pointer; color: white;
      display: flex; align-items: center; justify-content: center;
      transition: background var(--t-fast);
      mat-icon { font-size: 15px; width: 15px; height: 15px; }
      &:hover { background: rgba(239,68,68,1); }
    }

    /* Drag active state on grid */
    .masonry-grid.drag-active {
      outline: 3px dashed var(--brand); outline-offset: 8px;
      border-radius: var(--r-xl);
    }

    /* Selection bar */
    .selection-bar {
      position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
      background: var(--c-text); color: var(--c-bg);
      padding: 10px 20px; border-radius: var(--r-full);
      display: flex; align-items: center; gap: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.35);
      z-index: 300; min-width: 280px;
    }
    .sel-info { display: flex; align-items: baseline; gap: 4px; }
    .sel-count { font-size: 18px; font-weight: 800; }
    .sel-label { font-size: 12px; opacity: 0.7; }
    .sel-divider { width: 1px; height: 20px; background: rgba(255,255,255,0.2); }
    .sel-btn {
      display: flex; align-items: center; gap: 5px;
      background: rgba(255,255,255,0.1); border: none; cursor: pointer;
      color: inherit; border-radius: var(--r-full); padding: 6px 14px;
      font-size: 12px; font-weight: 600; font-family: 'Plus Jakarta Sans', sans-serif;
      transition: background var(--t-fast);
      mat-icon { font-size: 15px; width: 15px; height: 15px; }
      &:hover { background: rgba(255,255,255,0.2); }
    }
    .sel-btn-primary {
      background: var(--brand); color: white;
      &:hover { background: var(--brand-dark); }
    }
  `]
})
export class PhotosGalleryComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  orderId?: number;
  orderLabel = '';
  photos: Photo[] = [];
  orders: OrderSummary[] = [];
  isDragging = false;

  photoTypes: PhotoType[] = ['RAW', 'PREVIEW', 'SELECTED', 'EDITED', 'ALBUM'];
  uploadTypeCtrl  = new FormControl<PhotoType>('PREVIEW');
  filterTypeCtrl  = new FormControl<string>('');

  uploading = false;
  pendingCount = 0;

  stats = { rawCount: 0, previewCount: 0, editedCount: 0, selectedCount: 0, albumCount: 0 };

  get selectedCount(): number { return this.photos.filter(p => p.selectedByClient).length; }

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    if (qp['orderId']) {
      this.orderId = +qp['orderId'];
      this.orderLabel = qp['orderLabel'] || `Order #${this.orderId}`;
      this.loadPhotos(); this.loadStats();
    } else {
      this.api.getOrders({ page: 0, size: 50 }).subscribe(r => this.orders = r.content);
    }
    this.filterTypeCtrl.valueChanges.subscribe(() => this.loadPhotos());
  }

  selectOrder(id: number): void {
    const order = this.orders.find(o => o.id === id);
    const label = order ? `${order.orderNumber} — ${order.clientName}` : `Order #${id}`;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { orderId: id, orderLabel: label }
    });
    this.orderId = id; this.orderLabel = label;
    this.loadPhotos(); this.loadStats();
  }

  loadPhotos(): void {
    if (!this.orderId) return;
    this.api.getPhotos(this.orderId, this.filterTypeCtrl.value || undefined)
      .subscribe(p => this.photos = p);
  }

  loadStats(): void {
    if (!this.orderId) return;
    this.api.getPhotoStats(this.orderId).subscribe(s => this.stats = s);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || !this.orderId) return;
    this.uploadFiles(Array.from(input.files));
    input.value = '';
  }

  uploadFiles(files: File[]): void {
    if (!this.orderId) return;
    this.pendingCount = files.length;
    this.uploading = true;
    const type = this.uploadTypeCtrl.value ?? 'PREVIEW';
    this.api.uploadPhotos(this.orderId, type, files).subscribe({
      next: res => {
        this.toastr.success(`${res.uploaded} photo(s) uploaded successfully`);
        if (res.failed > 0) this.toastr.warning(`${res.failed} file(s) failed to upload`);
        this.loadPhotos(); this.loadStats();
      },
      error: () => { this.toastr.error('Upload failed. Please try again.'); this.uploading = false; },
      complete: () => { this.uploading = false; }
    });
  }

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragging = true; }
  onDragLeave(): void { this.isDragging = false; }
  onDrop(e: DragEvent): void {
    e.preventDefault(); this.isDragging = false;
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length && this.orderId) this.uploadFiles(files);
  }

  toggleSelect(photo: Photo): void { photo.selectedByClient = !photo.selectedByClient; }

  clearSelection(): void { this.photos.forEach(p => { p.selectedByClient = false; p.markedForAlbum = false; }); }

  saveSelection(): void {
    if (!this.orderId) return;
    const selected = this.photos.filter(p => p.selectedByClient).map(p => p.id);
    const album    = this.photos.filter(p => p.markedForAlbum).map(p => p.id);
    this.api.selectPhotos(this.orderId, selected, album).subscribe(() => {
      this.toastr.success('Selection saved successfully');
    });
  }

  deletePhoto(photo: Photo): void {
    if (!confirm(`Delete "${photo.fileName}"?`)) return;
    this.api.deletePhoto(photo.id).subscribe(() => {
      this.photos = this.photos.filter(p => p.id !== photo.id);
      this.loadStats();
      this.toastr.success('Photo deleted');
    });
  }

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = '/assets/images/photo-placeholder.svg';
  }

  eventIcon(type: string): string {
    const m: Record<string, string> = {
      WEDDING: 'favorite', ENGAGEMENT: 'diamond', PRE_WEDDING: 'photo_camera',
      BIRTHDAY: 'cake', MATERNITY: 'pregnant_woman', CORPORATE: 'business', OTHER: 'event'
    };
    return m[type] || 'photo_camera';
  }
}
