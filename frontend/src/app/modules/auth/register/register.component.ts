import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FieldErrorComponent, CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="register-page">
      <div class="register-panel">
        <div class="form-wrap animate-blur-in">

          <a routerLink="/auth/login" class="back-link">
            <mat-icon>arrow_back</mat-icon> Back to sign in
          </a>
          <div class="form-header">
            <div class="form-brand">
              <mat-icon>person_add</mat-icon>
            </div>
            <h2 class="form-title">Create account</h2>
            <p class="form-subtitle">Join Studio Pro and manage your photography business</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()">

            <div class="fields-grid">
              <div class="field-group">
                <label class="field-label" for="register-full-name">Full Name *</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">badge</mat-icon>
                  <input id="register-full-name" class="field-input" formControlName="fullName" placeholder="Your full name">
                  <app-field-error [field]="form.get('fullName')" label="Full name" />
                </div>
              </div>

              <div class="field-group">
                <label class="field-label" for="register-username">Username *</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">person_outline</mat-icon>
                  <input id="register-username" class="field-input" formControlName="username" placeholder="Username" autocomplete="username">
                  <app-field-error [field]="form.get('username')" label="Username" />
                </div>
              </div>
            </div>

            <div class="field-group">
              <label class="field-label" for="register-email">Email *</label>
              <div class="field-wrap">
                <mat-icon class="field-icon">email</mat-icon>
                <input id="register-email" class="field-input" formControlName="email" type="email" placeholder="your@email.com">
                <app-field-error [field]="form.get('email')" label="Email" />
              </div>
            </div>

            <div class="field-group">
              <label class="field-label" for="register-phone">Phone</label>
              <div class="field-wrap">
                <mat-icon class="field-icon">phone</mat-icon>
                <input id="register-phone" class="field-input" formControlName="phone" type="tel" placeholder="+91 98765 43210">
              </div>
            </div>

            <div class="field-group">
              <label class="field-label" for="register-password">Password *</label>
              <div class="field-wrap">
                <mat-icon class="field-icon">lock_outline</mat-icon>
                <input id="register-password" class="field-input" [type]="showPwd ? 'text' : 'password'"
                  formControlName="password" placeholder="Min 6 characters">
                <button type="button" class="eye-btn" (click)="showPwd = !showPwd" aria-label="Show or hide password">
                  <mat-icon>{{ showPwd ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
                <app-field-error [field]="form.get('password')" label="Password" />
              </div>
            </div>

            <button type="submit" class="submit-btn" [disabled]="form.invalid || loading">
              @if (loading) {
                <mat-progress-spinner diameter="18" mode="indeterminate" />
                Creating account…
              } @else {
                Create Account
                <mat-icon>arrow_forward</mat-icon>
              }
            </button>

          </form>

          <div class="form-footer">
            <span>Already have an account?</span>
            <a routerLink="/auth/login" class="footer-link">Sign in</a>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .register-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: var(--c-bg); padding: 24px;
    }
    .register-panel { width: 100%; max-width: 480px; }
    .form-wrap { background: var(--c-surface); border: 1px solid var(--c-border); border-radius: var(--r-2xl); padding: 32px; box-shadow: var(--shadow-lg); }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--c-text-2); text-decoration: none; margin-bottom: 20px; transition: color var(--t-fast); mat-icon { font-size: 16px; width: 16px; height: 16px; } &:hover { color: var(--brand-text); } }
    .form-header { text-align: center; margin-bottom: 28px; }
    .form-brand { width: 52px; height: 52px; border-radius: 15px; background: var(--grad-brand); margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-brand); mat-icon { font-size: 26px; color: white; } }
    .form-title    { font-size: 24px; font-weight: 800; color: var(--c-text); margin-bottom: 6px; letter-spacing: -0.4px; }
    .form-subtitle { font-size: 14px; color: var(--c-text-2); }
    .fields-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; @media (max-width: 500px) { grid-template-columns: 1fr; } }
    .field-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
    .field-label { font-size: 13px; font-weight: 600; color: var(--c-text); }
    .field-wrap { position: relative; }
    .field-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 18px; width: 18px; height: 18px; color: var(--c-text-3); }
    .eye-btn { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--c-text-3); padding: 4px; display: flex; align-items: center; mat-icon { font-size: 18px; width: 18px; height: 18px; } }
    .field-input { width: 100%; padding: 11px 42px; background: var(--c-surface); border: 1.5px solid var(--c-border); border-radius: var(--r-md); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; color: var(--c-text); outline: none; transition: all var(--t-fast); &::placeholder { color: var(--c-text-3); } &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(99,102,241,0.12); } }
    .submit-btn { width: 100%; margin-top: 6px; padding: 13px 20px; background: var(--grad-brand); color: white; border: none; border-radius: var(--r-md); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: var(--shadow-brand); transition: all var(--t-base); mat-icon { font-size: 18px; } &:hover { box-shadow: 0 12px 32px rgba(99,102,241,0.4); transform: translateY(-1px); } &:disabled { opacity: 0.6; cursor: not-allowed; transform: none; } }
    .form-footer { text-align: center; margin-top: 18px; font-size: 13px; color: var(--c-text-2); display: flex; gap: 6px; justify-content: center; align-items: center; }
    .footer-link { color: var(--brand-text); font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }
  `]
})
export class RegisterComponent {
  form: FormGroup;
  loading = false;
  showPwd = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {
    this.form = this.fb.group({
      fullName: ['', Validators.required],
      username: ['', [Validators.required, Validators.minLength(3)]],
      email:    ['', [Validators.required, Validators.email]],
      phone:    [''],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.auth.register(this.form.value).subscribe({
      next: () => { this.toastr.success('Account created! Welcome to Studio Pro.'); this.router.navigate(['/dashboard']); },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
