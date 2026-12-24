import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ClientSelectionService } from './client-selection.service';
import { ClientGallery, ClientPhoto, SelectionPublicInfo } from '../../shared/models/photo-selection.models';

type Tab = { id: string; label: string };
const ALL = '__all__';
const SELECTED = '__selected__';
const UNSORTED = '__other__';

/**
 * Public page a client opens from the studio's link (/select/:key): enter the 6-digit
 * code, then heart photos (each tap is saved immediately) and submit the final list.
 */
@Component({
  selector: 'app-client-selection',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  template: `
<div class="sel-root">
  @switch (view()) {
    @case ('loading') {
      <div class="center-screen"><div class="spinner" aria-label="Loading"></div></div>
    }

    @case ('invalid') {
      <div class="center-screen">
        <div class="cs-card narrow">
          <div class="icon-circle muted">
            <svg viewBox="0 0 24 24"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3-3a3 3 0 1 1 4.2 4.2l-1.5 1.5m-5.6-1.3-1.5 1.5a3 3 0 1 0 4.2 4.2l3-3M4 4l16 16"/></svg>
          </div>
          <h1>Link not valid</h1>
          <p class="muted-text">This selection link doesn't work. Please use the latest link the studio sent you.</p>
        </div>
      </div>
    }

    @case ('code') {
      <div class="center-screen">
        <form class="cs-card narrow" (ngSubmit)="verify()">
          <p class="eyebrow">{{ info()?.studioName }}</p>
          <h1>Choose your favourite photos</h1>
          <p class="muted-text">{{ info()?.eventLabel }}</p>
          @if (info() && !info()!.active) {
            <p class="cs-notice warn">Photo selection is closed right now. Please contact the studio.</p>
          } @else {
            <label for="pin" class="field-label">Access code</label>
            <input id="pin" class="pin-input" name="pin" [(ngModel)]="pin"
              inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"
              placeholder="••••••" (input)="pin = onlyDigits(pin)" autofocus>
            <p class="hint">Enter the 6-digit code the studio shared with you.</p>
            @if (error()) { <p class="cs-notice error" role="alert">{{ error() }}</p> }
            <button class="cs-btn block" type="submit" [disabled]="pin.length !== 6 || busy()">
              {{ busy() ? 'Checking…' : 'View photos' }}
            </button>
          }
        </form>
      </div>
    }

    @case ('gallery') {
      @if (gallery(); as g) {
        <header class="topbar">
          <div class="topbar-inner">
            <div class="who">
              <span class="studio">{{ g.studioName }}</span>
              <span class="event">{{ g.clientName }} · {{ g.eventLabel }}</span>
            </div>
            <div class="count" [class.full]="atLimit()">
              <strong>{{ g.selectedCount }}</strong>{{ g.maxSelection ? ' / ' + g.maxSelection : '' }}
              <span>selected</span>
            </div>
          </div>
          @if (g.maxSelection) {
            <div class="limit-bar"><div [style.width.%]="Math.min(100, g.selectedCount / g.maxSelection * 100)"></div></div>
          }
          <nav class="tabs" aria-label="Filter photos">
            @for (t of tabs(); track t.id) {
              <button type="button" class="tab" [class.active]="tab() === t.id" (click)="tab.set(t.id)">
                {{ t.label }} <span class="tab-n">{{ tabCount(t.id) }}</span>
              </button>
            }
          </nav>
        </header>

        <main class="content">
          @if (submitted()) {
            <div class="cs-notice success banner">
              <strong>Selection submitted{{ g.submittedAt ? ' on ' + (g.submittedAt | date:'d MMM, h:mm a') : '' }}.</strong>
              Thank you! Contact the studio if you need to make changes.
            </div>
          } @else {
            <p class="intro">Tap <svg class="inline-heart" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.5 1.2 5.2 3 1.7-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>
              to select. Your choices save automatically, so you can come back any time.
              When you're done, press <strong>Submit selection</strong>.</p>
          }

          @if (visible().length === 0) {
            <div class="empty">
              {{ tab() === SELECTED ? 'You haven\\'t selected any photos yet.' : 'No photos here yet.' }}
            </div>
          }

          <div class="grid">
            @for (p of visible(); track p.id; let i = $index) {
              <figure class="tile" [class.selected]="p.selected">
                <button type="button" class="tile-img" (click)="openLightbox(i)" [attr.aria-label]="'Open ' + p.fileName">
                  <img [src]="p.previewUrl" [alt]="p.fileName" loading="lazy" decoding="async">
                </button>
                @if (p.comment) {
                  <span class="comment-dot" title="Has a note">
                    <svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg>
                  </span>
                }
                <button type="button" class="heart" [class.on]="p.selected"
                  [disabled]="submitted() || pending().has(p.id)"
                  (click)="toggle(p)" [attr.aria-pressed]="p.selected"
                  [attr.aria-label]="(p.selected ? 'Unselect ' : 'Select ') + p.fileName">
                  <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.5 1.2 5.2 3 1.7-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>
                </button>
                <figcaption>{{ p.fileName }}</figcaption>
              </figure>
            }
          </div>
        </main>

        @if (!submitted()) {
          <div class="bottombar">
            <span class="bottom-count">{{ g.selectedCount }} photo{{ g.selectedCount === 1 ? '' : 's' }} selected</span>
            <button class="cs-btn" type="button" (click)="confirmSubmit.set(true)" [disabled]="g.selectedCount === 0">
              Submit selection
            </button>
          </div>
        }

        @if (lightboxIndex() !== null && current(); as p) {
          <div class="lightbox" role="dialog" aria-modal="true" [attr.aria-label]="p.fileName"
            (touchstart)="touchStart($event)" (touchend)="touchEnd($event)">
            <div class="lb-top">
              <span class="lb-name">{{ p.fileName }}{{ p.folder ? ' · ' + p.folder : '' }}</span>
              <span class="lb-pos">{{ lightboxIndex()! + 1 }} / {{ visible().length }}</span>
              <button type="button" class="lb-icon" (click)="closeLightbox()" aria-label="Close">
                <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
              </button>
            </div>
            <div class="lb-stage">
              <button type="button" class="lb-nav prev" (click)="step(-1)" aria-label="Previous photo" [disabled]="lightboxIndex() === 0">
                <svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>
              </button>
              <img [src]="p.previewUrl" [alt]="p.fileName">
              <button type="button" class="lb-nav next" (click)="step(1)" aria-label="Next photo" [disabled]="lightboxIndex() === visible().length - 1">
                <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>
              </button>
            </div>
            <div class="lb-bottom">
              <button type="button" class="lb-select" [class.on]="p.selected"
                [disabled]="submitted() || pending().has(p.id)" (click)="toggle(p)">
                <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.5 1.2 5.2 3 1.7-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>
                {{ p.selected ? 'Selected' : 'Select' }}
              </button>
              @if (!submitted()) {
                <div class="note-row">
                  <input aria-label="Add a note for the studio (optional)" class="note-input" [(ngModel)]="noteDraft" placeholder="Add a note for the studio (optional)"
                    maxlength="1000" (keydown.enter)="saveNote(p)">
                  <button type="button" class="cs-btn-ghost" (click)="saveNote(p)"
                    [disabled]="(noteDraft || '') === (p.comment || '')">Save note</button>
                </div>
              } @else if (p.comment) {
                <p class="lb-note">Your note: {{ p.comment }}</p>
              }
            </div>
          </div>
        }

        @if (confirmSubmit()) {
          <div class="modal-backdrop" (click)="confirmSubmit.set(false)">
            <div class="cs-card narrow modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
              <h2>Submit {{ g.selectedCount }} photo{{ g.selectedCount === 1 ? '' : 's' }}?</h2>
              <p class="muted-text">The studio will start working on your selection. You won't be able
                to change it after submitting unless the studio re-opens it.</p>
              <div class="modal-actions">
                <button type="button" class="cs-btn-ghost" (click)="confirmSubmit.set(false)">Keep choosing</button>
                <button type="button" class="cs-btn" (click)="submit()" [disabled]="busy()">
                  {{ busy() ? 'Submitting…' : 'Submit' }}
                </button>
              </div>
            </div>
          </div>
        }
      }
    }
  }

  @if (toast()) { <div class="cs-toast" role="status">{{ toast() }}</div> }
</div>
  `,
  styles: [`
    :host {
      --bg: #faf8f6; --surface: #ffffff; --text: #1f1a17; --muted: #6f6660; --line: #ebe5e0;
      --accent: #c2410c; --accent-soft: #fff1e8; --heart: #e11d48; --ok: #15803d; --ok-soft: #ecfdf3;
      --warn-soft: #fff7e6; --err: #b91c1c; --err-soft: #fef2f2;
      display: block; min-height: 100vh; background: var(--bg); color: var(--text);
      font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      :host {
        --bg: #141110; --surface: #1e1a18; --text: #f3eeea; --muted: #a79d96; --line: #2f2926;
        --accent: #fb923c; --accent-soft: #2a1d14; --heart: #fb7185; --ok: #4ade80; --ok-soft: #12261a;
        --warn-soft: #2a2213; --err: #f87171; --err-soft: #2a1414;
      }
    }
    * { box-sizing: border-box; }
    svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    h1, h2 { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; margin: 0 0 8px; letter-spacing: -0.01em; }
    h1 { font-size: 24px; } h2 { font-size: 20px; }

    .center-screen { min-height: 100vh; display: grid; place-items: center; padding: 24px 16px; }
    .cs-card { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: 28px 24px; box-shadow: 0 10px 30px rgba(0,0,0,.06); }
    .narrow { width: 100%; max-width: 400px; }
    .eyebrow { margin: 0 0 6px; font-size: 13px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--accent); }
    .muted-text { color: var(--muted); margin: 0 0 20px; line-height: 1.5; }
    .field-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
    .pin-input { width: 100%; font-size: 28px; letter-spacing: .5em; text-align: center; padding: 14px 12px 14px calc(12px + .5em);
      border: 1.5px solid var(--line); border-radius: 14px; background: var(--bg); color: var(--text); font-variant-numeric: tabular-nums; }
    .pin-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
    .hint { font-size: 13px; color: var(--muted); margin: 8px 0 16px; }
    .icon-circle { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; margin-bottom: 16px; background: var(--accent-soft); color: var(--accent); }
    .icon-circle svg { width: 26px; height: 26px; }

    .cs-btn { background: var(--accent); color: #fff; border: 0; border-radius: 12px; padding: 12px 20px; font-weight: 600; font-size: 15px; cursor: pointer; min-height: 44px; }
    .cs-btn:disabled { opacity: .45; cursor: not-allowed; }
    .cs-btn.block { width: 100%; }
    .cs-btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--line); border-radius: 12px; padding: 10px 16px; font-weight: 600; cursor: pointer; min-height: 44px; }
    .cs-btn-ghost:disabled { opacity: .45; cursor: not-allowed; }

    .cs-notice { border-radius: 12px; padding: 12px 14px; font-size: 14px; line-height: 1.45; margin: 0 0 16px; }
    .cs-notice.error { background: var(--err-soft); color: var(--err); }
    .cs-notice.warn { background: var(--warn-soft); }
    .cs-notice.success { background: var(--ok-soft); color: var(--ok); }
    .banner { margin-bottom: 16px; }

    .spinner { width: 36px; height: 36px; border-radius: 50%; border: 3px solid var(--line); border-top-color: var(--accent); animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .topbar { position: sticky; top: 0; z-index: 10; background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); }
    .topbar-inner { max-width: 1280px; margin: 0 auto; padding: 12px 16px 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .who { display: flex; flex-direction: column; min-width: 0; }
    .studio { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .event { font-size: 13px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .count { flex: none; text-align: right; font-size: 15px; font-variant-numeric: tabular-nums; }
    .count strong { font-size: 20px; color: var(--heart); }
    .count span { display: block; font-size: 12px; color: var(--muted); }
    .count.full strong { color: var(--accent); }
    .limit-bar { max-width: 1280px; margin: 0 auto 6px; padding: 0 16px; }
    .limit-bar > div { height: 4px; border-radius: 4px; background: var(--heart); transition: width .2s; }
    .tabs { max-width: 1280px; margin: 0 auto; display: flex; gap: 6px; overflow-x: auto; padding: 4px 16px 10px; scrollbar-width: none; }
    .tabs::-webkit-scrollbar { display: none; }
    .tab { flex: none; border: 1px solid var(--line); background: var(--surface); color: var(--text); border-radius: 999px; padding: 7px 14px; font-size: 14px; font-weight: 500; cursor: pointer; min-height: 36px; }
    .tab.active { background: var(--text); color: var(--bg); border-color: var(--text); }
    .tab-n { opacity: .6; margin-left: 4px; font-variant-numeric: tabular-nums; }

    .content { max-width: 1280px; margin: 0 auto; padding: 16px 16px 110px; }
    .intro { color: var(--muted); font-size: 14px; margin: 0 0 16px; line-height: 1.5; }
    .inline-heart { display: inline-block; width: 15px; height: 15px; vertical-align: -2px; color: var(--heart); fill: var(--heart); stroke: none; }
    .empty { text-align: center; color: var(--muted); padding: 48px 16px; }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    @media (min-width: 768px) { .grid { grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 14px; } }
    .tile { position: relative; margin: 0; border-radius: 12px; overflow: hidden; background: var(--line); outline: 3px solid transparent; outline-offset: -3px; transition: outline-color .15s; }
    .tile.selected { outline-color: var(--heart); }
    .tile-img { display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 0; background: none; cursor: zoom-in; }
    .tile-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .tile figcaption { position: absolute; left: 0; right: 0; bottom: 0; padding: 18px 8px 6px; font-size: 11px; color: #fff; background: linear-gradient(transparent, rgba(0,0,0,.55)); pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 48px; }
    .heart { position: absolute; right: 6px; bottom: 6px; width: 40px; height: 40px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer;
      background: rgba(0,0,0,.4); color: #fff; backdrop-filter: blur(4px); transition: transform .12s; }
    .heart:active { transform: scale(.88); }
    .heart.on { background: #fff; color: var(--heart); }
    .heart.on svg { fill: var(--heart); }
    .heart:disabled { cursor: default; }
    .comment-dot { position: absolute; top: 6px; right: 6px; width: 26px; height: 26px; border-radius: 50%; background: rgba(0,0,0,.45); color: #fff; display: grid; place-items: center; }
    .comment-dot svg { width: 14px; height: 14px; }

    .bottombar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); box-shadow: 0 -6px 20px rgba(0,0,0,.06); }
    .bottom-count { font-weight: 600; font-variant-numeric: tabular-nums; }

    .lightbox { position: fixed; inset: 0; z-index: 50; background: #0b0908; color: #fff; display: flex; flex-direction: column; }
    .lb-top { display: flex; align-items: center; gap: 12px; padding: 10px 12px; }
    .lb-name { flex: 1; min-width: 0; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lb-pos { font-size: 13px; opacity: .7; font-variant-numeric: tabular-nums; }
    .lb-icon { width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(255,255,255,.1); color: #fff; display: grid; place-items: center; cursor: pointer; }
    .lb-stage { flex: 1; min-height: 0; position: relative; display: flex; align-items: center; justify-content: center; padding: 0 8px; }
    .lb-stage img { max-width: 100%; max-height: 100%; object-fit: contain; user-select: none; }
    .lb-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(255,255,255,.12); color: #fff; display: grid; place-items: center; cursor: pointer; }
    .lb-nav:disabled { opacity: .25; cursor: default; }
    .lb-nav.prev { left: 10px; } .lb-nav.next { right: 10px; }
    @media (max-width: 600px) { .lb-nav { display: none; } }
    .lb-bottom { padding: 12px 16px calc(14px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 10px; align-items: center; }
    .lb-select { display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; padding: 12px 26px; font-size: 16px; font-weight: 600; cursor: pointer; background: rgba(255,255,255,.14); color: #fff; min-height: 48px; }
    .lb-select.on { background: #fff; color: #e11d48; }
    .lb-select.on svg { fill: #e11d48; }
    .lb-select:disabled { cursor: default; }
    .note-row { display: flex; gap: 8px; width: 100%; max-width: 560px; }
    .note-input { flex: 1; min-width: 0; border: 1px solid rgba(255,255,255,.2); background: rgba(255,255,255,.08); color: #fff; border-radius: 12px; padding: 10px 12px; font-size: 15px; }
    .note-row .cs-btn-ghost { color: #fff; border-color: rgba(255,255,255,.25); white-space: nowrap; }
    .lb-note { margin: 0; font-size: 14px; opacity: .8; }

    .modal-backdrop { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.5); display: grid; place-items: center; padding: 16px; }
    .modal-actions { display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }

    .cs-toast { position: fixed; left: 50%; top: calc(14px + env(safe-area-inset-top)); transform: translateX(-50%); z-index: 70; background: var(--text); color: var(--bg);
      padding: 10px 16px; border-radius: 12px; font-size: 14px; max-width: calc(100% - 32px); box-shadow: 0 8px 24px rgba(0,0,0,.2); }
  `]
})
export class ClientSelectionComponent implements OnInit {
  readonly Math = Math;
  readonly SELECTED = SELECTED;

