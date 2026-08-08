import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ isEdit ? 'Edit Client' : 'New Client' }}</h1>
          <p class="page-subtitle">{{ isEdit ? 'Update client details' : 'Add a new client' }}</p>
        </div>
        <a routerLink="/clients" class="btn-ghost">
          <mat-icon>arrow_back</mat-icon> Back
        </a>
      </div>

      <div class="card animate-fade-up" style="padding:var(--card-pad);max-width:700px;margin:0 auto">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-row">
            <div class="form-group">
              <label>Full Name *</label>
              <input class="form-control" formControlName="name" placeholder="Client full name">
            </div>
            <div class="form-group">
              <label>Mobile *</label>
              <input class="form-control" formControlName="mobile" type="tel" placeholder="10-digit mobile">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Email</label>
              <input class="form-control" formControlName="email" type="email" placeholder="Email address">
            </div>
            <div class="form-group">
              <label>City</label>
              <input class="form-control" formControlName="city" placeholder="City">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>State</label>
              <input class="form-control" formControlName="state" placeholder="State">
            </div>
            <div class="form-group">
              <label>Pincode</label>
              <input class="form-control" formControlName="pincode" placeholder="Pincode">
            </div>
          </div>
          <div class="form-group">
            <label>Address</label>
            <textarea class="form-control" formControlName="address" rows="2" placeholder="Street address"></textarea>
          </div>
          <div class="form-group">
            <label>Notes</label>
            <textarea class="form-control" formControlName="notes" rows="3" placeholder="Notes about this client..."></textarea>
          </div>
          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="router.navigate(['/clients'])">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || loading">
              {{ isEdit ? 'Update' : 'Create' }} Client
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: var(--sp-3); }
  `]
})
export class ClientFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  loading = false;
  clientId?: number;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    public router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.clientId = this.route.snapshot.params['id'];
    this.isEdit = !!this.clientId;
    this.form = this.fb.group({
      name: ['', Validators.required],
      mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      email: ['', Validators.email],
      address: [''],
      city: [''],
      state: [''],
      pincode: [''],
      notes: ['']
    });

    if (this.isEdit) {
      this.api.getClient(this.clientId!).subscribe(c => this.form.patchValue(c));
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const action = this.isEdit
      ? this.api.updateClient(this.clientId!, this.form.value)
      : this.api.createClient(this.form.value);

    action.subscribe({
      next: () => {
        this.toastr.success(`Client ${this.isEdit ? 'updated' : 'created'} successfully`);
        this.router.navigate(['/clients']);
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
