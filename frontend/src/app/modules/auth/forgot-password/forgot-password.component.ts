import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Both halves of a password reset: without a token it asks for the email,
 * with ?token= (the link in the email) it asks for the new password.
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule],
  template: `
    <div class="auth-page">
      <div class="auth-panel">
        <div class="form-wrap animate-blur-in">
          <a routerLink="/auth/login" class="back-link"><mat-icon>arrow_back</mat-icon> Back to sign in</a>
          <div class="form-header">
            <div class="form-brand"><mat-icon>lock_reset</mat-icon></div>
            <h1 class="form-title">{{ token ? 'Choose a new password' : 'Forgot password' }}</h1>
            @if (!done) {
              <p class="form-subtitle">{{ token ? 'Use at least 6 characters' : 'Enter your email and we will send you a reset link' }}</p>
            }
          </div>

          @if (done) {
            <div class="done">
              <mat-icon>{{ token ? 'check_circle' : 'mark_email_read' }}</mat-icon>
              <p>{{ token ? 'Your password has been changed.' : 'If an account uses this email, a reset link is on its way. Check your inbox and spam folder.' }}</p>
              @if (token) { <a routerLink="/auth/login" class="submit-btn">Sign in</a> }
            </div>
          } @else if (token) {
            <form [formGroup]="resetForm" (ngSubmit)="reset()">
              <div class="field-group">
                <label class="field-label" for="reset-password">New password</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">lock_outline</mat-icon>
                  <input id="reset-password" class="field-input" [type]="showPwd ? 'text' : 'password'" formControlName="password" autocomplete="new-password">
                  <button type="button" class="eye-btn" (click)="showPwd = !showPwd" aria-label="Show or hide password">
                    <mat-icon>{{ showPwd ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label" for="reset-confirm">Repeat new password</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">lock_outline</mat-icon>
                  <input id="reset-confirm" class="field-input" [type]="showPwd ? 'text' : 'password'" formControlName="confirm" autocomplete="new-password">
                </div>
                @if (resetForm.controls['confirm'].touched && !matches) { <span class="field-error">The two passwords are not the same</span> }
              </div>
              <button type="submit" class="submit-btn" [disabled]="resetForm.invalid || !matches || loading">{{ loading ? 'Saving…' : 'Change password' }}</button>
            </form>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <div class="field-group">
                <label class="field-label" for="forgot-email">Email</label>
                <div class="field-wrap">
                  <mat-icon class="field-icon">email</mat-icon>
                  <input id="forgot-email" class="field-input" type="email" formControlName="email" placeholder="your@email.com" autocomplete="email">
                </div>
                @if (form.controls['email'].touched && form.invalid) { <span class="field-error">Enter a valid email address</span> }
              </div>
              <button type="submit" class="submit-btn" [disabled]="form.invalid || loading">{{ loading ? 'Sending…' : 'Send reset link' }}</button>
            </form>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: var(--c-bg); padding: 24px;
    }
    .auth-panel { width: 100%; max-width: 420px; }
    .form-wrap { background: var(--c-surface); border: 1px solid var(--c-border); border-radius: var(--r-2xl); padding: 32px; box-shadow: var(--shadow-lg); }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--c-text-2); text-decoration: none; margin-bottom: 20px; transition: color var(--t-fast); mat-icon { font-size: 16px; width: 16px; height: 16px; } &:hover { color: var(--brand-text); } }
    .form-header { text-align: center; margin-bottom: 28px; }
    .form-brand { width: 52px; height: 52px; border-radius: 15px; background: var(--grad-brand); margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-brand); mat-icon { font-size: 26px; color: white; } }
    .form-title    { font-size: 24px; font-weight: 800; color: var(--c-text); margin-bottom: 6px; letter-spacing: -0.4px; }
    .form-subtitle { font-size: 14px; color: var(--c-text-2); }
    .field-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
    .field-label { font-size: 13px; font-weight: 600; color: var(--c-text); }
    .field-wrap { position: relative; }
    .field-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); font-size: 18px; width: 18px; height: 18px; color: var(--c-text-3); }
    .eye-btn { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--c-text-3); padding: 4px; display: flex; align-items: center; mat-icon { font-size: 18px; width: 18px; height: 18px; } }
    .field-input { width: 100%; padding: 11px 42px; background: var(--c-surface); border: 1.5px solid var(--c-border); border-radius: var(--r-md); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; color: var(--c-text); outline: none; transition: all var(--t-fast); &::placeholder { color: var(--c-text-3); } &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(99,102,241,0.12); } }
    .submit-btn { width: 100%; margin-top: 6px; padding: 13px 20px; background: var(--grad-brand); color: white; border: none; border-radius: var(--r-md); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: var(--shadow-brand); transition: all var(--t-base); mat-icon { font-size: 18px; } &:hover { box-shadow: 0 12px 32px rgba(99,102,241,0.4); transform: translateY(-1px); } &:disabled { opacity: 0.6; cursor: not-allowed; transform: none; } }
    .form-footer { text-align: center; margin-top: 18px; font-size: 13px; color: var(--c-text-2); display: flex; gap: 6px; justify-content: center; align-items: center; }
    .footer-link { color: var(--brand-text); font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }
    .done { text-align: center; color: var(--c-text-2); line-height: 1.6; mat-icon { font-size: 44px; width: 44px; height: 44px; color: var(--success-text); margin-bottom: 8px; } }
    .done .submit-btn { text-decoration: none; margin-top: 20px; }
    .field-error { font-size: 12px; color: var(--danger-text); }
  `]
})
export class ForgotPasswordComponent {
  readonly token: string | null;
  form: FormGroup;
  resetForm: FormGroup;
  loading = false;
  done = false;
  showPwd = false;

  constructor(fb: FormBuilder, route: ActivatedRoute, private auth: AuthService) {
    this.token = route.snapshot.queryParamMap.get('token');
    this.form = fb.group({ email: ['', [Validators.required, Validators.email]] });
    this.resetForm = fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm:  ['', Validators.required]
    });
  }

  get matches(): boolean {
    return this.resetForm.value.password === this.resetForm.value.confirm;
  }

  submit(): void {
    if (this.form.valid) this.send(this.auth.forgotPassword(this.form.value.email));
  }

  reset(): void {
    if (this.resetForm.valid && this.matches) this.send(this.auth.resetPassword(this.token!, this.resetForm.value.password));
  }

  private send(request: ReturnType<AuthService['forgotPassword']>): void {
    this.loading = true;
    request.subscribe({
      next: () => { this.done = true; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }
}
