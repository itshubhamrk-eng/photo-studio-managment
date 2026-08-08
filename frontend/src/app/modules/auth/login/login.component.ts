import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="login-page">

      <!-- Left visual panel -->
      <div class="visual-panel">
        <div class="visual-bg"></div>
        <div class="visual-orbs">
          <div class="orb orb-1"></div>
          <div class="orb orb-2"></div>
          <div class="orb orb-3"></div>
        </div>
        <div class="visual-grid"></div>

        <div class="visual-content">
          <div class="brand-mark">
            <mat-icon>photo_camera</mat-icon>
          </div>
          <h1 class="visual-headline">
            Capture every<br>
            <span class="headline-accent">moment.</span>
          </h1>
          <p class="visual-desc">
            The premium photography studio management platform for modern creative professionals and agencies.
          </p>

          <div class="visual-stats">
            @for (s of stats; track s.label) {
              <div class="vs-item">
                <div class="vs-num">{{ s.value }}</div>
                <div class="vs-label">{{ s.label }}</div>
              </div>
            }
          </div>
        </div>

        <!-- Floating notification cards -->
        <div class="float-card float-1 glass-sm animate-float">
          <div class="fc-icon" style="background:rgba(16,185,129,0.2)">
            <mat-icon style="color:#10b981">check_circle</mat-icon>
          </div>
          <div>
            <div class="fc-title">Wedding booked</div>
            <div class="fc-sub">Ravi & Priya · Jun 15</div>
          </div>
        </div>

        <div class="float-card float-2 glass-sm" style="animation: float-slow 4s ease-in-out infinite 0.8s">
          <div class="fc-icon" style="background:rgba(99,102,241,0.2)">
            <mat-icon style="color:#818cf8">photo</mat-icon>
          </div>
          <div>
            <div class="fc-title">Photos uploaded</div>
            <div class="fc-sub">248 files · RAW + Edited</div>
          </div>
        </div>

        <div class="float-card float-3 glass-sm" style="animation: float 3.5s ease-in-out infinite 1.5s">
          <div class="fc-icon" style="background:rgba(245,158,11,0.2)">
            <mat-icon style="color:#f59e0b">payments</mat-icon>
          </div>
          <div>
            <div class="fc-title">Payment received</div>
            <div class="fc-sub">₹45,000 · Advance</div>
          </div>
        </div>
      </div>

      <!-- Right form panel -->
      <div class="form-panel">
        <div class="form-scroll">
          <div class="form-wrap animate-blur-in">

            <!-- Form logo + header -->
            <div class="form-header">
              <div class="form-brand">
                <mat-icon>photo_camera</mat-icon>
              </div>
              <h2 class="form-title">Welcome back</h2>
              <p class="form-subtitle">Sign in to your Studio Pro account</p>
            </div>

            <!-- Form -->
            <form [formGroup]="form" (ngSubmit)="submit()">

              <div class="field-group" [class.has-error]="form.get('username')?.invalid && form.get('username')?.touched">
                <label class="field-label">Username or Email</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">person_outline</mat-icon>
                  <input class="field-input" formControlName="username"
                    placeholder="Enter your username" autocomplete="username">
                </div>
                @if (form.get('username')?.hasError('required') && form.get('username')?.touched) {
                  <span class="field-error">Username is required</span>
                }
              </div>

              <div class="field-group" style="margin-top:16px"
                [class.has-error]="form.get('password')?.invalid && form.get('password')?.touched">
                <label class="field-label">
                  Password
                  <a routerLink="/auth/forgot-password" class="forgot-link">Forgot password?</a>
                </label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">lock_outline</mat-icon>
                  <input class="field-input" [type]="showPwd ? 'text' : 'password'"
                    formControlName="password" placeholder="Enter your password"
                    autocomplete="current-password">
                  <button type="button" class="eye-btn" (click)="showPwd = !showPwd">
                    <mat-icon>{{ showPwd ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </div>
                @if (form.get('password')?.hasError('required') && form.get('password')?.touched) {
                  <span class="field-error">Password is required</span>
                }
              </div>

              <button type="submit" class="submit-btn" [disabled]="form.invalid || loading">
                @if (loading) {
                  <mat-progress-spinner diameter="18" mode="indeterminate" />
                  Signing in…
                } @else {
                  Sign in
                  <mat-icon>arrow_forward</mat-icon>
                }
              </button>

            </form>

            <div class="form-footer">
              <span>New to Studio Pro?</span>
              <a routerLink="/auth/register" class="footer-link">Create account</a>
            </div>

            <!-- Demo credentials -->
            <div class="demo-box">
              <div class="demo-label">
                <mat-icon>info</mat-icon> Demo credentials
              </div>
              <div class="cred-row" (click)="fillDemo('admin','admin@123')">
                <span class="cred-tag">Studio Admin</span>
                <code class="cred-val">admin / admin&#64;123</code>
                <mat-icon class="cred-copy">content_copy</mat-icon>
              </div>
              <div class="cred-row" (click)="fillDemo('sysadmin','sysadmin@123')">
                <span class="cred-tag" style="background:rgba(239,68,68,0.12);color:#ef4444">Sys Admin</span>
                <code class="cred-val">sysadmin / sysadmin&#64;123</code>
                <mat-icon class="cred-copy">content_copy</mat-icon>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
    }

    /* ── Visual Panel ───────────────────────────────────── */
    .visual-panel {
      flex: 1;
      position: relative; overflow: hidden;
      display: none;
      @media (min-width: 900px) { display: flex; align-items: center; justify-content: center; }
    }

    .visual-bg {
      position: absolute; inset: 0;
      background: linear-gradient(135deg, #0a0520 0%, #1a0e3a 35%, #0d1a40 70%, #080b20 100%);
    }

    .visual-orbs {
      position: absolute; inset: 0; overflow: hidden;
    }
    .orb {
      position: absolute; border-radius: 50%;
      filter: blur(80px);
      animation: float-slow 6s ease-in-out infinite;
    }
    .orb-1 { width: 400px; height: 400px; top: -100px; left: -100px; background: rgba(99,102,241,0.25); }
    .orb-2 { width: 350px; height: 350px; bottom: -80px; right: -80px; background: rgba(168,85,247,0.2); animation-delay: -2s; }
    .orb-3 { width: 250px; height: 250px; top: 40%; left: 40%; background: rgba(59,130,246,0.15); animation-delay: -4s; }

    .visual-grid {
      position: absolute; inset: 0;
      background-image: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
      background-size: 60px 60px;
    }

    .visual-content {
      position: relative; z-index: 2;
      padding: 48px; max-width: 500px;
      animation: slide-right 0.7s var(--ease) both 0.1s;
    }

    .brand-mark {
      width: 60px; height: 60px; border-radius: 18px;
      background: rgba(255,255,255,0.1);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.15);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 36px;
      box-shadow: 0 8px 32px rgba(99,102,241,0.3);
      mat-icon { font-size: 30px; color: white; width: 30px; height: 30px; }
    }

    .visual-headline {
      font-size: clamp(36px,4vw,56px); font-weight: 800;
      line-height: 1.1; color: rgba(255,255,255,0.9);
      margin-bottom: 18px; letter-spacing: -1px;
    }
    .headline-accent {
      background: linear-gradient(90deg, #818cf8 0%, #c084fc 50%, #f472b6 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .visual-desc {
      color: rgba(255,255,255,0.5); font-size: 15px; line-height: 1.75;
      margin-bottom: 44px; max-width: 360px;
    }

    .visual-stats { display: flex; gap: 40px; }
    .vs-num  { font-size: 30px; font-weight: 800; color: white; letter-spacing: -0.5px; }
    .vs-label{ font-size: 12px; color: rgba(255,255,255,0.45); font-weight: 500; margin-top: 3px; }

    /* Floating cards */
    .float-card {
      position: absolute; display: flex; align-items: center; gap: 10px;
      padding: 10px 16px;
      background: rgba(255,255,255,0.08) !important;
      border: 1px solid rgba(255,255,255,0.12) !important;
      color: white; box-shadow: none !important;
    }
    .fc-icon {
      width: 32px; height: 32px; border-radius: var(--r-md);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .fc-title { font-size: 13px; font-weight: 600; color: white; }
    .fc-sub   { font-size: 11px; color: rgba(255,255,255,0.55); margin-top: 1px; }

    .float-1 { top: 18%; right: 8%; border-radius: var(--r-xl) !important; }
    .float-2 { bottom: 22%; right: 5%; border-radius: var(--r-xl) !important; }
    .float-3 { top: 55%; left: 5%; border-radius: var(--r-xl) !important; display: none;
      @media (min-width: 1100px) { display: flex; }
    }

    /* ── Form Panel ─────────────────────────────────────── */
    .form-panel {
      width: 100%;
      background: var(--c-bg);
      display: flex; align-items: stretch;
      @media (min-width: 900px) { max-width: 480px; flex: none; }
    }

    .form-scroll {
      width: 100%; overflow-y: auto;
      display: flex; align-items: center; justify-content: center;
      padding: 32px 24px;
    }

    .form-wrap { width: 100%; max-width: 380px; }

    /* Form header */
    .form-header { text-align: center; margin-bottom: 32px; }
    .form-brand {
      width: 54px; height: 54px; border-radius: 15px;
      background: var(--grad-brand); margin: 0 auto 20px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: var(--shadow-brand);
      mat-icon { font-size: 28px; color: white; width: 28px; height: 28px; }
    }
    .form-title    { font-size: 26px; font-weight: 800; color: var(--c-text); letter-spacing: -0.5px; margin-bottom: 8px; }
    .form-subtitle { font-size: 14px; color: var(--c-text-2); }

    /* Field */
    .field-group { display: flex; flex-direction: column; gap: 6px; }
    .field-label {
      font-size: 13px; font-weight: 600; color: var(--c-text);
      display: flex; justify-content: space-between; align-items: center;
    }
    .forgot-link { font-size: 12px; color: var(--brand); font-weight: 500; text-decoration: none; &:hover { text-decoration: underline; } }
    .field-wrap { position: relative; }
    .field-icon {
      position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
      font-size: 18px; width: 18px; height: 18px; color: var(--c-text-3);
    }
    .eye-btn {
      position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer; color: var(--c-text-3);
      padding: 4px; display: flex; align-items: center;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .field-input {
      width: 100%; padding: 12px 42px;
      background: var(--c-surface); border: 1.5px solid var(--c-border);
      border-radius: var(--r-md); font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14px; color: var(--c-text); outline: none;
      transition: all var(--t-fast);
      &::placeholder { color: var(--c-text-3); }
      &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(99,102,241,0.12); background: var(--c-surface); }
    }
    .has-error .field-input { border-color: var(--danger) !important; box-shadow: 0 0 0 3px rgba(239,68,68,0.1) !important; }
    .field-error { font-size: 11px; color: var(--danger); font-weight: 500; }

    /* Submit */
    .submit-btn {
      width: 100%; margin-top: 20px;
      padding: 13px 20px;
      background: var(--grad-brand); color: white;
      border: none; border-radius: var(--r-md);
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14px; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      box-shadow: var(--shadow-brand); transition: all var(--t-base);
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &:hover  { box-shadow: 0 12px 32px rgba(99,102,241,0.4); transform: translateY(-1px); }
      &:active { transform: scale(0.98); }
      &:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: var(--shadow-brand); }
    }

    /* Footer */
    .form-footer {
      text-align: center; margin-top: 20px;
      font-size: 13px; color: var(--c-text-2);
      display: flex; gap: 6px; justify-content: center; align-items: center;
    }
    .footer-link { color: var(--brand); font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }

    /* Demo box */
    .demo-box {
      margin-top: 24px; padding: 14px 16px;
      background: var(--c-surface-2); border-radius: var(--r-lg);
      border: 1px dashed var(--c-border-2);
    }
    .demo-label {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 700; color: var(--c-text-3);
      text-transform: uppercase; letter-spacing: 0.7px; margin-bottom: 10px;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .cred-row {
      display: flex; align-items: center; gap: 10px; cursor: pointer;
      padding: 6px 8px; border-radius: var(--r-md); transition: background var(--t-fast);
      &:hover { background: var(--c-surface-3); .cred-copy { opacity: 1; } }
    }
    .cred-tag {
      font-size: 10px; font-weight: 700; padding: 2px 8px;
      background: var(--brand-alpha); color: var(--brand);
      border-radius: var(--r-full);
    }
    .cred-val { font-size: 12px; font-weight: 600; color: var(--c-text-2); font-family: monospace; flex: 1; }
    .cred-copy { font-size: 14px; width: 14px; height: 14px; color: var(--c-text-3); opacity: 0; transition: opacity var(--t-fast); }
  `]
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  showPwd = false;

  stats = [
    { value: '2.4k+', label: 'Studios' },
    { value: '180k+', label: 'Events' },
    { value: '4.9★',  label: 'Rating' }
  ];

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.form = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  fillDemo(user: string, pwd: string) {
    this.form.patchValue({ username: user, password: pwd });
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.auth.login(this.form.value).subscribe({
      next: () => {
        this.toastr.success('Welcome back!', 'Signed in');
        const home = this.auth.isSystemAdmin() ? '/system-admin/dashboard' : '/dashboard';
        this.router.navigate([home]);
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