  key = '';
  pin = '';
  noteDraft = '';

  view = signal<'loading' | 'invalid' | 'code' | 'gallery'>('loading');
  info = signal<SelectionPublicInfo | null>(null);
  gallery = signal<ClientGallery | null>(null);
  error = signal<string | null>(null);
  busy = signal(false);
  tab = signal<string>(ALL);
  pending = signal<Set<number>>(new Set());
  lightboxIndex = signal<number | null>(null);
  confirmSubmit = signal(false);
  toast = signal<string | null>(null);

  private token: string | null = null;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private touchX: number | null = null;

  submitted = computed(() => this.gallery()?.status === 'SUBMITTED');
  atLimit = computed(() => {
    const g = this.gallery();
    return !!g?.maxSelection && g.selectedCount >= g.maxSelection;
  });

  tabs = computed<Tab[]>(() => {
    const g = this.gallery();
    if (!g) return [];
    const tabs: Tab[] = [{ id: ALL, label: 'All' }];
    g.folders.forEach(f => tabs.push({ id: f, label: f }));
    if (g.folders.length && g.photos.some(p => !p.folder)) tabs.push({ id: UNSORTED, label: 'Other' });
    tabs.push({ id: SELECTED, label: 'Selected' });
    return tabs;
  });

  visible = computed<ClientPhoto[]>(() => this.filter(this.tab()));

