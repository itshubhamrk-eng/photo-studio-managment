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
import * as QRCode from 'qrcode';
import { ApiService } from '../../../core/services/api.service';
import { Photo, PhotoType, OrderSummary } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';
import { SelectionPanelComponent } from './selection-panel.component';

const IMPORTABLE_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'heic', 'heif', 'tif', 'tiff', 'webp',
  'cr2', 'cr3', 'nef', 'arw', 'dng', 'raf', 'orf', 'rw2'
]);
const BATCH_SIZE = 15;

@Component({
  selector: 'app-photos-gallery',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatProgressBarModule, MatTooltipModule, HumanizePipe,
    SelectionPanelComponent],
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
            <div class="view-toggle">
              <button class="vt-btn" [class.active]="viewMode==='masonry'" (click)="setViewMode('masonry')" matTooltip="Masonry view">
                <mat-icon>dashboard</mat-icon>
              </button>
              <button class="vt-btn" [class.active]="viewMode==='grid'" (click)="setViewMode('grid')" matTooltip="Grid view">
                <mat-icon>grid_view</mat-icon>
              </button>
              <button class="vt-btn" [class.active]="viewMode==='list'" (click)="setViewMode('list')" matTooltip="List view">
                <mat-icon>view_list</mat-icon>
              </button>
            </div>

            <mat-form-field appearance="outline" style="width:130px">
              <mat-label>Upload as</mat-label>
              <mat-select [formControl]="uploadTypeCtrl">
                <mat-option value="RAW">RAW</mat-option>
                <mat-option value="PREVIEW">Preview</mat-option>
                <mat-option value="EDITED">Edited</mat-option>
                <mat-option value="ALBUM">Album</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="folder-field" matTooltip="Optional. Groups photos into tabs on the client's selection page, e.g. Haldi, Mehendi, Wedding">
              <input id="upload-folder" list="upload-folder-options" [formControl]="uploadFolderCtrl"
                placeholder="Folder (e.g. Haldi)" aria-label="Folder for uploaded photos" maxlength="100">
              <datalist id="upload-folder-options">
                @for (f of folderNames; track f) { <option [value]="f"></option> }
              </datalist>
            </div>

            <button class="btn-primary" (click)="fileInput.click()" [disabled]="uploading">
              <mat-icon>{{ uploading ? 'hourglass_empty' : 'cloud_upload' }}</mat-icon>
              {{ uploading ? 'Uploading…' : 'Upload' }}
            </button>

            <button class="btn-secondary" (click)="folderInput.click()" [disabled]="uploading"
              matTooltip="Import all photos from a camera SD card, pendrive or hard drive folder">
              <mat-icon>drive_folder_upload</mat-icon> Import from Card/Drive
            </button>

            <button class="btn-secondary" (click)="reanalyzePhotos()" [disabled]="reanalyzing || uploading"
              matTooltip="Re-run AI duplicate/blur detection on photos not yet analyzed">
              <mat-icon>{{ reanalyzing ? 'hourglass_empty' : 'auto_awesome' }}</mat-icon>
              {{ reanalyzing ? 'Scanning…' : 'Re-scan' }}
            </button>

            <button class="btn-primary" (click)="selectionPanelOpen = true"
              matTooltip="Send the client a private link + code to pick their favourite photos">
              <mat-icon>favorite</mat-icon> Client Selection
            </button>

            <button class="btn-secondary" (click)="openShareModal()"
              matTooltip="Share gallery link / QR code with client">
              <mat-icon>qr_code_2</mat-icon> Share Gallery
            </button>

            <input #fileInput type="file" multiple accept="image/*,.cr2,.cr3,.nef,.arw,.dng,.raf,.orf,.rw2,.heic,.tif,.tiff"
              style="display:none" (change)="onFilesSelected($event)">
            <input #folderInput type="file" multiple webkitdirectory
              style="display:none" (change)="onFolderSelected($event)">
          </div>
        </div>

        <!-- Filters row -->
        <div class="filter-bar animate-fade-up">
          <div class="search-wrap">
            <mat-icon class="search-ic">search</mat-icon>
            <input class="search-input" [formControl]="searchCtrl" placeholder="Search by file name…">
          </div>

          <div class="filter-chips-row">
            @for (f of typeFilters; track f.value) {
              <button class="filter-chip"
                [class.active]="filterTypeCtrl.value === f.value"
                (click)="setTypeFilter(f.value)">
                {{ f.label }}
                <span class="chip-count">{{ f.count }}</span>
              </button>
            }
            <button class="filter-chip"
              [class.active]="showSelectedOnly"
              (click)="toggleSelectedOnly()">
              <mat-icon style="font-size:14px;width:14px;height:14px">favorite</mat-icon>
              Selected
              <span class="chip-count">{{ stats.selectedCount }}</span>
            </button>
          </div>
        </div>

        <!-- AI review banner -->
        @if (stats.suggestedRemovalCount > 0) {
          <div class="ai-review-banner animate-fade-down">
            <mat-icon>auto_awesome</mat-icon>
            <div class="arb-text">
              <strong>{{ stats.suggestedRemovalCount }}</strong> photo(s) flagged by AI review — blurry shots or lesser duplicates in a burst.
            </div>
            <button class="btn-secondary" (click)="openAiReview()">
              <mat-icon>rate_review</mat-icon> Review Picks
            </button>
          </div>
        }

        <!-- Upload progress -->
        @if (uploading) {
          <div class="upload-progress-bar animate-fade-down">
            <div class="upb-label">
              <mat-icon>cloud_upload</mat-icon>
              Uploading {{ uploadedCount }} / {{ totalCount }} file(s) as {{ uploadTypeCtrl.value }}…
            </div>
            <mat-progress-bar mode="determinate" color="accent" [value]="progressPct" />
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

        <!-- No results for current filter/search -->
        @if (photos.length > 0 && visiblePhotos.length === 0) {
          <div class="empty-state">
            <div class="empty-icon"><mat-icon>search_off</mat-icon></div>
            <h3>No photos match</h3>
            <p>Try a different search term or filter.</p>
          </div>
        }

        <!-- Masonry gallery -->
        @if (visiblePhotos.length > 0 && viewMode === 'masonry') {
          <div class="masonry-grid animate-fade-up"
            [class.drag-active]="isDragging"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave()"
            (drop)="onDrop($event)">

            @for (photo of visiblePhotos; track photo.id) {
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
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span class="badge badge-gray" style="font-size:9px;backdrop-filter:blur(8px)">
                      {{ photo.photoType | titlecase }}
                    </span>
                    @if (photo.blurry) {
                      <span class="badge badge-amber" style="font-size:9px;backdrop-filter:blur(8px)">Blurry</span>
                    }
                    @if (photo.duplicateGroupId) {
                      <span class="badge badge-blue" style="font-size:9px;backdrop-filter:blur(8px)">Duplicate</span>
                    }
                    @if (photo.markedForAlbum) {
                      <mat-icon style="font-size:16px;width:16px;height:16px;color:#f59e0b">bookmark</mat-icon>
                    }
                  </div>
                </div>

                <!-- Actions on hover -->
                <div class="photo-actions" (click)="$event.stopPropagation()">
                  <button class="ph-action-btn ph-view-btn" (click)="openLightbox(photo)" matTooltip="View">
                    <mat-icon>visibility</mat-icon>
                  </button>
                  <button class="ph-action-btn" (click)="deletePhoto(photo)" matTooltip="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>

              </div>
            }
          </div>
        }

        <!-- Grid gallery: uniform square thumbnails -->
        @if (visiblePhotos.length > 0 && viewMode === 'grid') {
          <div class="square-grid animate-fade-up"
            [class.drag-active]="isDragging"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave()"
            (drop)="onDrop($event)">

            @for (photo of visiblePhotos; track photo.id) {
              <div class="square-item"
                [class.selected]="photo.selectedByClient"
                [class.fav]="photo.markedForAlbum"
                (click)="toggleSelect(photo)">

                <img [src]="photo.previewUrl" [alt]="photo.fileName"
                  loading="lazy" (error)="onImgError($event)">

                <div class="masonry-select">
                  @if (photo.selectedByClient) {
                    <mat-icon style="font-size:14px;width:14px;height:14px;color:white">check</mat-icon>
                  }
                </div>

                @if (photo.markedForAlbum) {
                  <mat-icon class="square-fav-icon">bookmark</mat-icon>
                }

                @if (photo.blurry || photo.duplicateGroupId) {
                  <div class="square-ai-tags">
                    @if (photo.blurry) { <span class="badge badge-amber" style="font-size:8px">Blurry</span> }
                    @if (photo.duplicateGroupId) { <span class="badge badge-blue" style="font-size:8px">Dup</span> }
                  </div>
                }

                <div class="photo-actions" (click)="$event.stopPropagation()">
                  <button class="ph-action-btn ph-view-btn" (click)="openLightbox(photo)" matTooltip="View">
                    <mat-icon>visibility</mat-icon>
                  </button>
                  <button class="ph-action-btn" (click)="deletePhoto(photo)" matTooltip="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              </div>
            }
          </div>
        }

        <!-- List gallery: row details -->
        @if (visiblePhotos.length > 0 && viewMode === 'list') {
          <div class="list-view animate-fade-up">
            @for (photo of visiblePhotos; track photo.id) {
              <div class="list-row" [class.selected]="photo.selectedByClient" (click)="toggleSelect(photo)">
                <div class="list-thumb">
                  <img [src]="photo.previewUrl" [alt]="photo.fileName" loading="lazy" (error)="onImgError($event)">
                </div>
                <div class="list-info">
                  <div class="list-name">{{ photo.fileName }}</div>
                  <div class="list-meta">
                    <span class="badge badge-gray">{{ photo.photoType | titlecase }}</span>
                    @if (photo.folder) { <span class="badge badge-purple">{{ photo.folder }}</span> }
                    @if (photo.blurry) { <span class="badge badge-amber">Blurry</span> }
                    @if (photo.duplicateGroupId) { <span class="badge badge-blue">Duplicate</span> }
                    @if (photo.fileSize) { <span>{{ (photo.fileSize / 1024 / 1024) | number:'1.1-1' }} MB</span> }
                    @if (photo.createdAt) { <span>{{ photo.createdAt | date:'medium' }}</span> }
                  </div>
                </div>
                <div class="list-flags">
                  @if (photo.selectedByClient) { <mat-icon style="color:var(--brand)">check_circle</mat-icon> }
                  @if (photo.markedForAlbum) { <mat-icon style="color:#f59e0b">bookmark</mat-icon> }
                </div>
                <div class="list-actions" (click)="$event.stopPropagation()">
                  <button class="ph-action-btn ph-view-btn" (click)="openLightbox(photo)" matTooltip="View">
                    <mat-icon>visibility</mat-icon>
                  </button>
                  <button class="ph-action-btn" (click)="deletePhoto(photo)" matTooltip="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              </div>
            }
          </div>
        }

        <!-- Lightbox viewer -->
        @if (lightboxPhoto) {
          <div class="lightbox-overlay" (click)="closeLightbox()">
            <div class="lightbox-topbar" (click)="$event.stopPropagation()">
              <button class="lb-icon-btn" (click)="closeLightbox()" matTooltip="Close (Esc)">
                <mat-icon>close</mat-icon>
              </button>
              <div class="lb-title">
                <span class="lb-filename">{{ lightboxPhoto.fileName }}</span>
                <span class="lb-counter">{{ lightboxIndex! + 1 }} of {{ visiblePhotos.length }}</span>
              </div>
              <div class="lb-actions">
                <button class="lb-icon-btn" [class.active]="lightboxPhoto.selectedByClient"
                  (click)="toggleSelect(lightboxPhoto)" matTooltip="Toggle select">
                  <mat-icon>{{ lightboxPhoto.selectedByClient ? 'favorite' : 'favorite_border' }}</mat-icon>
                </button>
                <a class="lb-icon-btn" [href]="lightboxPhoto.previewUrl" target="_blank" matTooltip="Open original">
                  <mat-icon>open_in_new</mat-icon>
                </a>
                <button class="lb-icon-btn" (click)="deletePhotoFromLightbox(lightboxPhoto)" matTooltip="Delete">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>

            <div class="lightbox-stage" (click)="$event.stopPropagation()">
              <button class="lb-nav lb-nav-prev" (click)="lightboxPrev()" [disabled]="visiblePhotos.length < 2">
                <mat-icon>chevron_left</mat-icon>
              </button>
              <img [src]="lightboxPhoto.previewUrl" [alt]="lightboxPhoto.fileName" (error)="onImgError($event)">
              <button class="lb-nav lb-nav-next" (click)="lightboxNext()" [disabled]="visiblePhotos.length < 2">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </div>

            <div class="lightbox-filmstrip" (click)="$event.stopPropagation()">
              @for (p of visiblePhotos; track p.id; let i = $index) {
                <div class="lb-thumb" [class.active]="i === lightboxIndex" (click)="jumpTo(i)">
                  <img [src]="p.previewUrl" [alt]="p.fileName" loading="lazy" (error)="onImgError($event)">
                </div>
              }
            </div>

            <div class="lightbox-footer" (click)="$event.stopPropagation()">
              {{ lightboxIndex! + 1 }} of {{ visiblePhotos.length }} selected
              @if (lightboxPhoto.fileSize) { · {{ (lightboxPhoto.fileSize / 1024 / 1024) | number:'1.1-1' }} MB }
              · {{ lightboxPhoto.photoType | titlecase }}
            </div>
          </div>
        }

        <!-- AI review panel -->
        @if (aiReviewOpen) {
          <div class="ai-review-backdrop" (click)="closeAiReview()">
            <div class="ai-review-panel" (click)="$event.stopPropagation()">
              <div class="arp-header">
                <div>
                  <h3>AI Photo Review</h3>
                  <p class="muted text-sm">{{ selectedForRemoval.size }} of {{ stats.suggestedRemovalCount }} selected for removal</p>
                </div>
                <button class="lb-icon-btn" (click)="closeAiReview()" matTooltip="Close">
                  <mat-icon>close</mat-icon>
                </button>
              </div>

              <div class="arp-body">
                @for (grp of aiFlaggedGroups; track grp.key) {
                  <div class="arp-group">
                    <div class="arp-group-label">
                      @if (grp.photos.length > 1) {
                        <mat-icon>content_copy</mat-icon> Burst / near-duplicates — {{ grp.photos.length }} shots
                      } @else {
                        <mat-icon>blur_on</mat-icon> Blurry
                      }
                    </div>
                    <div class="arp-thumbs">
                      @for (p of grp.photos; track p.id) {
                        <div class="arp-thumb" [class.marked]="selectedForRemoval.has(p.id)" (click)="toggleRemovalSelection(p.id)">
                          <img [src]="p.previewUrl" [alt]="p.fileName" loading="lazy" (error)="onImgError($event)">
                          <div class="arp-thumb-tags">
                            @if (!p.suggestedRemoval) { <span class="badge badge-green">Keep</span> }
                            @if (p.blurry) { <span class="badge badge-amber">Blurry</span> }
                          </div>
                          <div class="arp-check">
                            <mat-icon>{{ selectedForRemoval.has(p.id) ? 'check_box' : 'check_box_outline_blank' }}</mat-icon>
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }
                @if (aiFlaggedGroups.length === 0) {
                  <div class="empty-state">
                    <div class="empty-icon"><mat-icon>done_all</mat-icon></div>
                    <h3>Nothing flagged</h3>
                    <p>All clear — no blurry or duplicate photos found.</p>
                  </div>
                }
              </div>

              <div class="arp-footer">
                <button class="btn-secondary" (click)="closeAiReview()">Cancel</button>
                <button class="btn-primary" [disabled]="selectedForRemoval.size === 0" (click)="applyAiReview()">
                  <mat-icon>delete_sweep</mat-icon> Delete {{ selectedForRemoval.size }} Selected
                </button>
              </div>
            </div>
          </div>
        }

        @if (selectionPanelOpen && orderId) {
          <app-selection-panel [orderId]="orderId" (close)="selectionPanelOpen = false"
            (changed)="loadPhotos(); loadStats()" />
        }

        <!-- Share gallery modal -->
        @if (shareModalOpen) {
          <div class="ai-review-backdrop" (click)="closeShareModal()">
            <div class="share-panel" (click)="$event.stopPropagation()">
              <div class="arp-header">
                <div>
                  <h3>Share Gallery</h3>
                  <p class="muted text-sm">Client scans the code or opens the link to view &amp; select photos</p>
                </div>
                <button class="lb-icon-btn" (click)="closeShareModal()" matTooltip="Close">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
              <div class="share-body">
                @if (shareQrDataUrl) {
                  <img class="share-qr" [src]="shareQrDataUrl" alt="Gallery QR code">
                }
                <div class="share-link-row">
                  <input class="share-link-input" readonly [value]="shareLink" (click)="$any($event.target).select()">
                  <button class="btn-primary" (click)="copyShareLink()">
                    <mat-icon>content_copy</mat-icon> Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        }

        @if (photos.length > 0) {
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
    /* Upload folder field */
    .folder-field { display: flex; }
    .folder-field input { width: 160px; height: 40px; padding: 0 12px; border: 1px solid var(--c-border); border-radius: 10px;
      background: var(--c-surface); color: var(--c-text); font-size: 14px; }
    .folder-field input:focus { outline: none; border-color: var(--brand); }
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

    /* View toggle */
    .view-toggle {
      display: flex; border: 1px solid var(--c-border); border-radius: var(--r-lg);
      overflow: hidden; height: 40px;
    }
    .vt-btn {
      width: 40px; border: none; background: var(--c-surface); cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: var(--c-text-2); transition: all var(--t-fast);
      border-right: 1px solid var(--c-border);
      &:last-child { border-right: none; }
      &:hover { background: var(--brand-alpha); color: var(--brand); }
      &.active { background: var(--brand); color: white; }
      mat-icon { font-size: 19px; width: 19px; height: 19px; }
    }

    /* Square grid view */
    .square-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 10px;
    }
    .square-item {
      position: relative; aspect-ratio: 1 / 1; border-radius: var(--r-lg);
      overflow: hidden; cursor: pointer; border: 2px solid transparent;
      background: var(--c-surface);
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
      &.selected { border-color: var(--brand); }
      &:hover .photo-actions { opacity: 1; }
    }
    .square-fav-icon {
      position: absolute; top: 6px; right: 6px; color: #f59e0b;
      font-size: 18px; width: 18px; height: 18px;
      filter: drop-shadow(0 1px 3px rgba(0,0,0,0.6));
    }
    .square-ai-tags {
      position: absolute; bottom: 6px; left: 6px;
      display: flex; gap: 4px;
      .badge { backdrop-filter: blur(8px); }
    }

    /* AI review banner */
    .ai-review-banner {
      display: flex; align-items: center; gap: 12px;
      background: var(--brand-alpha); border: 1px solid rgba(99,102,241,0.25);
      border-radius: var(--r-lg); padding: 12px 16px; margin-bottom: var(--sp-3);
      > mat-icon:first-child { color: var(--brand); flex-shrink: 0; }
    }
    .arb-text { flex: 1; font-size: 13px; color: var(--c-text-2); }

    /* AI review panel */
    .ai-review-backdrop {
      position: fixed; inset: 0; background: rgba(10,10,14,0.6);
      z-index: 900; display: flex; align-items: center; justify-content: center;
      padding: 24px; animation: lbFadeIn 0.15s ease;
    }
    .ai-review-panel {
      width: 100%; max-width: 760px; max-height: 85vh;
      background: var(--c-surface); border-radius: var(--r-xl);
      box-shadow: 0 20px 60px rgba(0,0,0,0.4);
      display: flex; flex-direction: column; overflow: hidden;
    }
    .arp-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      padding: 18px 20px; border-bottom: 1px solid var(--c-border); flex-shrink: 0;
      h3 { margin: 0; font-size: 16px; }
      p { margin: 2px 0 0; }
    }
    .arp-body { flex: 1; overflow-y: auto; padding: 16px 20px; }
    .arp-group { margin-bottom: 18px; }
    .arp-group-label {
      display: flex; align-items: center; gap: 6px;
      font-size: 12px; font-weight: 600; color: var(--c-text-2); margin-bottom: 8px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }
    .arp-thumbs { display: flex; gap: 8px; flex-wrap: wrap; }
    .arp-thumb {
      position: relative; width: 90px; height: 90px; border-radius: var(--r-md);
      overflow: hidden; cursor: pointer; border: 2px solid transparent; opacity: 0.65;
      transition: all var(--t-fast);
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
      &:hover { opacity: 0.85; }
      &.marked { border-color: #ef4444; opacity: 1; }
      &.marked::after {
        content: ''; position: absolute; inset: 0; background: rgba(239,68,68,0.15);
      }
    }
    .arp-thumb-tags {
      position: absolute; top: 4px; left: 4px; display: flex; flex-direction: column; gap: 3px;
      .badge { font-size: 8px; padding: 1px 6px; backdrop-filter: blur(8px); }
    }
    .arp-check {
      position: absolute; bottom: 4px; right: 4px; color: white;
      filter: drop-shadow(0 1px 3px rgba(0,0,0,0.8));
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .arp-footer {
      display: flex; justify-content: flex-end; gap: 10px;
      padding: 14px 20px; border-top: 1px solid var(--c-border); flex-shrink: 0;
    }

    /* Share gallery modal */
    .share-panel {
      width: 100%; max-width: 380px;
      background: var(--c-surface); border-radius: var(--r-xl);
      box-shadow: 0 20px 60px rgba(0,0,0,0.4);
      display: flex; flex-direction: column; overflow: hidden;
    }
    .share-body {
      display: flex; flex-direction: column; align-items: center; gap: 16px;
      padding: 20px;
    }
    .share-qr {
      width: 220px; height: 220px; border-radius: var(--r-lg);
      border: 1px solid var(--c-border); background: white; padding: 8px;
    }
    .share-link-row { display: flex; gap: 8px; width: 100%; }
    .share-link-input {
      flex: 1; min-width: 0; padding: 8px 12px; border-radius: var(--r-md);
      border: 1px solid var(--c-border); background: var(--c-bg);
      color: var(--c-text); font-size: 12px;
    }

    /* List view */
    .list-view { display: flex; flex-direction: column; gap: 6px; }
    .list-row {
      display: flex; align-items: center; gap: 14px;
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-lg); padding: 8px 14px; cursor: pointer;
      transition: all var(--t-fast);
      &:hover { border-color: var(--brand); }
      &.selected { border-color: var(--brand); background: var(--brand-alpha); }
    }
    .list-thumb {
      width: 48px; height: 48px; border-radius: var(--r-md); overflow: hidden;
      flex-shrink: 0; background: var(--c-bg);
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
    }
    .list-info { flex: 1; min-width: 0; }
    .list-name { font-size: 13px; font-weight: 600; color: var(--c-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .list-meta { display: flex; align-items: center; gap: 10px; margin-top: 3px; font-size: 11px; color: var(--c-text-3); }
    .list-flags { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
    .list-actions { flex-shrink: 0; }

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
    .ph-view-btn {
      background: rgba(59,130,246,0.85);
      &:hover { background: rgba(59,130,246,1); }
    }

    /* Lightbox viewer */
    .lightbox-overlay {
      position: fixed; inset: 0; background: rgba(10,10,14,0.97);
      z-index: 1000; display: flex; flex-direction: column;
      animation: lbFadeIn 0.15s ease;
    }
    @keyframes lbFadeIn { from { opacity: 0; } to { opacity: 1; } }

    .lightbox-topbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px 20px; flex-shrink: 0;
    }
    .lb-title { display: flex; flex-direction: column; align-items: center; color: rgba(255,255,255,0.9); }
    .lb-filename {
      font-size: 13px; font-weight: 600; max-width: 40vw;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .lb-counter { font-size: 11px; color: rgba(255,255,255,0.5); margin-top: 2px; }
    .lb-actions { display: flex; gap: 6px; }

    .lb-icon-btn {
      width: 38px; height: 38px; border-radius: 50%; border: none;
      background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.85);
      display: flex; align-items: center; justify-content: center; cursor: pointer;
      transition: background var(--t-fast); text-decoration: none;
      &:hover { background: rgba(255,255,255,0.18); }
      &.active { color: #f43f5e; }
    }

    .lightbox-stage {
      flex: 1; min-height: 0; position: relative;
      display: flex; align-items: center; justify-content: center; padding: 0 70px;
      img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 4px; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
    }

    .lb-nav {
      position: absolute; top: 50%; transform: translateY(-50%);
      width: 46px; height: 46px; border-radius: 50%; border: none;
      background: rgba(255,255,255,0.08); color: white; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background var(--t-fast); z-index: 5;
      &:hover:not(:disabled) { background: rgba(255,255,255,0.2); }
      &:disabled { opacity: 0.25; cursor: default; }
      mat-icon { font-size: 26px; width: 26px; height: 26px; }
    }
    .lb-nav-prev { left: 16px; }
    .lb-nav-next { right: 16px; }

    .lightbox-filmstrip {
      display: flex; gap: 6px; padding: 10px 16px; overflow-x: auto;
      flex-shrink: 0; scroll-behavior: smooth;
      &::-webkit-scrollbar { height: 5px; }
      &::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 3px; }
    }
    .lb-thumb {
      width: 60px; height: 44px; border-radius: 6px; overflow: hidden;
      flex-shrink: 0; cursor: pointer; border: 2px solid transparent; opacity: 0.55;
      transition: all var(--t-fast);
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
      &:hover { opacity: 0.85; }
      &.active { border-color: white; opacity: 1; }
    }

    .lightbox-footer {
      text-align: center; padding: 6px 0 14px; font-size: 11px;
      color: rgba(255,255,255,0.5); flex-shrink: 0;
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
  @ViewChild('folderInput') folderInput!: ElementRef<HTMLInputElement>;

  orderId?: number;
  orderLabel = '';
  photos: Photo[] = [];
  orders: OrderSummary[] = [];
  isDragging = false;

  viewMode: 'masonry' | 'grid' | 'list' =
    (localStorage.getItem('studio_gallery_view') as 'masonry' | 'grid' | 'list') || 'masonry';

  photoTypes: PhotoType[] = ['RAW', 'PREVIEW', 'SELECTED', 'EDITED', 'ALBUM'];
  uploadTypeCtrl  = new FormControl<PhotoType>('PREVIEW');
  filterTypeCtrl  = new FormControl<string>('');
  searchCtrl      = new FormControl<string>('');
  searchTerm      = '';
  showSelectedOnly = false;

  get typeFilters(): { value: string; label: string; count: number }[] {
    return [
      { value: '',        label: 'All',      count: this.photos.length },
      { value: 'RAW',     label: 'RAW',      count: this.stats.rawCount },
      { value: 'PREVIEW', label: 'Preview',  count: this.stats.previewCount },
      { value: 'EDITED',  label: 'Edited',   count: this.stats.editedCount },
      { value: 'ALBUM',   label: 'Album',    count: this.stats.albumCount },
    ];
  }

  get visiblePhotos(): Photo[] {
    let result = this.photos;
    if (this.showSelectedOnly) {
      result = result.filter(p => p.selectedByClient);
    }
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(p => p.fileName.toLowerCase().includes(term));
    }
    return result;
  }

  uploading = false;
  pendingCount = 0;
  uploadedCount = 0;
  totalCount = 0;
  get progressPct(): number { return this.totalCount ? (this.uploadedCount / this.totalCount) * 100 : 0; }

  stats = { rawCount: 0, previewCount: 0, editedCount: 0, selectedCount: 0, albumCount: 0, suggestedRemovalCount: 0 };

  aiReviewOpen = false;
  selectedForRemoval = new Set<number>();
  reanalyzing = false;

  shareModalOpen = false;
  selectionPanelOpen = false;
  uploadFolderCtrl = new FormControl<string>('');

  /** Folder names already used in this order, offered as suggestions when uploading. */
  get folderNames(): string[] {
    return [...new Set(this.photos.map(p => p.folder).filter((f): f is string => !!f))];
  }
  shareLink = '';
  shareQrDataUrl = '';

  get aiFlaggedGroups(): { key: string; photos: Photo[] }[] {
    const byGroup = new Map<string, Photo[]>();
    for (const p of this.photos) {
      if (p.duplicateGroupId != null) {
        const key = 'g' + p.duplicateGroupId;
        if (!byGroup.has(key)) byGroup.set(key, []);
        byGroup.get(key)!.push(p);
      } else if (p.blurry) {
        byGroup.set('p' + p.id, [p]);
      }
    }
    return Array.from(byGroup.entries()).map(([key, photos]) => ({ key, photos }));
  }

  openAiReview(): void {
    this.selectedForRemoval = new Set(this.photos.filter(p => p.suggestedRemoval).map(p => p.id));
    this.aiReviewOpen = true;
  }

  closeAiReview(): void { this.aiReviewOpen = false; }

  toggleRemovalSelection(id: number): void {
    if (this.selectedForRemoval.has(id)) this.selectedForRemoval.delete(id);
    else this.selectedForRemoval.add(id);
  }

  applyAiReview(): void {
    const ids = Array.from(this.selectedForRemoval);
    if (!ids.length) { this.aiReviewOpen = false; return; }
    if (!confirm(`Delete ${ids.length} photo(s) flagged by AI review?`)) return;
    this.api.bulkDeletePhotos(ids).subscribe(() => {
      this.photos = this.photos.filter(p => !this.selectedForRemoval.has(p.id));
      this.loadStats();
      this.toastr.success(`${ids.length} photo(s) deleted`);
      this.aiReviewOpen = false;
    });
  }

  openShareModal(): void {
    if (!this.orderId) return;
    this.shareLink = `${window.location.origin}/client-portal?orderId=${this.orderId}`;
    this.shareQrDataUrl = '';
    this.shareModalOpen = true;
    QRCode.toDataURL(this.shareLink, { width: 300, margin: 1 })
      .then(url => this.shareQrDataUrl = url)
      .catch(() => this.toastr.error('Failed to generate QR code'));
  }

  closeShareModal(): void { this.shareModalOpen = false; }

  copyShareLink(): void {
    navigator.clipboard.writeText(this.shareLink).then(
      () => this.toastr.success('Link copied to clipboard'),
      () => this.toastr.error('Could not copy link')
    );
  }

  reanalyzePhotos(): void {
    if (!this.orderId) return;
    this.reanalyzing = true;
    this.api.reanalyzePhotos(this.orderId).subscribe({
      next: () => {
        this.toastr.success('AI analysis refreshed');
        this.loadPhotos(); this.loadStats();
        this.reanalyzing = false;
      },
      error: () => { this.toastr.error('AI analysis failed'); this.reanalyzing = false; }
    });
  }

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
    this.searchCtrl.valueChanges.subscribe(v => this.searchTerm = v ?? '');
  }

  setTypeFilter(value: string): void {
    this.filterTypeCtrl.setValue(value);
  }

  toggleSelectedOnly(): void {
    this.showSelectedOnly = !this.showSelectedOnly;
  }

  lightboxIndex: number | null = null;
  get lightboxPhoto(): Photo | null {
    return this.lightboxIndex !== null ? (this.visiblePhotos[this.lightboxIndex] ?? null) : null;
  }

  openLightbox(photo: Photo): void {
    const idx = this.visiblePhotos.findIndex(p => p.id === photo.id);
    if (idx >= 0) this.lightboxIndex = idx;
  }

  closeLightbox(): void { this.lightboxIndex = null; }

  lightboxPrev(): void {
    if (this.lightboxIndex === null || !this.visiblePhotos.length) return;
    this.lightboxIndex = (this.lightboxIndex - 1 + this.visiblePhotos.length) % this.visiblePhotos.length;
    this.scrollFilmstripToActive();
  }

  lightboxNext(): void {
    if (this.lightboxIndex === null || !this.visiblePhotos.length) return;
    this.lightboxIndex = (this.lightboxIndex + 1) % this.visiblePhotos.length;
    this.scrollFilmstripToActive();
  }

  jumpTo(i: number): void { this.lightboxIndex = i; }

  private scrollFilmstripToActive(): void {
    setTimeout(() => {
      document.querySelector('.lb-thumb.active')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (this.lightboxIndex === null) return;
    if (e.key === 'Escape') this.closeLightbox();
    else if (e.key === 'ArrowLeft') this.lightboxPrev();
    else if (e.key === 'ArrowRight') this.lightboxNext();
  }

  deletePhotoFromLightbox(photo: Photo): void {
    if (!confirm(`Delete "${photo.fileName}"?`)) return;
    this.api.deletePhoto(photo.id).subscribe(() => {
      this.photos = this.photos.filter(p => p.id !== photo.id);
      this.loadStats();
      this.toastr.success('Photo deleted');
      if (!this.visiblePhotos.length) { this.closeLightbox(); return; }
      this.lightboxIndex = Math.min(this.lightboxIndex ?? 0, this.visiblePhotos.length - 1);
    });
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

  onFolderSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || !this.orderId) return;
    const files = Array.from(input.files).filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      return IMPORTABLE_EXTENSIONS.has(ext);
    });
    input.value = '';
    if (!files.length) {
      this.toastr.warning('No importable photos found in that folder');
      return;
    }
    this.uploadFiles(files);
  }

  uploadFiles(files: File[]): void {
    if (!this.orderId) return;
    this.pendingCount = files.length;
    this.totalCount = files.length;
    this.uploadedCount = 0;
    this.uploading = true;

    const type = this.uploadTypeCtrl.value ?? 'PREVIEW';
    const folder = this.uploadFolderCtrl.value;
    const batches: File[][] = [];
    for (let i = 0; i < files.length; i += BATCH_SIZE) {
      batches.push(files.slice(i, i + BATCH_SIZE));
    }

    let uploaded = 0, failed = 0;
    const uploadNext = (index: number): void => {
      if (index >= batches.length) {
        this.uploading = false;
        this.toastr.success(`${uploaded} photo(s) uploaded successfully`);
        if (failed > 0) this.toastr.warning(`${failed} file(s) failed to upload`);
        this.loadPhotos(); this.loadStats();
        return;
      }
      const batch = batches[index];
      this.api.uploadPhotos(this.orderId!, type, batch, folder).subscribe({
        next: res => {
          uploaded += res.uploaded;
          failed += res.failed;
          this.uploadedCount += batch.length;
          uploadNext(index + 1);
        },
        error: () => {
          failed += batch.length;
          this.uploadedCount += batch.length;
          uploadNext(index + 1);
        }
      });
    };
    uploadNext(0);
  }

  onDragOver(e: DragEvent): void { e.preventDefault(); this.isDragging = true; }
  onDragLeave(): void { this.isDragging = false; }
  onDrop(e: DragEvent): void {
    e.preventDefault(); this.isDragging = false;
    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length && this.orderId) this.uploadFiles(files);
  }

  setViewMode(mode: 'masonry' | 'grid' | 'list'): void {
    this.viewMode = mode;
    localStorage.setItem('studio_gallery_view', mode);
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
