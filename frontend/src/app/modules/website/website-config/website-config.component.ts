import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { WebsiteService } from '../../../core/services/website.service';
import { WebsiteConfig } from '../../../shared/models/lead.models';

@Component({
  selector: 'app-website-config',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="website-wrap">

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#06b6d4,#3b82f6)">
            <mat-icon>language</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Studio Website</h1>
            <p class="page-sub">Configure your public website and inquiry form</p>
          </div>
        </div>
        <div class="header-actions">
          @if (config?.published && config?.slug) {
            <a [href]="'/studio/'+(config?.slug)" target="_blank" class="btn-secondary">
              <mat-icon>open_in_new</mat-icon> Preview Website
            </a>
          }
          <button class="btn-primary" (click)="save()" [disabled]="saving">
            {{ saving ? 'Saving…' : 'Save Changes' }}
          </button>
        </div>
      </div>

      @if (loading) {
        <div class="skeleton" style="height:500px;border-radius:var(--r-lg)"></div>
      } @else if (form) {

        <!-- Status Banner -->
        <div class="status-banner" [class.published]="form.published" [class.draft]="!form.published">
          <mat-icon>{{ form.published ? 'public' : 'public_off' }}</mat-icon>
          <div>
            <strong>{{ form.published ? 'Website is Live' : 'Website is Draft' }}</strong>
            <span>{{ form.published
              ? 'Your studio website is visible to the public at /studio/' + form.slug
              : 'Enable "Publish Website" below to make it visible to visitors' }}</span>
          </div>
          <label class="toggle-wrap" matTooltip="Toggle website visibility">
            <input type="checkbox" [(ngModel)]="form.published">
            <span class="toggle"></span>
          </label>
        </div>

        <div class="config-grid">

          <!-- Left: Basic Info -->
          <div class="config-left">
            <div class="card config-section">
              <h3 class="section-title"><mat-icon>store</mat-icon> Basic Information</h3>

              <div class="form-group">
                <label>Website URL Slug *</label>
                <div class="slug-wrap">
                  <span class="slug-prefix">/studio/</span>
                  <input class="form-control" [(ngModel)]="form.slug" placeholder="pk-clicks-photography"
                    pattern="[a-z0-9-]+" (input)="sanitizeSlug()">
                </div>
                <span class="field-hint">Use lowercase letters, numbers and hyphens</span>
              </div>

              <div class="form-group">
                <label>Tagline</label>
                <input class="form-control" [(ngModel)]="form.tagline"
                  placeholder="Capturing your most precious moments">
              </div>

              <div class="form-group">
                <label>About Your Studio</label>
                <textarea class="form-control" rows="5" [(ngModel)]="form.aboutText"
                  placeholder="Tell visitors about your studio, your style, and your experience..."></textarea>
              </div>

              <div class="form-group">
                <label>City</label>
                <input class="form-control" [(ngModel)]="form.city" placeholder="Mumbai">
              </div>

              <div class="form-group">
                <label>Services (comma-separated or description)</label>
                <textarea class="form-control" rows="3" [(ngModel)]="form.servicesText"
                  placeholder="Wedding Photography, Pre-Wedding Shoot, Birthday Photography..."></textarea>
              </div>
            </div>
          </div>

          <!-- Right: Social & Preview -->
          <div class="config-right">
            <div class="card config-section">
              <h3 class="section-title"><mat-icon>share</mat-icon> Social & Contact</h3>

              <div class="form-group">
                <label><mat-icon class="social-icon whatsapp">chat</mat-icon> WhatsApp Number</label>
                <input class="form-control" [(ngModel)]="form.whatsappNumber"
                  placeholder="10-digit mobile number">
              </div>

              <div class="form-group">
                <label><mat-icon class="social-icon insta">photo_camera</mat-icon> Instagram URL</label>
                <input class="form-control" [(ngModel)]="form.instagramUrl"
                  placeholder="https://instagram.com/yourstudio">
              </div>

              <div class="form-group">
                <label><mat-icon class="social-icon fb">thumb_up</mat-icon> Facebook URL</label>
                <input class="form-control" [(ngModel)]="form.facebookUrl"
                  placeholder="https://facebook.com/yourstudio">
              </div>

              <div class="form-group">
                <label><mat-icon class="social-icon yt">play_circle</mat-icon> YouTube URL</label>
                <input class="form-control" [(ngModel)]="form.youtubeUrl"
                  placeholder="https://youtube.com/@yourstudio">
              </div>
            </div>

            <!-- Inquiry Form Preview -->
            <div class="card config-section">
              <h3 class="section-title"><mat-icon>dynamic_form</mat-icon> Inquiry Form</h3>
              <p class="field-hint" style="margin-bottom:var(--sp-2)">
                The following fields are shown on your public inquiry form automatically.
              </p>
              <div class="form-fields-preview">
                @for (field of inquiryFields; track field) {
                  <div class="preview-field">
                    <mat-icon>check_circle</mat-icon>
                    <span>{{ field }}</span>
                  </div>
                }
              </div>
              <div class="submit-preview">
                <span class="submit-btn-preview">Request Quote</span>
              </div>
            </div>

            <!-- Share Link -->
            @if (form.published && form.slug) {
              <div class="card config-section share-section">
                <h3 class="section-title"><mat-icon>link</mat-icon> Share Your Website</h3>
                <div class="share-url-wrap">
                  <span class="share-url">/studio/{{ form.slug }}</span>
                  <button class="icon-btn" (click)="copyLink()" matTooltip="Copy link">
                    <mat-icon>{{ copied ? 'check' : 'content_copy' }}</mat-icon>
                  </button>
                </div>
                <p class="field-hint">Share this link with potential clients to let them book directly.</p>
              </div>
            }
          </div>
        </div>

        @if (saveSuccess) {
          <div class="success-toast">
            <mat-icon>check_circle</mat-icon> Website settings saved successfully!
          </div>
        }
      }

    </div>
  `,
  styles: [`
    .website-wrap { padding:var(--sp-4); max-width:1200px; margin:0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-2); }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }
    .header-actions { display:flex; gap:var(--sp-2); flex-wrap:wrap; }

    .status-banner { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--sp-3); border-radius:var(--r-lg); margin-bottom:var(--sp-4); border:1px solid; mat-icon { font-size:24px; flex-shrink:0; } strong { display:block; font-size:13px; font-weight:700; } span { font-size:12px; opacity:0.8; } }
    .status-banner.published { background:rgba(16,185,129,0.08); border-color:rgba(16,185,129,0.25); color:#10b981; }
    .status-banner.draft { background:rgba(100,116,139,0.08); border-color:rgba(100,116,139,0.25); color:var(--c-text-2); }
    .toggle-wrap { margin-left:auto; display:flex; align-items:center; cursor:pointer; input { display:none; } input:checked + .toggle { background:var(--brand); } input:checked + .toggle::after { transform:translateX(20px); } }
    .toggle { width:44px; height:24px; background:var(--c-border); border-radius:12px; position:relative; transition:background var(--t-fast); &::after { content:''; position:absolute; top:3px; left:3px; width:18px; height:18px; border-radius:50%; background:white; transition:transform var(--t-fast); } }

    .config-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .config-section { padding:var(--sp-4); }
    .config-left, .config-right { display:flex; flex-direction:column; gap:var(--sp-3); }
    .section-title { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); mat-icon { font-size:18px; color:var(--brand); } }

    .form-group { display:flex; flex-direction:column; gap:6px; margin-bottom:var(--sp-2); label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; display:flex; align-items:center; gap:4px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }
    textarea.form-control { resize:vertical; }
    .field-hint { font-size:11px; color:var(--c-text-3); }

    .slug-wrap { display:flex; align-items:center; border:1px solid var(--c-border); border-radius:var(--r-md); overflow:hidden; }
    .slug-prefix { padding:9px 10px; background:var(--c-surface-2); font-size:12px; color:var(--c-text-3); font-weight:600; white-space:nowrap; border-right:1px solid var(--c-border); }
    .slug-wrap .form-control { border:none; border-radius:0; }

    .social-icon { font-size:14px; width:14px; height:14px; }
    .social-icon.whatsapp { color:#25d366; }
    .social-icon.insta { color:#e1306c; }
    .social-icon.fb { color:#1877f2; }
    .social-icon.yt { color:#ff0000; }

    .form-fields-preview { display:flex; flex-direction:column; gap:6px; }
    .preview-field { display:flex; align-items:center; gap:6px; font-size:13px; color:var(--c-text-2); mat-icon { font-size:16px; color:var(--brand); } }
    .submit-preview { margin-top:var(--sp-2); }
    .submit-btn-preview { display:inline-block; padding:10px 24px; background:var(--grad-brand); color:white; border-radius:var(--r-full); font-size:13px; font-weight:700; }

    .share-section { background:rgba(99,102,241,0.04); border-color:rgba(99,102,241,0.15) !important; }
    .share-url-wrap { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2); background:var(--c-surface-2); border-radius:var(--r-md); border:1px solid var(--c-border); margin-bottom:6px; }
    .share-url { flex:1; font-size:13px; font-weight:600; color:var(--brand); word-break:break-all; }
    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; padding:4px; border-radius:var(--r-md); &:hover { background:var(--c-surface-2); color:var(--c-text); } }

    .success-toast { position:fixed; bottom:24px; right:24px; background:linear-gradient(135deg,#10b981,#059669); color:white; padding:12px 20px; border-radius:var(--r-lg); display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; box-shadow:0 8px 24px rgba(16,185,129,0.3); z-index:2000; animation:slideUp 0.3s ease; }
    @keyframes slideUp { from { transform:translateY(20px); opacity:0; } to { transform:translateY(0); opacity:1; } }

    @media (max-width: 768px) {
      .config-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class WebsiteConfigComponent implements OnInit {
  private svc = inject(WebsiteService);

  config: WebsiteConfig | null = null;
  form: Partial<WebsiteConfig> | null = null;
  loading = false;
  saving = false;
  saveSuccess = false;
  copied = false;

  inquiryFields = ['Name', 'Mobile Number', 'Email', 'Event Type', 'Event Date', 'Location', 'Budget', 'Message'];

  ngOnInit() {
    this.loading = true;
    this.svc.get().subscribe({
      next: cfg => {
        this.config = cfg;
        this.form = { ...cfg };
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  save() {
    if (!this.form) return;
    this.saving = true;
    this.svc.save(this.form).subscribe({
      next: cfg => {
        this.config = cfg;
        this.form = { ...cfg };
        this.saving = false;
        this.saveSuccess = true;
        setTimeout(() => this.saveSuccess = false, 3000);
      },
      error: () => { this.saving = false; }
    });
  }

  sanitizeSlug() {
    if (this.form?.slug != null) {
      this.form.slug = this.form.slug.toLowerCase().replace(/[^a-z0-9-]/g, '');
    }
  }

  copyLink() {
    const url = window.location.origin + '/studio/' + this.form?.slug;
    navigator.clipboard.writeText(url).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    });
  }
}
