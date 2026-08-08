import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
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
import { MatDialogModule } from '@angular/material/dialog';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import {
  Asset, AssetAssignment, AssetCondition,
  ASSET_CONDITION_LABELS
} from '../../../shared/models/asset.models';

@Component({
  selector: 'app-asset-assign',
  standalone: true,
  imports: [
    CommonModule, DatePipe, ReactiveFormsModule, RouterLink,
    MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule, MatAutocompleteModule, MatDialogModule
  ],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Asset Assignments</h1>
          <p class="page-subtitle">Assign and track equipment issued to team members</p>
        </div>
        <button mat-flat-button color="primary" (click)="showAssignForm = !showAssignForm">
          <mat-icon>{{ showAssignForm ? 'close' : 'assignment_ind' }}</mat-icon>
          {{ showAssignForm ? 'Cancel' : 'Assign Asset' }}
        </button>
      </div>

      <!-- Assign Form Panel -->
      @if (showAssignForm) {
        <div class="assign-panel">
          <h2 class="panel-title">Assign Asset to Employee</h2>
          <form [formGroup]="assignForm" (ngSubmit)="submitAssign()" class="assign-form">

            <mat-form-field appearance="outline">
              <mat-label>Asset *</mat-label>
              <input matInput [formControl]="assetSearchCtrl" [matAutocomplete]="assetAuto"
                     placeholder="Search available assets…">
              <mat-autocomplete #assetAuto (optionSelected)="onAssetSelect($event.option.value)">
                @for (a of filteredAssets; track a.id) {
                  <mat-option [value]="a">
                    <strong>{{ a.assetCode }}</strong> · {{ a.assetName }}
                    @if (a.brand) { <span class="opt-sub"> · {{ a.brand }}</span> }
                  </mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Employee *</mat-label>
              <input matInput [formControl]="employeeSearchCtrl" [matAutocomplete]="empAuto"
                     placeholder="Search employees…">
              <mat-autocomplete #empAuto (optionSelected)="onEmployeeSelect($event.option.value)">
                @for (e of filteredEmployees; track e.id) {
                  <mat-option [value]="e">
                    <strong>{{ e.employeeCode }}</strong> · {{ e.name }} · {{ e.role }}
                  </mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Assigned Date *</mat-label>
              <input matInput [matDatepicker]="assignPicker" formControlName="assignedDate">
              <mat-datepicker-toggle matSuffix [for]="assignPicker"></mat-datepicker-toggle>
              <mat-datepicker #assignPicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Expected Return Date</mat-label>
              <input matInput [matDatepicker]="returnPicker" formControlName="expectedReturnDate">
              <mat-datepicker-toggle matSuffix [for]="returnPicker"></mat-datepicker-toggle>
              <mat-datepicker #returnPicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-span">
              <mat-label>Remarks</mat-label>
              <textarea matInput formControlName="assignmentRemarks" rows="2"></textarea>
            </mat-form-field>

            <div class="form-actions">
              <button type="button" mat-stroked-button (click)="showAssignForm = false">Cancel</button>
              <button type="submit" mat-flat-button color="primary"
                      [disabled]="assignLoading || assignForm.invalid">
                @if (assignLoading) { <mat-icon class="spin">hourglass_empty</mat-icon> }
                Assign Asset
              </button>
            </div>

          </form>
        </div>
      }

      <!-- Return Form Panel -->
      @if (returningAssignment) {
        <div class="assign-panel return-panel">
          <h2 class="panel-title">Return Asset — {{ returningAssignment.assetName }}</h2>
          <form [formGroup]="returnForm" (ngSubmit)="submitReturn()" class="assign-form">

            <mat-form-field appearance="outline">
              <mat-label>Return Date *</mat-label>
              <input matInput [matDatepicker]="retPicker" formControlName="actualReturnDate">
              <mat-datepicker-toggle matSuffix [for]="retPicker"></mat-datepicker-toggle>
              <mat-datepicker #retPicker></mat-datepicker>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Condition on Return</mat-label>
              <mat-select formControlName="conditionOnReturn">
                @for (c of conditions; track c.value) {
                  <mat-option [value]="c.value">{{ c.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-span">
              <mat-label>Return Remarks / Damage Notes</mat-label>
              <textarea matInput formControlName="returnRemarks" rows="2"></textarea>
            </mat-form-field>

            <div class="form-actions">
              <button type="button" mat-stroked-button (click)="returningAssignment = null">Cancel</button>
              <button type="submit" mat-flat-button color="accent"
                      [disabled]="returnLoading || returnForm.invalid">
                @if (returnLoading) { <mat-icon class="spin">hourglass_empty</mat-icon> }
                Confirm Return
              </button>
            </div>

          </form>
        </div>
      }

      <!-- Assignments List -->
      <div class="assignments-section">
        <h2 class="section-title">Active Assignments</h2>
        @if (loadingList) {
          <div class="assignment-table-skeleton">
            @for (s of skeletons; track $index) {
              <div class="skeleton-row">
                <div class="skeleton-line" style="width:80%;height:14px"></div>
              </div>
            }
          </div>
        } @else if (activeAssignments.length === 0) {
          <div class="empty-state">
            <mat-icon>assignment_ind</mat-icon>
            <p>No active assignments</p>
          </div>
        } @else {
          <div class="assignment-table">
            <div class="table-header">
              <span>Asset</span>
              <span>Employee</span>
              <span>Assigned On</span>
              <span>Expected Return</span>
              <span></span>
            </div>
            @for (a of activeAssignments; track a.id) {
              <div class="table-row">
                <div class="asset-col">
                  <a [routerLink]="['/assets', a.assetId]" class="asset-link">
                    <span class="asset-code">{{ a.assetCode }}</span>
                    <span class="asset-name">{{ a.assetName }}</span>
                  </a>
                </div>
                <div class="employee-col">
                  <span class="emp-name">{{ a.employeeName }}</span>
                  <span class="emp-code">{{ a.employeeCode }}</span>
                </div>
                <span class="date-col">{{ a.assignedDate | date:'mediumDate' }}</span>
                <span class="date-col" [class.overdue]="isOverdue(a.expectedReturnDate)">
                  {{ a.expectedReturnDate ? (a.expectedReturnDate | date:'mediumDate') : '—' }}
                  @if (isOverdue(a.expectedReturnDate)) { <span class="overdue-tag">Overdue</span> }
                </span>
                <div class="actions-col">
                  <button mat-stroked-button class="return-btn" (click)="initiateReturn(a)">
                    <mat-icon>keyboard_return</mat-icon> Return
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- All assignments history -->
      <div class="assignments-section" style="margin-top:var(--sp-5)">
        <h2 class="section-title">Assignment History</h2>
        @if (allAssignments.length === 0) {
          <p class="text-muted">No assignment history yet.</p>
        } @else {
          <div class="history-list">
            @for (a of allAssignments; track a.id) {
              <div class="history-row">
                <div class="history-icon" [class]="'history-' + a.assignmentStatus.toLowerCase()">
                  <mat-icon>{{ a.assignmentStatus === 'RETURNED' ? 'check_circle' : 'pending' }}</mat-icon>
                </div>
                <div class="history-info">
                  <div class="history-main">
                    <a [routerLink]="['/assets', a.assetId]" class="asset-link">{{ a.assetCode }} · {{ a.assetName }}</a>
                    → <strong>{{ a.employeeName }}</strong>
                  </div>
                  <div class="history-dates">
                    {{ a.assignedDate | date:'mediumDate' }}
                    @if (a.actualReturnDate) { → {{ a.actualReturnDate | date:'mediumDate' }} }
                  </div>
                </div>
                <span class="assgn-badge" [class]="'badge-' + a.assignmentStatus.toLowerCase()">
                  {{ a.assignmentStatus }}
                </span>
              </div>
            }
          </div>
        }
      </div>

    </div>
  `,
  styles: [`
    .page-container { padding:var(--sp-4); max-width:1100px; margin:0 auto; }
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-3); }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 4px; }
    .page-subtitle { font-size:13px; color:var(--c-text-3); margin:0; }

    .assign-panel { background:var(--c-surface); border:1px solid var(--brand); border-radius:var(--r-xl); padding:var(--sp-4); margin-bottom:var(--sp-4); }
    .return-panel { border-color:var(--c-border); background:rgba(16,185,129,0.03); }
    .panel-title { font-size:15px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); }
    .assign-form { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .full-span { grid-column:1/-1; }
    .form-actions { grid-column:1/-1; display:flex; justify-content:flex-end; gap:var(--sp-2); }
    .opt-sub { font-size:12px; color:var(--c-text-3); }

    .section-title { font-size:15px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); }
    .empty-state { text-align:center; padding:40px 0; mat-icon { font-size:48px; width:48px; height:48px; color:var(--c-text-3); display:block; margin:0 auto 8px; } p { color:var(--c-text-3); font-size:14px; } }
    .text-muted { font-size:13px; color:var(--c-text-3); }

    .assignment-table { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); overflow:hidden; }
    .table-header { display:grid; grid-template-columns:2fr 2fr 1.2fr 1.4fr 1fr; gap:12px; padding:10px 16px; background:var(--c-surface-2); font-size:11px; font-weight:700; color:var(--c-text-3); text-transform:uppercase; letter-spacing:0.5px; }
    .table-row { display:grid; grid-template-columns:2fr 2fr 1.2fr 1.4fr 1fr; gap:12px; padding:12px 16px; border-top:1px solid var(--c-border); align-items:center; &:hover { background:var(--c-surface-2); } }
    .asset-link { text-decoration:none; color:inherit; display:flex; flex-direction:column; }
    .asset-code { font-size:11px; color:var(--brand); font-weight:700; }
    .asset-name { font-size:13px; font-weight:600; color:var(--c-text); }
    .employee-col { display:flex; flex-direction:column; }
    .emp-name { font-size:13px; font-weight:600; color:var(--c-text); }
    .emp-code { font-size:11px; color:var(--c-text-3); }
    .date-col { font-size:12px; color:var(--c-text-2); }
    .overdue { color:#ef4444; }
    .overdue-tag { font-size:9px; background:rgba(239,68,68,0.12); color:#ef4444; padding:2px 5px; border-radius:var(--r-full); margin-left:4px; font-weight:700; }
    .actions-col { display:flex; justify-content:flex-end; }
    .return-btn { font-size:12px; height:30px; }

    .history-list { display:flex; flex-direction:column; gap:var(--sp-2); }
    .history-row { display:flex; align-items:center; gap:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); padding:10px 14px; }
    .history-icon { width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:16px; } }
    .history-active { background:rgba(59,130,246,0.12); mat-icon { color:#3b82f6; } }
    .history-returned { background:rgba(16,185,129,0.12); mat-icon { color:#10b981; } }
    .history-overdue { background:rgba(239,68,68,0.12); mat-icon { color:#ef4444; } }
    .history-info { flex:1; }
    .history-main { font-size:13px; color:var(--c-text); }
    .history-dates { font-size:11px; color:var(--c-text-3); margin-top:2px; }
    .assgn-badge { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); text-transform:uppercase; }
    .badge-active   { background:rgba(59,130,246,0.12); color:#3b82f6; }
    .badge-returned { background:rgba(16,185,129,0.12); color:#10b981; }
    .badge-overdue  { background:rgba(239,68,68,0.12); color:#ef4444; }

    .spin { animation:spin 1s linear infinite; }
    @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
    @media(max-width:700px) { .assign-form,.table-header,.table-row { grid-template-columns:1fr; } }
  `]
})
export class AssetAssignComponent implements OnInit {
  showAssignForm    = false;
  assignLoading     = false;
  returnLoading     = false;
  loadingList       = true;
  returningAssignment: AssetAssignment | null = null;

  activeAssignments: AssetAssignment[] = [];
  allAssignments: AssetAssignment[]    = [];
  filteredAssets: Asset[] = [];
  filteredEmployees: any[] = [];
  skeletons = Array(3).fill(0);

  conditions = Object.entries(ASSET_CONDITION_LABELS).map(([value, label]) => ({ value, label }));

  assignForm!: FormGroup;
  returnForm!: FormGroup;
  assetSearchCtrl    = new FormControl('');
  employeeSearchCtrl = new FormControl('');

  constructor(private fb: FormBuilder, private api: ApiService, private toastr: ToastrService) {}

  ngOnInit() {
    this.assignForm = this.fb.group({
      assetId:            [null, Validators.required],
      employeeId:         [null, Validators.required],
      assignedDate:       [new Date(), Validators.required],
      expectedReturnDate: [null],
      assignmentRemarks:  ['']
    });

    this.returnForm = this.fb.group({
      actualReturnDate:   [new Date(), Validators.required],
      conditionOnReturn:  ['GOOD'],
      returnRemarks:      ['']
    });

    this.loadAssignments();

    this.assetSearchCtrl.valueChanges.pipe(
      debounceTime(300), distinctUntilChanged(),
      switchMap(s => s && typeof s === 'string'
        ? this.api.getAssets({ search: s, status: 'AVAILABLE', size: 20 })
        : of({ content: [] } as any))
    ).subscribe(r => this.filteredAssets = r.content);

    this.employeeSearchCtrl.valueChanges.pipe(
      debounceTime(300), distinctUntilChanged(),
      switchMap(s => s && typeof s === 'string'
        ? this.api.getEmployees({ search: s, size: 20 })
        : of({ content: [] } as any))
    ).subscribe(r => this.filteredEmployees = r.content);
  }

  loadAssignments() {
    this.loadingList = true;
    this.api.getAssetAssignments({ size: 100 }).subscribe({
      next: r => {
        this.allAssignments    = r.content;
        this.activeAssignments = r.content.filter(a => a.assignmentStatus === 'ACTIVE');
        this.loadingList       = false;
      },
      error: () => { this.loadingList = false; }
    });
  }

  onAssetSelect(a: Asset)   { this.assignForm.patchValue({ assetId: a.id }); this.assetSearchCtrl.setValue(a.assetCode + ' · ' + a.assetName, { emitEvent: false }); }
  onEmployeeSelect(e: any)  { this.assignForm.patchValue({ employeeId: e.id }); this.employeeSearchCtrl.setValue(e.name, { emitEvent: false }); }

  submitAssign() {
    if (this.assignForm.invalid) { this.assignForm.markAllAsTouched(); return; }
    this.assignLoading = true;
    const v = this.assignForm.value;
    this.api.assignAsset({
      ...v,
      assignedDate:       this.formatDate(v.assignedDate),
      expectedReturnDate: v.expectedReturnDate ? this.formatDate(v.expectedReturnDate) : null
    }).subscribe({
      next: () => {
        this.toastr.success('Asset assigned successfully');
        this.showAssignForm = false;
        this.assignForm.reset();
        this.assetSearchCtrl.setValue('');
        this.employeeSearchCtrl.setValue('');
        this.loadAssignments();
        this.assignLoading = false;
      },
      error: err => {
        this.toastr.error(err.error?.message || 'Assignment failed');
        this.assignLoading = false;
      }
    });
  }

  initiateReturn(a: AssetAssignment) {
    this.returningAssignment = a;
    this.returnForm.reset({ actualReturnDate: new Date(), conditionOnReturn: 'GOOD', returnRemarks: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  submitReturn() {
    if (!this.returningAssignment || this.returnForm.invalid) return;
    this.returnLoading = true;
    const v = this.returnForm.value;
    this.api.returnAsset(this.returningAssignment.id, {
      ...v,
      actualReturnDate: this.formatDate(v.actualReturnDate)
    }).subscribe({
      next: () => {
        this.toastr.success('Asset returned successfully');
        this.returningAssignment = null;
        this.loadAssignments();
        this.returnLoading = false;
      },
      error: err => {
        this.toastr.error(err.error?.message || 'Return failed');
        this.returnLoading = false;
      }
    });
  }

  isOverdue(date: string): boolean {
    return date ? new Date(date) < new Date() : false;
  }

  private formatDate(d: Date): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }
}
