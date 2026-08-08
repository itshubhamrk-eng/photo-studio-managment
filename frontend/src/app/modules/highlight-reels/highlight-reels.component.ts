import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { Subscription, interval } from 'rxjs';
import { switchMap, takeWhile } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';
import { OrderSummary, Photo } from '../../shared/models/order.models';
import { VideoClip, MusicTrack, HighlightReel, ReelStatus } from '../../shared/models/video.models';

const STATUS_LABELS: Record<ReelStatus, string> = {
  QUEUED: 'Queued', PROCESSING: 'Processing', COMPLETED: 'Completed', FAILED: 'Failed'
};

const STATUS_COLORS: Record<ReelStatus, string> = {
  QUEUED: '#64748b', PROCESSING: '#2563eb', COMPLETED: '#059669', FAILED: '#dc2626'
};

@Component({
  selector: 'app-highlight-reels',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="reels-wrap">

      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#ec4899,#f97316)">
            <mat-icon>movie</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Highlight Reels</h1>
            <p class="page-sub">{{ orderId ? orderLabel : 'AI-assembled highlight videos from your event footage' }}</p>
          </div>
        </div>
        @if (orderId) {
          <div class="header-actions">
            <button class="btn-secondary" (click)="fileInput.click()" [disabled]="uploading">
              <mat-icon>{{ uploading ? 'hourglass_empty' : 'video_call' }}</mat-icon>
              {{ uploading ? 'Uploading…' : 'Upload Clips' }}
            </button>
            <input #fileInput type="file" multiple accept="video/mp4,video/quicktime,.mov,.avi,.mkv,.webm"
              style="display:none" (change)="onFilesSelected($event)">
          </div>
        }
      </div>

      <!-- Order picker -->
      @if (!orderId) {
        <div class="order-picker-grid">
          @if (orders.length === 0) {
            <div class="empty-state">
              <mat-icon>movie</mat-icon>
              <p>Create a booking first to start uploading footage.</p>
            </div>
          } @else {
            @for (o of orders; track o.id) {
              <div class="order-pick-card" (click)="selectOrder(o.id)">
                <div class="stat-icon" style="background:linear-gradient(135deg,#ec4899,#f97316)"><mat-icon>movie</mat-icon></div>
                <div class="opc-info">
                  <div class="opc-num">{{ o.orderNumber }}</div>
                  <div class="opc-client">{{ o.clientName }}</div>
                  <div class="opc-meta">{{ o.eventType }} · {{ o.eventDate }}</div>
                </div>
                <mat-icon class="opc-arrow">chevron_right</mat-icon>
              </div>
            }
          }
        </div>
      }

      <!-- Manage mode -->
      @if (orderId) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#3b82f6,#06b6d4)"><mat-icon>video_file</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ clips.length }}</div>
              <div class="stat-label">Clips Uploaded</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)"><mat-icon>schedule</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ formatDuration(totalFootageSeconds) }}</div>
              <div class="stat-label">Total Footage</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#8b5cf6,#6366f1)"><mat-icon>auto_awesome</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ reels.length }}</div>
              <div class="stat-label">Reels Generated</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)"><mat-icon>play_circle</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ completedCount }}</div>
              <div class="stat-label">Ready to Play</div>
            </div>
          </div>
        </div>

        <!-- Raw footage -->
        <div class="section-title">Raw Footage</div>
        <div class="card" style="margin-bottom:var(--sp-3)">
          @if (clips.length === 0) {
            <div class="empty-state">
              <mat-icon>video_file</mat-icon>
              <p>Upload raw event video clips (mp4/mov/avi/mkv/webm) to generate a highlight reel.</p>
            </div>
          } @else {
            <div class="row-list">
              @for (clip of clips; track clip.id) {
                <div class="data-row">
                  <mat-icon class="row-ic">movie</mat-icon>
                  <div class="row-body">
                    <div class="row-title">{{ clip.fileName }}</div>
                    <div class="row-sub">
                      @if (clip.durationSeconds) { <span>{{ formatDuration(clip.durationSeconds) }}</span> }
                      @if (clip.fileSize) { <span>{{ (clip.fileSize / 1024 / 1024) | number:'1.0-1' }} MB</span> }
                    </div>
                  </div>
                  <button class="icon-btn" (click)="deleteClip(clip)" matTooltip="Delete">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <!-- Selected gallery photos -->
        <div class="section-title">Selected Gallery Photos</div>
        <div class="card" style="margin-bottom:var(--sp-3)">
          @if (selectedPhotos.length === 0) {
            <div class="empty-state">
              <mat-icon>photo_library</mat-icon>
              <p>No photos selected yet — clients/studio pick favorites in the Photo Gallery. Selected photos are woven into the reel automatically.</p>
            </div>
          } @else {
            <div class="photo-thumb-grid">
              @for (photo of selectedPhotos; track photo.id) {
                <div class="photo-thumb">
                  <img [src]="photo.previewUrl" [alt]="photo.fileName" loading="lazy">
                </div>
              }
            </div>
          }
        </div>

        <!-- Generate -->
        <div class="section-title">Generate Reel</div>
        <div class="card" style="margin-bottom:var(--sp-3)">
          <div class="filter-bar" style="padding:0;margin-bottom:0">
            <select class="filter-select" [(ngModel)]="targetDuration">
              <option [ngValue]="30">30 seconds</option>
              <option [ngValue]="60">60 seconds</option>
              <option [ngValue]="90">90 seconds</option>
              <option [ngValue]="120">2 minutes</option>
            </select>

            <select class="filter-select" [(ngModel)]="selectedMusicId">
              <option [ngValue]="null">No music (original audio)</option>
              @for (t of musicTracks; track t.id) {
                <option [ngValue]="t.id">{{ t.trackName }}</option>
              }
            </select>

            <button class="btn-secondary" (click)="musicLibraryOpen = true">
              <mat-icon>library_music</mat-icon> Music Library
            </button>

            <button class="btn-primary" [disabled]="(clips.length === 0 && selectedPhotoCount === 0) || generating" (click)="generate()">
              <mat-icon>{{ generating ? 'hourglass_empty' : 'auto_awesome' }}</mat-icon>
              {{ generating ? 'Queuing…' : 'Generate Reel' }}
            </button>
          </div>
          @if (selectedPhotoCount > 0) {
            <div class="row-sub" style="margin-top:10px">
              <mat-icon style="font-size:14px;width:14px;height:14px;vertical-align:-2px">photo_library</mat-icon>
              Will also weave in {{ selectedPhotoCount }} selected gallery photo(s) as Ken Burns segments
            </div>
          }
        </div>

        <!-- History -->
        <div class="section-title">Generated Reels</div>
        <div class="card">
          @if (reels.length === 0) {
            <div class="empty-state">
              <mat-icon>auto_awesome</mat-icon>
              <p>Upload footage above and click "Generate Reel".</p>
            </div>
          } @else {
            <div class="row-list">
              @for (reel of reels; track reel.id) {
                <div class="reel-row">
                  <div class="reel-row-head">
                    <span class="status-pill" [style.background]="statusColor(reel.status) + '22'" [style.color]="statusColor(reel.status)">
                      {{ statusLabel(reel.status) }}
                    </span>
                    <span class="row-sub">{{ reel.targetDurationSeconds }}s target</span>
                    @if (reel.musicTrackName) { <span class="row-sub">🎵 {{ reel.musicTrackName }}</span> }
                    <button class="icon-btn" style="margin-left:auto" (click)="deleteReel(reel)" matTooltip="Delete">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>

                  @if (reel.status === 'QUEUED' || reel.status === 'PROCESSING') {
                    <div class="reel-processing">
                      <mat-icon class="spin">autorenew</mat-icon>
                      {{ reel.status === 'QUEUED' ? 'Waiting to start…' : 'AI is selecting and assembling highlights…' }}
                    </div>
                  }

                  @if (reel.status === 'COMPLETED' && reel.outputUrl) {
                    <video [src]="reel.outputUrl" controls preload="metadata" class="reel-player"></video>
                    <div class="reel-actions">
                      <a class="btn-secondary" [href]="reel.outputUrl" target="_blank" rel="noopener">
                        <mat-icon>download</mat-icon> Download
                      </a>
                      @if (reel.actualDurationSeconds) {
                        <span class="row-sub">{{ formatDuration(reel.actualDurationSeconds) }}</span>
                      }
                    </div>
                  }

                  @if (reel.status === 'FAILED') {
                    <div class="reel-error">
                      <mat-icon>error_outline</mat-icon> {{ reel.errorMessage || 'Generation failed' }}
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }

      <!-- Music library modal -->
      @if (musicLibraryOpen) {
        <div class="modal-overlay" (click)="musicLibraryOpen = false">
          <div class="modal-panel" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Music Library</h3>
              <button class="icon-btn" (click)="musicLibraryOpen = false"><mat-icon>close</mat-icon></button>
            </div>
            <div class="modal-body">
              <div class="form-row" style="grid-template-columns:1fr auto">
                <div class="form-group">
                  <label>Track Name</label>
                  <input class="form-control" [(ngModel)]="newTrackName" placeholder="e.g. Uplifting Acoustic">
                </div>
                <div class="form-group">
                  <label>&nbsp;</label>
                  <button class="btn-secondary" (click)="musicFileInput.click()" [disabled]="uploadingTrack">
                    <mat-icon>upload</mat-icon> {{ uploadingTrack ? 'Uploading…' : 'Upload MP3/WAV' }}
                  </button>
                  <input #musicFileInput type="file" accept="audio/mpeg,audio/wav,.mp3,.wav,.m4a"
                    style="display:none" (change)="onMusicFileSelected($event)">
                </div>
              </div>

              @if (musicTracks.length === 0) {
                <div class="empty-state" style="padding:20px 0">
                  <mat-icon>music_note</mat-icon>
                  <p>No tracks yet — upload one above.</p>
                </div>
              } @else {
                <div class="row-list">
                  @for (t of musicTracks; track t.id) {
                    <div class="data-row">
                      <mat-icon class="row-ic">music_note</mat-icon>
                      <div class="row-body">
                        <div class="row-title">{{ t.trackName }}</div>
                        <audio [src]="t.fileUrl" controls style="height:28px;margin-top:4px"></audio>
                      </div>
                      <button class="icon-btn" (click)="deleteMusicTrack(t)" matTooltip="Delete">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" (click)="musicLibraryOpen = false">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .reels-wrap { padding: var(--sp-4); max-width: 1400px; margin: 0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-2); }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:24px; } }
    .header-actions { display:flex; gap:10px; }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .section-title { font-size:13px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; margin:0 0 10px; }

    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:var(--sp-3); margin-bottom:var(--sp-4); }
    .stat-card { display:flex; align-items:center; gap:12px; padding:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); }
    .stat-icon { width:44px; height:44px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:22px; } }
    .stat-num { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:12px; color:var(--c-text-3); margin-top:3px; }

    .order-picker-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:14px; }
    .order-pick-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-xl); padding: 16px 18px;
      display: flex; align-items: center; gap: 14px;
      cursor: pointer; transition: all var(--t-base);
      &:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); border-color: var(--brand); }
    }
    .opc-info { flex: 1; min-width: 0; }
    .opc-num { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .opc-client { font-size: 13px; color: var(--c-text-2); margin-top: 1px; }
    .opc-meta { font-size: 11px; color: var(--c-text-3); margin-top: 2px; }
    .opc-arrow { color: var(--c-text-3); font-size: 20px; flex-shrink: 0; }

    .filter-bar { display:flex; align-items:center; gap:var(--sp-2); flex-wrap:wrap; }
    .filter-select { padding:7px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; cursor:pointer; }

    .row-list { display:flex; flex-direction:column; }
    .data-row { display:flex; align-items:center; gap:12px; padding:12px 4px; border-bottom:1px solid var(--c-border); &:last-child { border-bottom:none; } }
    .row-ic { color:var(--brand); flex-shrink:0; }
    .row-body { flex:1; min-width:0; }
    .row-title { font-size:13px; font-weight:600; color:var(--c-text); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .row-sub { font-size:11px; color:var(--c-text-3); margin-right:10px; }
    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; padding:6px; border-radius:var(--r-md); flex-shrink:0; &:hover { background:var(--c-surface-2); color:#dc2626; } }

    .photo-thumb-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(110px, 1fr)); gap:10px; }
    .photo-thumb {
      aspect-ratio: 1 / 1; border-radius: var(--r-md); overflow: hidden;
      border: 2px solid var(--brand); background: var(--c-surface-2);
      img { width: 100%; height: 100%; object-fit: cover; display: block; }
    }

    .status-pill { font-size:11px; font-weight:700; padding:3px 10px; border-radius:var(--r-full); white-space:nowrap; }

    .reel-row { padding:12px 4px; border-bottom:1px solid var(--c-border); &:last-child { border-bottom:none; } }
    .reel-row-head { display:flex; align-items:center; gap:10px; margin-bottom:8px; flex-wrap:wrap; }
    .reel-processing { display:flex; align-items:center; gap:8px; font-size:13px; color:var(--c-text-2); .spin { animation: spin 1.5s linear infinite; } }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    .reel-player { width:100%; max-width:480px; border-radius:var(--r-lg); display:block; margin-bottom:10px; }
    .reel-actions { display:flex; align-items:center; gap:12px; }
    .reel-error { display:flex; align-items:center; gap:8px; font-size:13px; color:#dc2626; }

    .empty-state { text-align:center; padding:40px 20px; color:var(--c-text-3); mat-icon { font-size:36px; width:36px; height:36px; opacity:0.4; margin-bottom:8px; } p { font-size:13px; margin:8px 0 12px; } }

    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:560px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }

    .form-row { display:grid; gap:var(--sp-3); align-items:end; }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }

    @media (max-width: 768px) {
      .stats-grid { grid-template-columns: 1fr 1fr; }
    }
  `]
})
export class HighlightReelsComponent implements OnInit, OnDestroy {
  orderId?: number;
  orderLabel = '';
  orders: OrderSummary[] = [];

  clips: VideoClip[] = [];
  musicTracks: MusicTrack[] = [];
  reels: HighlightReel[] = [];
  selectedPhotos: Photo[] = [];
  get selectedPhotoCount(): number { return this.selectedPhotos.length; }

  uploading = false;
  uploadingTrack = false;
  generating = false;
  musicLibraryOpen = false;

  targetDuration = 60;
  selectedMusicId: number | null = null;
  newTrackName = '';

  private pollSubs: Subscription[] = [];

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  get totalFootageSeconds(): number {
    return this.clips.reduce((sum, c) => sum + (c.durationSeconds || 0), 0);
  }

  get completedCount(): number {
    return this.reels.filter(r => r.status === 'COMPLETED').length;
  }

  statusLabel(s: ReelStatus): string { return STATUS_LABELS[s]; }
  statusColor(s: ReelStatus): string { return STATUS_COLORS[s]; }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    if (qp['orderId']) {
      this.orderId = +qp['orderId'];
      this.orderLabel = qp['orderLabel'] || `Order #${this.orderId}`;
      this.loadAll();
    } else {
      this.api.getOrders({ page: 0, size: 50 }).subscribe(r => this.orders = r.content);
    }
  }

  ngOnDestroy(): void {
    this.pollSubs.forEach(s => s.unsubscribe());
  }

  selectOrder(id: number): void {
    const order = this.orders.find(o => o.id === id);
    const label = order ? `${order.orderNumber} — ${order.clientName}` : `Order #${id}`;
    this.router.navigate([], { relativeTo: this.route, queryParams: { orderId: id, orderLabel: label } });
    this.orderId = id; this.orderLabel = label;
    this.loadAll();
  }

  loadAll(): void {
    if (!this.orderId) return;
    this.api.getVideoClips(this.orderId).subscribe(c => this.clips = c);
    this.api.getActiveMusicTracks().subscribe(t => this.musicTracks = t);
    this.api.getPhotos(this.orderId).subscribe(photos => this.selectedPhotos = photos.filter(p => p.selectedByClient));
    this.api.getHighlightReels(this.orderId).subscribe(reels => {
      this.reels = reels;
      reels.filter(r => r.status === 'QUEUED' || r.status === 'PROCESSING').forEach(r => this.pollReel(r.id));
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || !this.orderId) return;
    this.uploading = true;
    this.api.uploadVideoClips(this.orderId, Array.from(input.files)).subscribe({
      next: res => {
        this.uploading = false;
        this.toastr.success(`${res.uploaded} clip(s) uploaded`);
        if (res.failed > 0) this.toastr.warning(`${res.failed} clip(s) failed to upload`);
        this.api.getVideoClips(this.orderId!).subscribe(c => this.clips = c);
      },
      error: () => { this.uploading = false; this.toastr.error('Upload failed'); }
    });
    input.value = '';
  }

  deleteClip(clip: VideoClip): void {
    if (!confirm(`Delete "${clip.fileName}"?`)) return;
    this.api.deleteVideoClip(clip.id).subscribe(() => {
      this.clips = this.clips.filter(c => c.id !== clip.id);
      this.toastr.success('Clip deleted');
    });
  }

  onMusicFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const trackName = this.newTrackName.trim() || file.name;
    this.uploadingTrack = true;
    this.api.uploadMusicTrack(trackName, file).subscribe({
      next: track => {
        this.uploadingTrack = false;
        this.musicTracks = [...this.musicTracks, track];
        this.newTrackName = '';
        this.toastr.success('Track uploaded');
      },
      error: () => { this.uploadingTrack = false; this.toastr.error('Track upload failed'); }
    });
    input.value = '';
  }

  deleteMusicTrack(track: MusicTrack): void {
    if (!confirm(`Delete "${track.trackName}" from the music library?`)) return;
    this.api.deleteMusicTrack(track.id).subscribe(() => {
      this.musicTracks = this.musicTracks.filter(t => t.id !== track.id);
      if (this.selectedMusicId === track.id) this.selectedMusicId = null;
      this.toastr.success('Track deleted');
    });
  }

  generate(): void {
    if (!this.orderId || this.clips.length === 0) return;
    this.generating = true;
    this.api.generateHighlightReel(this.orderId, this.targetDuration, this.selectedMusicId ?? undefined).subscribe({
      next: reel => {
        this.generating = false;
        this.reels = [reel, ...this.reels];
        this.toastr.success('Highlight reel queued — this can take a few minutes');
        this.pollReel(reel.id);
      },
      error: () => { this.generating = false; this.toastr.error('Could not queue reel generation'); }
    });
  }

  private pollReel(reelId: number): void {
    const sub = interval(4000).pipe(
      switchMap(() => this.api.getHighlightReel(reelId)),
      takeWhile(r => r.status === 'QUEUED' || r.status === 'PROCESSING', true)
    ).subscribe(updated => {
      const idx = this.reels.findIndex(r => r.id === updated.id);
      if (idx >= 0) this.reels[idx] = updated;
      if (updated.status === 'COMPLETED') this.toastr.success('Highlight reel ready!');
      if (updated.status === 'FAILED') this.toastr.error('Highlight reel generation failed');
    });
    this.pollSubs.push(sub);
  }

  deleteReel(reel: HighlightReel): void {
    if (!confirm('Delete this highlight reel?')) return;
    this.api.deleteHighlightReel(reel.id).subscribe(() => {
      this.reels = this.reels.filter(r => r.id !== reel.id);
      this.toastr.success('Reel deleted');
    });
  }

  formatDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
