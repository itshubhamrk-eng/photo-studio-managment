import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import {
  AssetCategory, AssetStatus, AssetCondition,
  ASSET_CATEGORY_LABELS, ASSET_STATUS_LABELS, ASSET_CONDITION_LABELS
} from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule
  ],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div>
          <button mat-icon-button routerLink="/assets" class="back-btn">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <h1 class="page-title">{{ isEdit ? 'Edit Asset' : 'Add New Asset' }}</h1>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" class="form-card">

        <!-- Basic Info -->
        <div class="form-section">
          <h2 class="form-section-title">Asset Information</h2>
          <div class="form-grid-2">

            <mat-form-field appearance="outline">
              <mat-label>Asset Name *</mat-label>
              <input matInput formControlName="assetName" placeholder="e.g. Sony A7 IV">
              @if (form.get('assetName')?.hasError('required') && form.get('assetName')?.touched) {
                <mat-error>Asset name is required</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Category *</mat-label>
              <mat-select formControlName="category">
                @for (cat of categories; track cat.value) {
                  <mat-option [value]="cat.value">{{ cat.label }}</mat-option>
                }
              </mat-select>
              @if (form.get('category')?.hasError('required') && form.get('category')?.touched) {
                <mat-error>Category is required</mat-error>
              }
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Brand</mat-label>
              <input matInput formControlName="brand" placeholder="e.g. Sony">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Model</mat-label>
              <input matInput formControlName="model" placeholder="e.g. ILCE-7M4">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Serial Number</mat-label>
              <input matInput formControlName="serialNumber">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Vendor / Supplier</mat-label>
              <input matInput formControlName="vendorName">
            </mat-form-field>

          </div>
        </div>

        <!-- Purchase Info -->
        <div class="form-section">
          <h2 class="form-section-title">Purchase Details</h2>
          <div class="form-grid-2">

            <mat-form-field appearance="outline">
              <mat-label>Purchase Date</mat-label>
              <input matInput [matDatepicker]="purchasePicker" formControlName="purchaseDate">
              <mat-datepicker-toggle matSuffix [for]="purchasePicker"></mat-datepicker-toggle>
              <mat-datepicker #purchasePicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Purchase Price (₹)</mat-label>
              <input matInput type="number" formControlName="purchasePrice" min="0">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Warranty Expiry Date</mat-label>
              <input matInput [matDatepicker]="warrantyPicker" formControlName="warrantyExpiryDate">
              <mat-datepicker-toggle matSuffix [for]="warrantyPicker"></mat-datepicker-toggle>
              <mat-datepicker #warrantyPicker></mat-datepicker>
            </mat-form-field>

          </div>
        </div>

        <!-- Status & Condition -->
        <div class="form-section">
          <h2 class="form-section-title">Status & Condition</h2>
          <div class="form-grid-2">

            <mat-form-field appearance="outline">
              <mat-label>Asset Status</mat-label>
              <mat-select formControlName="assetStatus">
                @for (st of statuses; track st.value) {
                  <mat-option [value]="st.value">{{ st.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Asset Condition</mat-label>
              <mat-select formControlName="assetCondition">
                @for (c of conditions; track c.value) {
                  <mat-option [value]="c.value">{{ c.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Remarks</mat-label>
              <textarea matInput formControlName="remarks" rows="3"></textarea>
            </mat-form-field>

          </div>
        </div>

        <!-- Form actions -->
        <div class="form-actions">
          <a routerLink="/assets" mat-stroked-button>Cancel</a>
          <button mat-flat-button color="primary" type="submit" [disabled]="loading || form.invalid">
            @if (loading) { <mat-icon class="spin">hourglass_empty</mat-icon> }
            {{ isEdit ? 'Update Asset' : 'Add Asset' }}
          </button>
        </div>

      </form>
    </div>
  `,
  styles: [`
    .page-container { padding:var(--sp-4); max-width:900px; margin:0 auto; }
    .page-header { display:flex; align-items:center; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .back-btn { margin-right:4px; }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .form-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:var(--sp-5); }
    .form-section { margin-bottom:var(--sp-5); }
    .form-section:last-of-type { margin-bottom:0; }
    .form-section-title { font-size:14px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); padding-bottom:var(--sp-2); border-bottom:1px solid var(--c-border); }
    .form-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .full-width { grid-column:1/-1; }
    .form-actions { display:flex; justify-content:flex-end; gap:var(--sp-2); margin-top:var(--sp-4); padding-top:var(--sp-4); border-top:1px solid var(--c-border); }
    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
    @media (max-width:600px) { .form-grid-2 { grid-template-columns:1fr; } }
  `]
})
export class AssetFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  loading = false;
  assetId?: number;

  categories  = Object.entries(ASSET_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
  statuses    = Object.entries(ASSET_STATUS_LABELS).map(([value, label]) => ({ value, label }));
  conditions  = Object.entries(ASSET_CONDITION_LABELS).map(([value, label]) => ({ value, label }));

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.form = this.fb.group({
      assetName:          ['', Validators.required],
      category:           [null, Validators.required],
      brand:              [''],
      model:              [''],
      serialNumber:       [''],
      vendorName:         [''],
      purchaseDate:       [null],
      purchasePrice:      [null],
      warrantyExpiryDate: [null],
      assetStatus:        ['AVAILABLE'],
      assetCondition:     ['GOOD'],
      remarks:            ['']
    });

    this.route.params.subscribe(params => {
      if (params['id']) {
        this.isEdit  = true;
        this.assetId = +params['id'];
        this.api.getAsset(this.assetId).subscribe(asset => {
          this.form.patchValue({
            ...asset,
            purchaseDate:       asset.purchaseDate ? new Date(asset.purchaseDate) : null,
            warrantyExpiryDate: asset.warrantyExpiryDate ? new Date(asset.warrantyExpiryDate) : null
          });
        });
      }
    });
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;

    const val = this.form.value;
    const payload = {
      ...val,
      purchaseDate:       val.purchaseDate ? this.formatDate(val.purchaseDate) : null,
      warrantyExpiryDate: val.warrantyExpiryDate ? this.formatDate(val.warrantyExpiryDate) : null
    };

    const req$ = this.isEdit
      ? this.api.updateAsset(this.assetId!, payload)
      : this.api.createAsset(payload);

    req$.subscribe({
      next: () => {
        this.toastr.success(this.isEdit ? 'Asset updated' : 'Asset added');
        this.router.navigate(['/assets']);
      },
      error: err => {
        this.toastr.error(err.error?.message || 'Failed to save asset');
        this.loading = false;
      }
    });
  }

  private formatDate(d: Date): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }
}
