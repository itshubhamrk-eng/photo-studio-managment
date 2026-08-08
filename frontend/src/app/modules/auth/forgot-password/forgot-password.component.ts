import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatCardModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="fp-wrapper">
      <mat-card class="fp-card">
        <mat-card-header>
          <mat-card-title>Reset Password</mat-card-title>
          <mat-card-subtitle>Enter your email to receive a reset link</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (!sent) {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Email Address</mat-label>
                <input matInput formControlName="email" type="email">
                <mat-icon matPrefix>email</mat-icon>
              </mat-form-field>
              <button mat-raised-button color="primary" type="submit"
                [disabled]="form.invalid || loading" class="submit-btn">
                Send Reset Link
              </button>
            </form>
          } @else {
            <div class="success-msg">
              <mat-icon class="success-icon">mark_email_read</mat-icon>
              <p>Password reset email sent! Check your inbox.</p>
            </div>
          }
        </mat-card-content>
        <mat-card-actions>
          <p class="back-link"><a routerLink="/auth/login">← Back to Login</a></p>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .fp-wrapper { width: 100%; max-width: 420px; }
    .fp-card { padding: 16px; border-radius: 16px !important; }
    .full-width { width: 100%; }
    .submit-btn { width: 100%; height: 48px; }
    .back-link { text-align: center; }
    .back-link a { color: #3f51b5; font-weight: 500; }
    .success-msg { text-align: center; padding: 24px 0; }
    .success-icon { font-size: 48px; width: 48px; height: 48px; color: #4caf50; }
  `]
})
export class ForgotPasswordComponent {
  form: FormGroup;
  loading = false;
  sent = false;

  constructor(private fb: FormBuilder, private auth: AuthService, private toastr: ToastrService) {
    this.form = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.auth.forgotPassword(this.form.value.email).subscribe({
      next: () => { this.sent = true; },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
