import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import * as QRCode from 'qrcode';
import { ApiService } from '../../../core/services/api.service';
import { SelectedPhoto, SelectionSession } from '../../../shared/models/photo-selection.models';

/**
 * Studio-side drawer for client photo selection on one order: set up the code-protected
 * link, share it (copy / QR / WhatsApp), set a limit, and review / export what the client picked.
 */
@Component({
  selector: 'app-selection-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, MatIconModule, MatTooltipModule],
  template: `
<div class="sp-backdrop" (click)="close.emit()">
  <aside class="sp-drawer" role="dialog" aria-modal="true" aria-label="Client photo selection" (click)="$event.stopPropagation()">
    <header class="sp-head">
      <div>
        <h3>Client Photo Selection</h3>
        <p class="sp-sub">The client picks favourites from photos uploaded as <strong>Preview</strong>.</p>
      </div>
      <button class="sp-icon-btn" (click)="close.emit()" matTooltip="Close" aria-label="Close"><mat-icon>close</mat-icon></button>
    </header>

    <div class="sp-body">
      @if (loading) {
        <div class="sp-skeleton"></div><div class="sp-skeleton short"></div>
      } @else if (!session) {
        <!-- Not set up yet -->
        <section class="sp-section">
          <div class="sp-steps">
            <div><span>1</span> Upload the photos for the client as <b>Preview</b> (use folders like Haldi, Wedding).</div>
            <div><span>2</span> Set up selection to get a private link and a 6-digit code.</div>
            <div><span>3</span> Share both with the client. You'll see their picks here as they go.</div>
          </div>
          <label class="sp-label" for="sp-limit-new">Selection limit <span class="muted">(optional)</span></label>
          <input id="sp-limit-new" class="sp-input" type="number" min="0" [(ngModel)]="limitDraft" placeholder="e.g. 300 — leave empty for no limit">
          <button class="btn-primary sp-full" (click)="create()" [disabled]="saving">
            <mat-icon>lock_open</mat-icon> {{ saving ? 'Setting up…' : 'Set up client selection' }}
          </button>
        </section>
      } @else {
        <!-- Status -->
        <section class="sp-section sp-status-row">
          @if (!session.active) {
            <span class="badge badge-gray">Closed</span>
            <span class="muted text-sm">The client can't open the gallery.</span>
          } @else if (session.status === 'SUBMITTED') {
            <span class="badge badge-green">Submitted</span>
            <span class="muted text-sm">{{ session.submittedAt | date:'d MMM y, h:mm a' }}</span>
          } @else {
            <span class="badge badge-amber">Waiting for client</span>
          }
          <span class="sp-count"><b>{{ session.selectedCount }}</b>{{ session.maxSelection ? ' / ' + session.maxSelection : '' }} selected · {{ session.previewCount }} shared</span>
        </section>

        @if (session.previewCount === 0) {
          <div class="sp-warn"><mat-icon>info</mat-icon> No Preview photos yet. Upload photos as <b>Preview</b> so the client has something to choose from.</div>
        }

        <!-- Share -->
        <section class="sp-section">
          <h4>Share with client</h4>
          <div class="sp-share">
            <div class="sp-share-fields">
              <label class="sp-label">Link</label>
              <div class="sp-copy-row">
                <input class="sp-input mono" aria-label="Selection link" readonly [value]="link" (click)="$any($event.target).select()">
                <button class="btn-secondary" (click)="copy(link, 'Link copied')" aria-label="Copy"><mat-icon>content_copy</mat-icon></button>
              </div>
              <label class="sp-label">Access code</label>
              <div class="sp-copy-row">
                <div class="sp-pin" aria-label="Access code">{{ session.pin }}</div>
                <button class="btn-secondary" (click)="copy(session.pin, 'Code copied')" aria-label="Copy"><mat-icon>content_copy</mat-icon></button>
              </div>
            </div>
            @if (qr) { <img class="sp-qr" [src]="qr" alt="QR code for the selection link"> }
          </div>
          <div class="sp-actions">
            <a class="btn-primary sp-wa" [href]="whatsappUrl" target="_blank" rel="noopener">
              <mat-icon>chat</mat-icon> Send on WhatsApp
            </a>
            <button class="btn-secondary" (click)="copy(shareMessage, 'Message copied')"><mat-icon>content_paste</mat-icon> Copy message</button>
          </div>
        </section>

        <!-- Settings -->
        <section class="sp-section">
          <h4>Settings</h4>
          <label class="sp-label" for="sp-limit">Selection limit</label>
          <div class="sp-copy-row">
            <input id="sp-limit" class="sp-input" type="number" min="0" [(ngModel)]="limitDraft" placeholder="No limit">
            <button class="btn-secondary" (click)="saveLimit()" [disabled]="saving || !limitChanged">Save</button>
          </div>
          <div class="sp-actions">
            @if (session.status === 'SUBMITTED') {
              <button class="btn-secondary" (click)="unlock()" [disabled]="saving"
                matTooltip="Let the client change their selection again"><mat-icon>lock_open</mat-icon> Re-open for changes</button>
            }
            <button class="btn-secondary" (click)="setActive(!session.active)" [disabled]="saving">
              <mat-icon>{{ session.active ? 'block' : 'play_circle' }}</mat-icon> {{ session.active ? 'Close access' : 'Re-open access' }}
            </button>
            <button class="btn-secondary" (click)="regenerate()" [disabled]="saving"
              matTooltip="New code; anyone using the old code is signed out"><mat-icon>autorenew</mat-icon> New code</button>
          </div>
        </section>

        <!-- Selected photos -->
        <section class="sp-section">
          <div class="sp-sel-head">
            <h4>Client's selection ({{ selected.length }})</h4>
            <button class="sp-icon-btn" (click)="refresh()" matTooltip="Refresh" aria-label="Refresh"><mat-icon>refresh</mat-icon></button>
          </div>
          @if (selected.length === 0) {
            <p class="muted text-sm">Nothing selected yet. Picks appear here as soon as the client taps them.</p>
          } @else {
            <div class="sp-actions">
              <button class="btn-secondary" (click)="copyNames('lightroom')"
                matTooltip="Names without extension, comma-separated: paste into Lightroom's Library Filter → Text → Filename → Contains to find the matching RAW files">
                <mat-icon>filter_alt</mat-icon> Copy for Lightroom
              </button>
              <button class="btn-secondary" (click)="copyNames('list')" matTooltip="Full file names, one per line">
                <mat-icon>list</mat-icon> Copy file list
              </button>
              <button class="btn-primary" (click)="downloadZip()" [disabled]="downloading">
                <mat-icon>download</mat-icon> {{ downloading ? 'Preparing…' : 'Download ZIP' }}
              </button>
            </div>
            <ul class="sp-list">
              @for (p of selected; track p.id) {
                <li>
                  <img [src]="p.previewUrl" [alt]="p.fileName" loading="lazy">
                  <div class="sp-li-text">
                    <span class="sp-li-name">{{ p.selectionOrder }}. {{ p.fileName }}</span>
                    @if (p.folder) { <span class="badge badge-purple sp-folder">{{ p.folder }}</span> }
                    @if (p.clientComment) { <span class="sp-note"><mat-icon>chat_bubble_outline</mat-icon> {{ p.clientComment }}</span> }
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      }
    </div>
  </aside>
</div>
  `,
  styles: [`
    .sp-backdrop { position: fixed; inset: 0; z-index: 1000; background: rgba(9,9,15,.45); display: flex; justify-content: flex-end; }
    .sp-drawer { width: min(560px, 100%); height: 100%; background: var(--c-surface); color: var(--c-text); display: flex; flex-direction: column;
      box-shadow: -12px 0 40px rgba(0,0,0,.18); animation: sp-in .2s ease-out; }
    @keyframes sp-in { from { transform: translateX(24px); opacity: 0; } to { transform: none; opacity: 1; } }
    .sp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 20px 20px 12px; border-bottom: 1px solid var(--c-border); }
    .sp-head h3 { margin: 0 0 4px; font-size: 18px; }
    .sp-sub { margin: 0; font-size: 13px; color: var(--c-text-2); }
    .sp-body { flex: 1; overflow-y: auto; padding: 8px 20px 32px; }
    .sp-section { padding: 16px 0; border-bottom: 1px solid var(--c-border); }
    .sp-section:last-child { border-bottom: 0; }
    .sp-section h4 { margin: 0 0 12px; font-size: 14px; font-weight: 700; }
    .sp-label { display: block; font-size: 12px; font-weight: 600; color: var(--c-text-2); margin: 10px 0 6px; }
    .sp-input { width: 100%; min-width: 0; padding: 10px 12px; border: 1px solid var(--c-border); border-radius: 10px; background: var(--c-surface-2); color: var(--c-text); font-size: 14px; }
    .sp-input:focus { outline: none; border-color: var(--brand); }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    .sp-copy-row { display: flex; gap: 8px; align-items: stretch; }
    .sp-pin { flex: 1; font-size: 26px; font-weight: 700; letter-spacing: .3em; font-variant-numeric: tabular-nums; padding: 6px 12px; border-radius: 10px; background: var(--brand-alpha); color: var(--brand-text); text-align: center; }
    .sp-share { display: flex; gap: 16px; align-items: flex-start; }
    .sp-share-fields { flex: 1; min-width: 0; }
    .sp-qr { width: 132px; height: 132px; border-radius: 10px; background: #fff; padding: 6px; flex: none; margin-top: 10px; }
    @media (max-width: 520px) { .sp-share { flex-direction: column; } .sp-qr { align-self: center; } }
    .sp-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .sp-actions mat-icon, .sp-full mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .sp-wa { text-decoration: none; }
    .sp-full { width: 100%; justify-content: center; margin-top: 16px; }
    .sp-status-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
    .sp-count { margin-left: auto; font-size: 13px; color: var(--c-text-2); font-variant-numeric: tabular-nums; }
    .sp-count b { color: var(--c-text); font-size: 16px; }
    .sp-warn { display: flex; gap: 8px; align-items: flex-start; margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; background: rgba(245,158,11,.12); font-size: 13px; }
    .sp-warn mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--warning-text); flex: none; }
    .sp-steps { display: grid; gap: 10px; margin-bottom: 8px; font-size: 13px; color: var(--c-text-2); }
    .sp-steps span { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--brand-alpha); color: var(--brand-text); font-weight: 700; font-size: 12px; margin-right: 6px; }
    .sp-sel-head { display: flex; align-items: center; justify-content: space-between; }
    .sp-sel-head h4 { margin: 0; }
    .sp-icon-btn { border: 0; background: transparent; color: var(--c-text-2); width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; flex: none; }
    .sp-icon-btn:hover { background: var(--c-surface-2); }
    .sp-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 8px; }
    .sp-list li { display: flex; gap: 12px; align-items: center; padding: 6px; border-radius: 10px; background: var(--c-surface-2); }
    .sp-list img { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; flex: none; }
    .sp-li-text { min-width: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .sp-li-name { font-size: 13px; font-weight: 600; word-break: break-all; }
    .sp-folder { font-size: 10px; }
    .sp-note { flex-basis: 100%; display: flex; gap: 4px; align-items: flex-start; font-size: 12px; color: var(--c-text-2); }
    .sp-note mat-icon { font-size: 14px; width: 14px; height: 14px; flex: none; margin-top: 1px; }
    .sp-skeleton { height: 120px; border-radius: 12px; background: var(--c-surface-2); margin-top: 16px; }
    .sp-skeleton.short { height: 60px; }
    .muted { color: var(--c-text-2); } .text-sm { font-size: 13px; }
  `]
})
export class SelectionPanelComponent implements OnInit {
  @Input({ required: true }) orderId!: number;
  @Output() close = new EventEmitter<void>();
  /** Fired when the selection may have changed, so the gallery can refresh counts. */
  @Output() changed = new EventEmitter<void>();