  current = computed<ClientPhoto | null>(() => {
    const i = this.lightboxIndex();
    return i === null ? null : this.visible()[i] ?? null;
  });

  constructor(private route: ActivatedRoute, private api: ClientSelectionService) {}

  ngOnInit(): void {
    this.key = this.route.snapshot.paramMap.get('key') ?? '';
    this.token = this.api.getToken(this.key);
    if (this.token) {
      this.loadGallery(true);
    } else {
      this.loadInfo();
    }
  }

  onlyDigits(v: string): string { return (v || '').replace(/\D/g, '').slice(0, 6); }

  tabCount(id: string): number { return this.filter(id).length; }

  private filter(id: string): ClientPhoto[] {
    const photos = this.gallery()?.photos ?? [];
    if (id === ALL) return photos;
    if (id === SELECTED) return photos.filter(p => p.selected);
    if (id === UNSORTED) return photos.filter(p => !p.folder);
    return photos.filter(p => p.folder === id);
  }

  private loadInfo(): void {
    this.view.set('loading');
    this.api.info(this.key).subscribe({
      next: info => { this.info.set(info); this.view.set('code'); },
      error: () => this.view.set('invalid')
    });
  }

  private loadGallery(fallbackToCode: boolean): void {
    this.api.gallery(this.key, this.token!).subscribe({
      next: g => { this.gallery.set(g); this.view.set('gallery'); },
      error: (e: HttpErrorResponse) => {
        if (e.status === 404) { this.view.set('invalid'); return; }
        // Expired/revoked token or selection closed: back to the code screen.
        this.api.clearToken(this.key);
        this.token = null;
        if (e.status !== 403) this.error.set(msg(e));
        if (fallbackToCode) this.loadInfo();
      }
    });
  }

