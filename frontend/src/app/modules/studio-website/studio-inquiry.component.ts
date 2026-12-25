import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { WebsiteService } from '../../core/services/website.service';
import { PublicWebsite } from '../../shared/models/lead.models';

@Component({
  selector: 'app-studio-inquiry',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="inquiry-page" [class.dark-theme]="true">

      @if (loading) {
        <div class="loading-screen">
          <div class="loading-logo"><mat-icon>photo_camera</mat-icon></div>
          <p>Loading…</p>
        </div>
      } @else if (notFound) {
        <div class="notfound-screen">
          <mat-icon>photo_camera</mat-icon>
          <h2>Studio Not Found</h2>
          <p>The studio website you're looking for doesn't exist or is not published yet.</p>
        </div>
      } @else if (website) {

        <!-- Hero Section -->
        <header class="hero" [style.background-image]="website.heroImagePath ? 'url('+website.heroImagePath+')' : ''">
          <div class="hero-overlay">
            <div class="hero-content">
              @if (website.logoPath) {
                <img [src]="website.logoPath" class="studio-logo" [alt]="website.studioName">
              } @else {
                <div class="studio-icon"><mat-icon>photo_camera</mat-icon></div>
              }
              <h1 class="studio-name">{{ website.studioName }}</h1>
              @if (website.tagline) {
                <p class="studio-tagline">{{ website.tagline }}</p>
              }
              @if (website.city) {
                <span class="city-badge"><mat-icon>place</mat-icon>{{ website.city }}</span>
              }
              <div class="social-links">
                @if (website.whatsappNumber) {
                  <a [href]="'https://wa.me/91'+website.whatsappNumber" target="_blank" class="social-btn wa" aria-label="WhatsApp">
                    <mat-icon>chat</mat-icon>
                  </a>
                }
                @if (website.instagramUrl) {
                  <a [href]="website.instagramUrl" target="_blank" class="social-btn ig" aria-label="Instagram">
                    <mat-icon>photo_camera</mat-icon>
                  </a>
                }
                @if (website.facebookUrl) {
                  <a [href]="website.facebookUrl" target="_blank" class="social-btn fb" aria-label="Facebook">
                    <mat-icon>thumb_up</mat-icon>
                  </a>
                }
              </div>
            </div>
          </div>
        </header>

        <!-- Main Content -->
        <main class="main-content">
          <div class="content-wrap">

            <!-- About -->
            @if (website.aboutText) {
              <section class="about-section glass">
                <h2 class="section-heading">About Us</h2>
                <p class="about-text">{{ website.aboutText }}</p>
              </section>
            }

            <!-- Services -->
            @if (website.servicesText) {
              <section class="services-section">
                <h2 class="section-heading">Our Services</h2>
                <div class="services-grid">
                  @for (svc of parseServices(website.servicesText); track svc) {
                    <div class="service-card glass">
                      <mat-icon>photo_library</mat-icon>
                      <span>{{ svc }}</span>
                    </div>
                  }
                </div>
              </section>
            }

            <!-- Inquiry Form -->
            <section class="form-section">
              <div class="form-card glass">

                @if (!submitted) {
                  <div class="form-header">
                    <div class="form-icon"><mat-icon>send</mat-icon></div>
                    <div>
                      <h2 class="form-title">Request a Quote</h2>
                      <p class="form-sub">Fill in the form and {{ website.studioName }} will get back to you shortly.</p>
                    </div>
                  </div>

                  <div class="form-body">
                    <div class="field-row">
                      <div class="field-group">
                        <label for="studio-inquiry-your-name">Your Name *</label>
                        <input id="studio-inquiry-your-name" class="field-input" [(ngModel)]="form.name" placeholder="Full name">
                      </div>
                      <div class="field-group">
                        <label for="studio-inquiry-mobile-number">Mobile Number *</label>
                        <input id="studio-inquiry-mobile-number" class="field-input" [(ngModel)]="form.mobile" placeholder="10-digit number" maxlength="10">
                      </div>
                    </div>
                    <div class="field-group">
                      <label for="studio-inquiry-email-address">Email Address</label>
                      <input id="studio-inquiry-email-address" class="field-input" type="email" [(ngModel)]="form.email" placeholder="your@email.com">
                    </div>
                    <div class="field-row">
                      <div class="field-group">
                        <label for="studio-inquiry-event-type">Event Type</label>
                        <select id="studio-inquiry-event-type" class="field-input" [(ngModel)]="form.eventType">
                          <option value="">Select event type</option>
                          <option value="WEDDING">Wedding</option>
                          <option value="ENGAGEMENT">Engagement</option>
                          <option value="PRE_WEDDING">Pre-Wedding</option>
                          <option value="BIRTHDAY">Birthday</option>
                          <option value="MATERNITY">Maternity</option>
                          <option value="CORPORATE">Corporate</option>
                          <option value="PORTRAIT">Portrait</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                      <div class="field-group">
                        <label for="studio-inquiry-event-date">Event Date</label>
                        <input id="studio-inquiry-event-date" class="field-input" type="date" [(ngModel)]="form.eventDate">
                      </div>
                    </div>
                    <div class="field-row">
                      <div class="field-group">
                        <label for="studio-inquiry-location-venue">Location / Venue</label>
                        <input id="studio-inquiry-location-venue" class="field-input" [(ngModel)]="form.location" placeholder="City or venue name">
                      </div>
                      <div class="field-group">
                        <label for="studio-inquiry-budget">Budget (₹)</label>
                        <input id="studio-inquiry-budget" class="field-input" type="number" [(ngModel)]="form.budget" placeholder="Your approx. budget">
                      </div>
                    </div>
                    <div class="field-group">
                      <label for="studio-inquiry-message">Message</label>
                      <textarea id="studio-inquiry-message" class="field-input" rows="4" [(ngModel)]="form.message"
                        placeholder="Tell us about your event, any special requirements..."></textarea>
                    </div>

                    @if (error) {
                      <div class="error-msg"><mat-icon>error</mat-icon> {{ error }}</div>
                    }

                    <button class="submit-btn" (click)="submit()" [disabled]="submitting">
                      @if (submitting) { <span>Sending…</span> }
                      @else { <mat-icon>send</mat-icon> <span>Request Quote</span> }
                    </button>
                  </div>
                } @else {
                  <!-- Success State -->
                  <div class="success-state">
                    <div class="success-icon"><mat-icon>check_circle</mat-icon></div>
                    <h2>Thank You!</h2>
                    <p>Your inquiry has been submitted successfully.</p>
                    <p class="success-sub">{{ website.studioName }} will contact you at <strong>{{ form.mobile }}</strong> soon.</p>
                    @if (website.whatsappNumber) {
                      <a [href]="'https://wa.me/91'+website.whatsappNumber" target="_blank" class="wa-btn">
                        <mat-icon>chat</mat-icon> Chat on WhatsApp
                      </a>
                    }
                    <button class="submit-btn" style="margin-top:12px" (click)="reset()">
                      Submit Another Inquiry
                    </button>
                  </div>
                }
              </div>
            </section>

          </div>
        </main>

        <!-- Footer -->
        <footer class="site-footer">
          <p>{{ website.studioName }} · {{ website.city }}</p>
          @if (website.email) { <p>{{ website.email }}</p> }
          @if (website.mobile) { <p>{{ website.mobile }}</p> }
          <p class="powered">Powered by StudioPro</p>
        </footer>

      }
    </div>
  `,
  styles: [`
    :host { display:block; }
    .inquiry-page { min-height:100vh; background:#0a0a12; color:#f1f5f9; font-family:'Plus Jakarta Sans',sans-serif; }

    .loading-screen, .notfound-screen { display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; gap:16px; color:rgba(255,255,255,0.6); mat-icon { font-size:64px; width:64px; height:64px; opacity:0.4; } h2 { font-size:24px; font-weight:700; } p { font-size:14px; text-align:center; max-width:300px; } }
    .loading-logo { width:64px; height:64px; border-radius:16px; background:linear-gradient(135deg,#6366f1,#8b5cf6); display:flex; align-items:center; justify-content:center; mat-icon { font-size:32px; color:white; } }

    .hero { min-height:75vh; background:linear-gradient(135deg,#1e1b4b,#312e81,#1e3a5f); background-size:cover; background-position:center; position:relative; display:flex; align-items:center; justify-content:center; }
    .hero-overlay { position:absolute; inset:0; background:linear-gradient(to bottom,rgba(10,10,18,0.3),rgba(10,10,18,0.8)); display:flex; align-items:center; justify-content:center; }
    .hero-content { text-align:center; padding:var(--sp-4); max-width:640px; }
    .studio-logo { width:80px; height:80px; border-radius:20px; object-fit:cover; margin-bottom:16px; border:2px solid rgba(255,255,255,0.2); }
    .studio-icon { width:80px; height:80px; border-radius:20px; background:linear-gradient(135deg,#6366f1,#8b5cf6); display:flex; align-items:center; justify-content:center; margin:0 auto 16px; mat-icon { font-size:40px; color:white; } }
    .studio-name { font-size:42px; font-weight:900; color:white; margin:0 0 8px; letter-spacing:-1px; text-shadow:0 2px 20px rgba(0,0,0,0.5); }
    .studio-tagline { font-size:18px; color:rgba(255,255,255,0.8); margin:0 0 16px; font-weight:400; }
    .city-badge { display:inline-flex; align-items:center; gap:4px; padding:6px 16px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); border-radius:100px; font-size:13px; color:rgba(255,255,255,0.9); backdrop-filter:blur(8px); margin-bottom:16px; mat-icon { font-size:14px; } }
    .social-links { display:flex; gap:10px; justify-content:center; margin-top:16px; }
    .social-btn { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; text-decoration:none; transition:transform var(--t-fast); &:hover { transform:scale(1.1); } mat-icon { font-size:20px; color:white; } }
    .social-btn.wa { background:#25d366; }
    .social-btn.ig { background:linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888); }
    .social-btn.fb { background:#1877f2; }

    .main-content { max-width:860px; margin:0 auto; padding:var(--sp-6) var(--sp-4); }
    .content-wrap { display:flex; flex-direction:column; gap:48px; }
    .section-heading { font-size:28px; font-weight:800; color:white; margin:0 0 var(--sp-3); letter-spacing:-0.5px; }
    .glass { background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); border-radius:20px; backdrop-filter:blur(20px); }

    .about-section { padding:var(--sp-5); }
    .about-text { font-size:16px; line-height:1.8; color:rgba(255,255,255,0.75); margin:0; }

    .services-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:12px; }
    .service-card { display:flex; align-items:center; gap:10px; padding:14px 16px; mat-icon { color:#8b5cf6; font-size:20px; } span { font-size:13px; font-weight:600; color:rgba(255,255,255,0.9); } }

    .form-card { padding:var(--sp-5); }
    .form-header { display:flex; align-items:flex-start; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .form-icon { width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg,#6366f1,#8b5cf6); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:24px; color:white; } }
    .form-title { font-size:22px; font-weight:800; color:white; margin:0 0 4px; }
    .form-sub { font-size:13px; color:rgba(255,255,255,0.6); margin:0; }

    .form-body { display:flex; flex-direction:column; gap:var(--sp-3); }
    .field-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-2); }
    .field-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:rgba(255,255,255,0.6); text-transform:uppercase; letter-spacing:0.5px; } }
    .field-input { padding:12px 14px; border:1px solid rgba(255,255,255,0.12); border-radius:12px; background:rgba(255,255,255,0.06); color:white; font-size:14px; outline:none; width:100%; box-sizing:border-box; transition:border-color 0.2s; &::placeholder { color:rgba(255,255,255,0.3); } &:focus { border-color:#6366f1; background:rgba(99,102,241,0.08); } option { background:#1e1b4b; color:white; } }
    textarea.field-input { resize:vertical; }
    select.field-input { cursor:pointer; }

    .error-msg { display:flex; align-items:center; gap:6px; color:#f87171; font-size:13px; mat-icon { font-size:16px; } }
    .submit-btn { display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:16px; background:linear-gradient(135deg,#6366f1,#8b5cf6); color:white; border:none; border-radius:14px; font-size:15px; font-weight:700; cursor:pointer; transition:opacity 0.2s,transform 0.2s; mat-icon { font-size:20px; } &:hover:not(:disabled) { opacity:0.9; transform:translateY(-1px); } &:disabled { opacity:0.5; cursor:not-allowed; } }

    .success-state { display:flex; flex-direction:column; align-items:center; text-align:center; padding:var(--sp-4); gap:var(--sp-2); }
    .success-icon { width:80px; height:80px; border-radius:50%; background:linear-gradient(135deg,#10b981,#059669); display:flex; align-items:center; justify-content:center; margin-bottom:var(--sp-2); mat-icon { font-size:44px; color:white; } }
    .success-state h2 { font-size:28px; font-weight:800; color:white; margin:0; }
    .success-state p { font-size:15px; color:rgba(255,255,255,0.7); margin:0; }
    .success-sub { font-size:13px; }
    .wa-btn { display:inline-flex; align-items:center; gap:8px; padding:12px 24px; background:#25d366; color:white; border-radius:12px; text-decoration:none; font-weight:700; font-size:14px; margin-top:8px; &:hover { opacity:0.9; } mat-icon { font-size:20px; } }

    .site-footer { text-align:center; padding:var(--sp-4); border-top:1px solid rgba(255,255,255,0.06); color:rgba(255,255,255,0.65); font-size:12px; p { margin:4px 0; } }
    .powered { color:rgba(255,255,255,0.6); margin-top:12px !important; font-size:11px; }

    @media (max-width: 600px) {
      .studio-name { font-size:28px; }
      .field-row { grid-template-columns: 1fr; }
    }
  `]
})
export class StudioInquiryComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private svc   = inject(WebsiteService);

  website: PublicWebsite | null = null;
  loading = false;
  notFound = false;
  submitting = false;
  submitted = false;
  error = '';

  form: any = {};

  ngOnInit() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.loading = true;
    this.svc.getPublic(slug).subscribe({
      next: w => { this.website = w; this.loading = false; },
      error: () => { this.notFound = true; this.loading = false; }
    });
  }

  submit() {
    if (!this.form.name || !this.form.mobile) {
      this.error = 'Name and mobile number are required.';
      return;
    }
    if (!/^[6-9]\d{9}$/.test(this.form.mobile)) {
      this.error = 'Please enter a valid 10-digit mobile number.';
      return;
    }
    this.error = '';
    this.submitting = true;
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.svc.submitInquiry(slug, this.form).subscribe({
      next: () => { this.submitted = true; this.submitting = false; },
      error: (err) => {
        this.error = err?.error?.message ?? 'Something went wrong. Please try again.';
        this.submitting = false;
      }
    });
  }

  reset() {
    this.form = {};
    this.submitted = false;
  }

  parseServices(text: string): string[] {
    if (!text) return [];
    return text.split(/[,\n]/).map(s => s.trim()).filter(s => s.length > 0);
  }
}