  session: SelectionSession | null = null;
  selected: SelectedPhoto[] = [];
  loading = true;
  saving = false;
  downloading = false;
  limitDraft: number | null = null;
  qr = '';

  constructor(private api: ApiService, private toastr: ToastrService) {}

  ngOnInit(): void { this.refresh(true); }

  get link(): string {
    return this.session ? `${window.location.origin}/select/${this.session.accessKey}` : '';
  }

  get limitChanged(): boolean {
    return (this.limitDraft || null) !== (this.session?.maxSelection || null);
  }

  get shareMessage(): string {
    if (!this.session) return '';
    const limit = this.session.maxSelection ? ` You can choose up to ${this.session.maxSelection} photos.` : '';
    return `Hi ${this.session.clientName}, your photos are ready for selection!${limit}\n\n` +
      `Open: ${this.link}\nAccess code: ${this.session.pin}\n\n` +
      `Tap the heart on the photos you love, then press "Submit selection".`;
  }

  /** wa.me needs digits with country code; 10-digit numbers are assumed Indian (+91). */
  get whatsappUrl(): string {
    let digits = (this.session?.clientMobile || '').replace(/\D/g, '');
    if (digits.length === 10) digits = '91' + digits;
    return `https://wa.me/${digits}?text=${encodeURIComponent(this.shareMessage)}`;
  }