  verify(): void {
    if (this.pin.length !== 6) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.verify(this.key, this.pin).subscribe({
      next: token => {
        this.token = token;
        this.api.setToken(this.key, token);
        this.busy.set(false);
        this.loadGallery(false);
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        if (e.status === 404) { this.view.set('invalid'); return; }
        this.error.set(msg(e));
      }
    });
  }

  toggle(p: ClientPhoto): void {
    const g = this.gallery();
    if (!g || this.submitted() || this.pending().has(p.id)) return;
    const want = !p.selected;
    if (want && this.atLimit()) {
      this.showToast(`You can select up to ${g.maxSelection} photos. Unselect one to choose another.`);
      return;
    }
    // Optimistic update; rolled back if the server refuses.
    this.patchPhoto(p.id, { selected: want }, want ? 1 : -1);
    this.setPending(p.id, true);
    this.api.toggle(this.key, this.token!, p.id, want).subscribe({
      next: res => {
        this.setPending(p.id, false);
        this.gallery.update(cur => cur && ({ ...cur, selectedCount: res.selectedCount }));
      },
      error: (e: HttpErrorResponse) => {
        this.setPending(p.id, false);
        this.patchPhoto(p.id, { selected: !want }, want ? -1 : 1);
        this.handleActionError(e);
      }
    });
  }

