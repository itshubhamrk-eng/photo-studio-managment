import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { SupportTicketService } from '../../../core/services/support-ticket.service';
import { CATEGORY_LABELS, TicketCategory, TicketPriority } from '../../../shared/models/ticket.models';

@Component({
  selector: 'app-create-ticket',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="create-wrap">
      <div class="page-header">
        <a routerLink="/support-center" class="back-btn">
          <mat-icon>arrow_back</mat-icon> Back to Support Center
        </a>
      </div>

      <div class="form-card card">
        <div class="card-header">
          <div class="card-icon"><mat-icon>confirmation_number</mat-icon></div>
          <div>
            <h2 class="card-title">Create Support Ticket</h2>
            <p class="card-sub">Describe your issue and we'll get back to you shortly</p>
          </div>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="ticket-form">

          <div class="form-row">
            <label class="form-label" for="create-ticket-subject">Subject <span class="req">*</span></label>
            <input id="create-ticket-subject" class="form-input" formControlName="subject"
              placeholder="Brief summary of the issue (e.g. Unable to upload photos)" />
            @if (f['subject'].invalid && f['subject'].touched) {
              <span class="err-msg">Subject is required (min 5 characters)</span>
            }
          </div>

          <div class="form-row-2">
            <div class="form-row">
              <label class="form-label" for="create-ticket-category">Category <span class="req">*</span></label>
              <select id="create-ticket-category" class="form-select" formControlName="category">
                <option value="" disabled>Select category</option>
                @for (cat of categories; track cat.value) {
                  <option [value]="cat.value">{{ cat.label }}</option>
                }
              </select>
              @if (f['category'].invalid && f['category'].touched) {
                <span class="err-msg">Category is required</span>
              }
            </div>
            <div class="form-row">
              <label class="form-label">Priority <span class="req">*</span></label>
              <div class="priority-grid">
                @for (p of priorities; track p.value) {
                  <label class="priority-opt" [class.selected]="form.value.priority === p.value"
                    [style.--p-color]="p.color">
                    <input type="radio" formControlName="priority" [value]="p.value" />
                    <span class="dot" [style.background]="p.color"></span>
                    {{ p.label }}
                  </label>
                }
              </div>
              @if (f['priority'].invalid && f['priority'].touched) {
                <span class="err-msg">Priority is required</span>
              }
            </div>
          </div>

          <div class="form-row">
            <label class="form-label" for="create-ticket-description">Description <span class="req">*</span></label>
            <textarea id="create-ticket-description" class="form-textarea" formControlName="description" rows="7"
              placeholder="Provide a detailed description of the issue. Include steps to reproduce, error messages, and screenshots info if applicable."></textarea>
            <div class="char-count">{{ form.value.description?.length || 0 }} / 5000</div>
            @if (f['description'].invalid && f['description'].touched) {
              <span class="err-msg">Description is required (min 20 characters)</span>
            }
          </div>

          <!-- Priority info -->
          <div class="priority-info">
            <mat-icon>info</mat-icon>
            <span>Set <strong>Critical</strong> only for complete service outages. We aim to respond within 1 hour for Critical, 4 hours for High priority tickets.</span>
          </div>

          <div class="form-actions">
            <a routerLink="/support-center" class="btn-secondary">Cancel</a>
            <button type="submit" class="btn-primary" [disabled]="submitting">
              @if (submitting) { <span class="spinner-sm"></span> Submitting... }
              @else { <mat-icon>send</mat-icon> Submit Ticket }
            </button>
          </div>

        </form>
      </div>
    </div>
  `,
  styles: [`
    .create-wrap { max-width:760px; margin:0 auto; padding:24px 16px; display:flex; flex-direction:column; gap:20px; }
    .page-header { display:flex; align-items:center; }
    .back-btn { display:flex; align-items:center; gap:6px; color:var(--c-text-2); font-size:14px; font-weight:600; text-decoration:none; transition:color var(--t-fast); &:hover { color:var(--brand-text); } mat-icon { font-size:18px; } }

    .form-card { padding:28px; }
    .card-header { display:flex; align-items:center; gap:14px; margin-bottom:28px; }
    .card-icon { width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg,#f59e0b,#f97316); display:flex; align-items:center; justify-content:center; box-shadow:0 4px 14px rgba(245,158,11,0.3); mat-icon { color:white; font-size:24px; } }
    .card-title { font-size:20px; font-weight:800; color:var(--c-text); margin:0; }
    .card-sub { font-size:13px; color:var(--c-text-3); margin:3px 0 0; }

    .ticket-form { display:flex; flex-direction:column; gap:20px; }
    .form-row { display:flex; flex-direction:column; gap:6px; }
    .form-row-2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
    .form-label { font-size:13px; font-weight:700; color:var(--c-text-2); }
    .req { color:var(--danger-text); }
    .form-input, .form-select, .form-textarea {
      background:var(--c-surface); border:1.5px solid var(--c-border);
      border-radius:10px; padding:10px 14px; font-size:14px; color:var(--c-text);
      font-family:'Plus Jakarta Sans',sans-serif; transition:border-color var(--t-fast); width:100%; box-sizing:border-box;
      &:focus { outline:none; border-color:var(--brand); }
    }
    .form-textarea { resize:vertical; min-height:140px; }
    .char-count { font-size:11px; color:var(--c-text-3); text-align:right; }
    .err-msg { font-size:12px; color:var(--danger-text); }

    .priority-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:8px; }
    .priority-opt {
      display:flex; align-items:center; gap:7px; padding:9px 12px;
      border:1.5px solid var(--c-border); border-radius:9px; cursor:pointer;
      font-size:13px; font-weight:600; color:var(--c-text-2); transition:all var(--t-fast);
      input { display:none; }
      .dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
      &:hover { border-color:var(--p-color, var(--brand)); }
      &.selected { border-color:var(--p-color, var(--brand)); background:color-mix(in srgb, var(--p-color, var(--brand)) 8%, transparent); color:var(--c-text); }
    }

    .priority-info { display:flex; align-items:flex-start; gap:8px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:10px; padding:12px 14px; font-size:13px; color:var(--c-text-2); mat-icon { font-size:18px; color:var(--brand-text); flex-shrink:0; margin-top:1px; } }

    .form-actions { display:flex; align-items:center; justify-content:flex-end; gap:12px; padding-top:8px; }

    @media (max-width: 600px) {
      .form-row-2 { grid-template-columns:1fr; }
      .priority-grid { grid-template-columns:repeat(2,1fr); }
    }
  `]
})
export class CreateTicketComponent {
  private readonly fb     = inject(FormBuilder);
  private readonly svc    = inject(SupportTicketService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  submitting = false;

  form: FormGroup = this.fb.group({
    subject:     ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]],
    category:    ['', Validators.required],
    priority:    ['MEDIUM', Validators.required],
    description: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(5000)]],
  });

  readonly categories = Object.entries(CATEGORY_LABELS)
    .map(([value, label]) => ({ value: value as TicketCategory, label }));

  readonly priorities: { value: TicketPriority; label: string; color: string }[] = [
    { value: 'LOW',      label: 'Low',      color: '#10b981' },
    { value: 'MEDIUM',   label: 'Medium',   color: '#f59e0b' },
    { value: 'HIGH',     label: 'High',     color: '#f97316' },
    { value: 'CRITICAL', label: 'Critical', color: '#ef4444' },
  ];

  get f() { return this.form.controls; }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.submitting = true;
    this.svc.create(this.form.value).subscribe({
      next: ticket => {
        this.toastr.success(`Ticket ${ticket.ticketNumber} created successfully`);
        this.router.navigate(['/support-center', ticket.id]);
      },
      error: () => {
        this.toastr.error('Failed to create ticket. Please try again.');
        this.submitting = false;
      }
    });
  }
}