  refresh(first = false): void {
    this.api.getSelectionSession(this.orderId).subscribe({
      next: s => {
        this.setSession(s);
        this.loading = false;
        if (s) this.loadSelected();
        if (!first) this.changed.emit();
      },
      error: () => this.loading = false
    });
  }

  create(): void {
    this.saving = true;
    this.api.createSelectionSession(this.orderId, { maxSelection: this.limitDraft || null }).subscribe({
      next: s => { this.saving = false; this.setSession(s); this.selected = []; this.toastr.success('Client selection is ready to share'); },
      error: () => this.saving = false
    });
  }

  saveLimit(): void {
    this.update({ maxSelection: this.limitDraft || null }, 'Selection limit saved');
  }

  setActive(active: boolean): void {
    this.update({ active, maxSelection: this.session?.maxSelection ?? null },
      active ? 'Client access re-opened' : 'Client access closed');
  }

  unlock(): void {
    this.saving = true;
    this.api.unlockSelection(this.orderId).subscribe({
      next: s => { this.saving = false; this.setSession(s); this.toastr.success('The client can change their selection again'); },
      error: () => this.saving = false
    });
  }

  regenerate(): void {
    if (!confirm('Create a new access code? Anyone using the old code will need the new one.')) return;
    this.saving = true;
    this.api.regenerateSelectionPin(this.orderId).subscribe({
      next: s => { this.saving = false; this.setSession(s); this.toastr.success('New code created. Share it with the client.'); },
      error: () => this.saving = false
    });
  }

