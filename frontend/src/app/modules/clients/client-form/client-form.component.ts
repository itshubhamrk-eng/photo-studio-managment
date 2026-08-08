import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="page-header">
      <h1>{{ isEdit ? 'Edit Client' : 'New Client' }}</h1>
    </div>
    <mat-card style="max-width: 700px">
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Full Name *</mat-label>
              <input matInput formControlName="name">
              @if (form.get('name')?.hasError('required') && form.get('name')?.touched) {
                <mat-error>Name is required</mat-error>
              }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Mobile *</mat-label>
              <input matInput formControlName="mobile" type="tel">
              @if (form.get('mobile')?.invalid && form.get('mobile')?.touched) {
                <mat-error>Valid 10-digit mobile required</mat-error>
              }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" type="email">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>City</mat-label>
              <input matInput formControlName="city">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>State</mat-label>
              <input matInput formControlName="state">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Pincode</mat-label>
              <input matInput formControlName="pincode">
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Address</mat-label>
            <textarea matInput formControlName="address" rows="2"></textarea>
          </mat-form-field>
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Notes</mat-label>
            <textarea matInput formControlName="notes" rows="3"></textarea>
          </mat-form-field>
          <div class="form-actions">
            <button mat-button type="button" (click)="router.navigate(['/clients'])">Cancel</button>
            <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || loading">
              {{ isEdit ? 'Update' : 'Create' }} Client
            </button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
    .full-width { width: 100%; }
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px; }
    @media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } }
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
