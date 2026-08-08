import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import {
  Asset, AssetMaintenance,
  SERVICE_TYPE_LABELS
} from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-maintenance',
  standalone: true,
  imports: [
    CommonModule, CurrencyPipe, DatePipe, ReactiveFormsModule, RouterLink,
    MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule, MatAutocompleteModule
  ],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Asset Maintenance</h1>
          <p class="page-subtitle">Track servicing, repairs, and upgrades</p>
        </div>
        <button mat-flat-button color="primary" (click)="showForm = !showForm">
          <mat-icon>{{ showForm ? 'close' : 'build_circle' }}</mat-icon>
          {{ showForm ? 'Cancel' : 'Log Maintenance' }}
        </button>
      </div>

      <!-- Log Form Panel -->
      @if (showForm) {
        <div class="log-panel">
          <h2 class="panel-title">Log Maintenance Record</h2>
          <form [formGroup]="form" (ngSubmit)="submit()" class="log-form">

            <mat-form-field appearance="outline">
              <mat-label>Asset *</mat-label>
              <input matInput [formControl]="assetSearchCtrl" [matAutocomplete]="assetAuto"
                     placeholder="Search asset…">
              <mat-autocomplete #assetAuto (optionSelected)="onAssetSelect($event.option.value)">
                @for (a of filteredAssets; track a.id) {
                  <mat-option [value]="a">
                    <strong>{{ a.assetCode }}</strong> · {{ a.assetName }}
                  </mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Service Date *</mat-label>
              <input matInput [matDatepicker]="datePicker" formControlName="serviceDate">
              <mat-datepicker-toggle matSuffix [for]="datePicker"></mat-datepicker-toggle>
              <mat-datepicker #datePicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Service Type *</mat-label>
              <mat-select formControlName="serviceType">
                @for (t of serviceTypes; track t.value) {
                  <mat-option [value]="t.value">{{ t.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Vendor / Service Center</mat-label>
              <input matInput formControlName="vendor">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Amount (₹)</mat-label>
              <input matInput type="number" formControlName="amount" min="0">
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-span">
              <mat-label>Notes</mat-label>
              <textarea matInput formControlName="notes" rows="2"></textarea>
            </mat-form-field>

            <div class="form-actions full-span">
              <button type="button" mat-stroked-button (click)="showForm = false">Cancel</button>
              <button type="submit" mat-flat-button color="primary"
                      [disabled]="saveLoading || form.invalid">
                @if (saveLoading) { <mat-icon class="spin">hourglass_empty</mat-icon> }
                Save Record
              </button>
            </div>

          </form>
        </div>
      }

      <!-- Records List -->
      @if (loading) {
        <div class="records-list">
          @for (s of skeletons; track $index) {
            <div class="record-row skeleton-card">
              <div class="skeleton-line" style="height:14px;width:60%;margin-bottom:8px"></div>
              <div class="skeleton-line" style="height:11px;width:40%"></div>
            </div>
          }
        </div>
      } @else if (records.length === 0) {
        <div class="empty-state">
          <mat-icon>build_circle</mat-icon>
          <h3>No maintenance records yet</h3>
          <p>Log your first service or repair to start tracking equipment maintenance.</p>
        </div>
      } @else {
        <div class="summary-bar">
          <div class="summary-chip">
            <mat-icon>build</mat-icon>
            <span>{{ records.length }} records</span>
          </div>
        </div>
        <div class="records-list">
          @for (r of records; track r.id) {
            <div class="record-row">
              <div class="record-icon" [class]="'type-' + r.serviceType.toLowerCase()">
                <mat-icon>{{ serviceIcon(r.serviceType) }}</mat-icon>
              </div>
              <div class="record-info">
                <div class="record-header">
                  <a [routerLink]="['/assets', r.assetId]" class="asset-link">
                    <span class="asset-code">{{ r.assetCode }}</span>
                    <span class="asset-name">{{ r.assetName }}</span>
                  </a>
                  <span class="service-type-badge" [class]="'type-badge-' + r.serviceType.toLowerCase()">
                    {{ serviceTypeLabel(r.serviceType) }}
                  </span>
                </div>
                <div class="record-meta">
                  {{ r.serviceDate | date:'mediumDate' }}
                  @if (r.vendor) { · <strong>{{ r.vendor }}</strong> }
                </div>
                @if (r.notes) { <div class="record-notes">{{ r.notes }}</div> }
              </div>
              <div class="record-right">
                @if (r.amount) {
                  <div class="record-amount">{{ r.amount | currency:'INR':'symbol':'1.0-0' }}</div>
                }
                <button mat-icon-button (click)="deleteRecord(r)" class="delete-btn">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>
      }

    </div>
  `,
  styles: [`
    .page-container { padding:var(--sp-4); max-width:900px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-3); }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 4px; }
    .page-subtitle { font-size:13px; color:var(--c-text-3); margin:0; }

    .log-panel { background:var(--c-surface); border:1px solid var(--brand); border-radius:var(--r-xl); padding:var(--sp-4); margin-bottom:var(--sp-4); }
    .panel-title { font-size:15px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); }
    .log-form { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .full-span { grid-column:1/-1; }
    .form-actions { display:flex; justify-content:flex-end; gap:var(--sp-2); }

    .summary-bar { display:flex; gap:var(--sp-3); margin-bottom:var(--sp-3); }
    .summary-chip { display:flex; align-items:center; gap:6px; background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-full); padding:4px 12px; font-size:12px; font-weight:600; color:var(--c-text-2); mat-icon { font-size:14px; } }

    .records-list { display:flex; flex-direction:column; gap:var(--sp-2); }
    .record-row { display:flex; align-items:flex-start; gap:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:14px 16px; transition:box-shadow var(--t-fast); &:hover { box-shadow:var(--shadow-sm); } }
    .record-icon { width:40px; height:40px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:20px; } }
    .type-cleaning   { background:rgba(59,130,246,0.12); mat-icon { color:#3b82f6; } }
    .type-repair     { background:rgba(245,158,11,0.12); mat-icon { color:#f59e0b; } }
    .type-replacement{ background:rgba(239,68,68,0.12);  mat-icon { color:#ef4444; } }
    .type-upgrade    { background:rgba(16,185,129,0.12); mat-icon { color:#10b981; } }
    .record-info { flex:1; }
    .record-header { display:flex; align-items:center; gap:var(--sp-2); flex-wrap:wrap; margin-bottom:4px; }
    .asset-link { text-decoration:none; color:inherit; display:flex; align-items:center; gap:6px; }
    .asset-code { font-size:11px; color:var(--brand); font-weight:700; }
    .asset-name { font-size:14px; font-weight:600; color:var(--c-text); }
    .service-type-badge { font-size:10px; font-weight:700; padding:2px 7px; border-radius:var(--r-full); text-transform:uppercase; }
    .type-badge-cleaning   { background:rgba(59,130,246,0.12); color:#3b82f6; }
    .type-badge-repair     { background:rgba(245,158,11,0.12); color:#f59e0b; }
    .type-badge-replacement{ background:rgba(239,68,68,0.12);  color:#ef4444; }
    .type-badge-upgrade    { background:rgba(16,185,129,0.12); color:#10b981; }
    .record-meta { font-size:12px; color:var(--c-text-3); }
    .record-notes { font-size:12px; color:var(--c-text-2); margin-top:4px; }
    .record-right { display:flex; flex-direction:column; align-items:flex-end; gap:4px; }
    .record-amount { font-size:14px; font-weight:700; color:var(--c-text); }
    .delete-btn { &:hover { color:var(--danger); } }

    .empty-state { text-align:center; padding:80px var(--sp-4); mat-icon { font-size:64px; width:64px; height:64px; color:var(--c-text-3); display:block; margin:0 auto var(--sp-3); } h3 { font-size:18px; font-weight:700; color:var(--c-text); margin:0 0 8px; } p { font-size:13px; color:var(--c-text-3); margin:0; } }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
    @media(max-width:600px) { .log-form { grid-template-columns:1fr; } }
  `]
})
export class AssetMaintenanceComponent implements OnInit {
  records: AssetMaintenance[] = [];
  loading    = true;
  saveLoading = false;
  showForm   = false;
  filteredAssets: Asset[] = [];
  skeletons = Array(4).fill(0);

  serviceTypes = Object.entries(SERVICE_TYPE_LABELS).map(([value, label]) => ({ value, label }));

  form!: FormGroup;
  assetSearchCtrl = new FormControl('');

  constructor(private fb: FormBuilder, private api: ApiService, private toastr: ToastrService) {}

  ngOnInit() {
    this.form = this.fb.group({
      assetId:     [null, Validators.required],
      serviceDate: [new Date(), Validators.required],
      serviceType: [null, Validators.required],
      vendor:      [''],
      amount:      [null],
      notes:       ['']
    });

    this.loadRecords();

    this.assetSearchCtrl.valueChanges.pipe(
      debounceTime(300), distinctUntilChanged(),
      switchMap(s => s && typeof s === 'string'
        ? this.api.getAssets({ search: s, size: 20 })
        : of({ content: [] } as any))
    ).subscribe(r => this.filteredAssets = r.content);
  }

  loadRecords() {
    this.loading = true;
    this.api.getAssetMaintenance({ size: 100 }).subscribe({
      next: r => { this.records = r.content; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  onAssetSelect(a: Asset) {
    this.form.patchValue({ assetId: a.id });
    this.assetSearchCtrl.setValue(a.assetCode + ' · ' + a.assetName, { emitEvent: false });
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saveLoading = true;
    const v = this.form.value;
    this.api.createAssetMaintenance({
      ...v,
      serviceDate: this.formatDate(v.serviceDate)
    }).subscribe({
      next: () => {
        this.toastr.success('Maintenance record saved');
        this.showForm = false;
        this.form.reset({ serviceDate: new Date() });
        this.assetSearchCtrl.setValue('');
        this.loadRecords();
        this.saveLoading = false;
      },
      error: err => {
        this.toastr.error(err.error?.message || 'Failed to save');
        this.saveLoading = false;
      }
    });
  }

  deleteRecord(r: AssetMaintenance) {
    if (!confirm('Delete this maintenance record?')) return;
    this.api.deleteAssetMaintenance(r.id).subscribe({
      next: () => { this.toastr.success('Record deleted'); this.loadRecords(); },
      error: err => this.toastr.error(err.error?.message || 'Failed to delete')
    });
  }

  serviceTypeLabel(t: any) { return SERVICE_TYPE_LABELS[t as keyof typeof SERVICE_TYPE_LABELS] ?? t; }

  serviceIcon(type: string): string {
    const icons: Record<string, string> = {
      CLEANING: 'cleaning_services', REPAIR: 'build',
      REPLACEMENT: 'swap_horiz', UPGRADE: 'upgrade'
    };
    return icons[type] ?? 'build';
  }

  private formatDate(d: Date): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }
}