  copyNames(mode: 'lightroom' | 'list'): void {
    const names = this.selected.map(p => p.fileName);
    const text = mode === 'lightroom'
      ? names.map(n => n.replace(/\.[^.]+$/, '')).join(', ')
      : names.join('\n');
    this.copy(text, `${names.length} file name(s) copied`);
  }

  downloadZip(): void {
    this.downloading = true;
    this.api.getSelectionDownloadLink(this.orderId).subscribe({
      next: url => {
        this.downloading = false;
        // Plain navigation lets the browser stream the ZIP to disk instead of buffering it in memory.
        window.location.href = url;
      },
      error: () => this.downloading = false
    });
  }

  copy(text: string, done: string): void {
    navigator.clipboard.writeText(text).then(
      () => this.toastr.success(done),
      () => this.toastr.error('Could not copy. Select the text and copy it manually.')
    );
  }

  private update(settings: { maxSelection?: number | null; active?: boolean }, done: string): void {
    this.saving = true;
    this.api.updateSelectionSettings(this.orderId, settings).subscribe({
      next: s => { this.saving = false; this.setSession(s); this.toastr.success(done); },
      error: () => this.saving = false
    });
  }

  private loadSelected(): void {
    this.api.getSelectedPhotos(this.orderId).subscribe(list => this.selected = list);
  }

  private setSession(s: SelectionSession | null): void {
    const keyChanged = s?.accessKey !== this.session?.accessKey;
    this.session = s;
    this.limitDraft = s?.maxSelection ?? null;
    if (s && keyChanged) {
      QRCode.toDataURL(this.link, { width: 264, margin: 1 }).then(url => this.qr = url).catch(() => this.qr = '');
    }
  }
}