  saveNote(p: ClientPhoto): void {
    const text = (this.noteDraft || '').trim();
    if (text === (p.comment || '')) return;
    this.api.comment(this.key, this.token!, p.id, text).subscribe({
      next: () => { this.patchPhoto(p.id, { comment: text || null }, 0); this.showToast(text ? 'Note saved' : 'Note removed'); },
      error: (e: HttpErrorResponse) => this.handleActionError(e)
    });
  }

  submit(): void {
    this.busy.set(true);
    this.api.submit(this.key, this.token!).subscribe({
      next: g => {
        this.busy.set(false);
        this.confirmSubmit.set(false);
        this.gallery.set(g);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (e: HttpErrorResponse) => { this.busy.set(false); this.confirmSubmit.set(false); this.handleActionError(e); }
    });
  }

  // - Lightbox -

  openLightbox(i: number): void {
    this.lightboxIndex.set(i);
    this.noteDraft = this.visible()[i]?.comment ?? '';
  }

  closeLightbox(): void { this.lightboxIndex.set(null); }

  step(delta: number): void {
    const i = this.lightboxIndex();
    if (i === null) return;
    const next = i + delta;
    if (next < 0 || next >= this.visible().length) return;
    this.openLightbox(next);
  }

  touchStart(e: TouchEvent): void { this.touchX = e.changedTouches[0]?.clientX ?? null; }

  touchEnd(e: TouchEvent): void {
    if (this.touchX === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? this.touchX) - this.touchX;
    this.touchX = null;
    if (Math.abs(dx) > 50) this.step(dx < 0 ? 1 : -1);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (this.lightboxIndex() === null) {
      if (e.key === 'Escape') this.confirmSubmit.set(false);
      return;
    }
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.key === 'Escape') this.closeLightbox();
    else if (e.key === 'ArrowRight') this.step(1);
    else if (e.key === 'ArrowLeft') this.step(-1);
  }

  // - Helpers -

  private patchPhoto(id: number, patch: Partial<ClientPhoto>, countDelta: number): void {
    this.gallery.update(g => g && ({
      ...g,
      selectedCount: Math.max(0, g.selectedCount + countDelta),
      photos: g.photos.map(p => p.id === id ? { ...p, ...patch } : p)
    }));
  }

  private setPending(id: number, on: boolean): void {
    this.pending.update(s => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n; });
  }

  /** Token revoked (studio issued a new code) → code screen; locked/closed → reload to show state. */
  private handleActionError(e: HttpErrorResponse): void {
    if (e.status === 403) {
      this.api.clearToken(this.key);
      this.token = null;
      this.lightboxIndex.set(null);
      this.error.set('Your session has ended. Please enter the access code again.');
      this.loadInfo();
      return;
    }
    this.showToast(msg(e));
    if (e.status === 400 && this.token) this.loadGallery(true);
  }

  private showToast(text: string): void {
    this.toast.set(text);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
  }
}

function msg(e: HttpErrorResponse): string {
  if (e.status === 0) return 'No internet connection. Please check your network and try again.';
  return e.error?.message || 'Something went wrong. Please try again.';
}
