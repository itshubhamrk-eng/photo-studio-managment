import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { EventType } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-package-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, HumanizePipe],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ isEdit ? 'Edit Package' : 'New Package' }}</h1>
          <p class="page-subtitle">{{ isEdit ? 'Update package details' : 'Add a new photography package' }}</p>
        </div>
        <a routerLink="/packages" class="btn-ghost">
          <mat-icon>arrow_back</mat-icon> Back
        </a>
      </div>

      <div class="card animate-fade-up" style="padding:var(--card-pad);max-width:700px;margin:0 auto">
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="form-row">
            <div class="form-group">
              <label>Package Name *</label>
              <input class="form-control" formControlName="name" placeholder="e.g. Premium Wedding">
            </div>
            <div class="form-group">
              <label>Event Type</label>
              <select class="form-control" formControlName="eventType">
                <option [ngValue]="null">Any</option>
                @for (t of eventTypes; track t) {
                  <option [ngValue]="t">{{ t | humanize }}</option>
                }
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Price (₹) *</label>
              <div class="amt-field">
                <span class="amt-prefix">₹</span>
                <input class="form-control" style="padding-left:28px" formControlName="price" type="number" min="0">
              </div>
            </div>
            <div class="form-group">
              <label>Suggested Advance (₹)</label>
              <div class="amt-field">
                <span class="amt-prefix">₹</span>
                <input class="form-control" style="padding-left:28px" formControlName="advanceAmount" type="number" min="0">
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Duration</label>
              <input class="form-control" formControlName="durationLabel" placeholder="e.g. Full Day, 8 Hours">
            </div>
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" formControlName="active">
                <option [ngValue]="true">Active</option>
                <option [ngValue]="false">Inactive</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Deliverables</label>
            <textarea class="form-control" formControlName="deliverables" rows="3"
              placeholder="e.g. 500 edited photos, 1 premium album, USB delivery"></textarea>
          </div>

          <div class="form-group">
            <label>Description</label>
            <textarea class="form-control" formControlName="description" rows="3" placeholder="Notes about this package..."></textarea>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="router.navigate(['/packages'])">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || loading">
              {{ isEdit ? 'Update' : 'Create' }} Package
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: var(--sp-3); }
    .amt-field { position: relative; }
    .amt-prefix {
      position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
      color: var(--c-text-2); font-weight: 600; font-size: 13px; pointer-events: none;
    }
  `]
})
export class PackageFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  loading = false;
  packageId?: number;

  eventTypes: EventType[] = ['WEDDING', 'ENGAGEMENT', 'PRE_WEDDING', 'BIRTHDAY', 'MATERNITY', 'CORPORATE', 'PORTRAIT', 'OTHER'];

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    public router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.packageId = this.route.snapshot.params['id'];
    this.isEdit = !!this.packageId;

    this.form = this.fb.group({
      name: ['', Validators.required],
      eventType: [null],
      price: [null, [Validators.required, Validators.min(0)]],
      advanceAmount: [null],
      durationLabel: [''],
      deliverables: [''],
      description: [''],
      active: [true]
    });

    if (this.isEdit) {
      this.api.getPackage(this.packageId!).subscribe(p => this.form.patchValue(p));
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const action = this.isEdit
      ? this.api.updatePackage(this.packageId!, this.form.value)
      : this.api.createPackage(this.form.value);

    action.subscribe({
      next: () => {
        this.toastr.success(`Package ${this.isEdit ? 'updated' : 'created'} successfully`);
        this.router.navigate(['/packages']);
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
