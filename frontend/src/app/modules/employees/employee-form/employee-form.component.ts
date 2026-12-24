import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { Employee, EmployeeRole } from '../../../shared/models/studio.models';
import { FieldErrorComponent } from '../../../shared/components/field-error/field-error.component';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [FieldErrorComponent, CommonModule, ReactiveFormsModule, RouterLink, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ isEdit ? 'Edit Employee' : 'Add Employee' }}</h1>
          <p class="page-subtitle">{{ isEdit ? 'Update employee details' : 'Add a new team member' }}</p>
        </div>
        <a routerLink="/employees" class="btn-ghost">
          <mat-icon>arrow_back</mat-icon> Back
        </a>
      </div>

      <div class="card animate-fade-up" style="padding:var(--card-pad);max-width:760px;margin:0 auto">
        <form [formGroup]="form" (ngSubmit)="submit()">

          <!-- Personal Info -->
          <div class="section-heading">
            <span class="sh-label">Personal Information</span>
            <div class="sh-line"></div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="employee-form-full-name">Full Name *</label>
              <input id="employee-form-full-name" class="input-premium" formControlName="name" placeholder="Employee full name">
              <app-field-error [field]="form.get('name')" label="Full name" />
            </div>
            <div class="field-group">
              <label class="field-label">Role *</label>
              <mat-form-field appearance="outline" style="width:100%">
                <mat-select formControlName="role">
                  <mat-select-trigger>
                    {{ selectedRoleLabel() }}
                  </mat-select-trigger>
                  @for (r of roles; track r.value) {
                    <mat-option [value]="r.value">
                      <div style="display:flex;align-items:center;gap:8px">
                        <mat-icon style="font-size:16px">{{ r.icon }}</mat-icon>
                        {{ r.label }}
                      </div>
                    </mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </div>
            <div class="field-group">
              <label class="field-label" for="employee-form-mobile">Mobile *</label>
              <input id="employee-form-mobile" class="input-premium" formControlName="mobile" placeholder="+91 98765 43210">
              <app-field-error [field]="form.get('mobile')" label="Mobile" hint="Enter a 10-digit mobile number" />
            </div>
            <div class="field-group">
              <label class="field-label" for="employee-form-email">Email *</label>
              <input id="employee-form-email" class="input-premium" formControlName="email" type="email" placeholder="employee@studio.com">
              <app-field-error [field]="form.get('email')" label="Email" />
            </div>
            <div class="field-group">
              <label class="field-label">Joining Date</label>
              <mat-form-field appearance="outline" style="width:100%">
                <input matInput aria-label="Joining date" [matDatepicker]="dp" formControlName="joiningDate">
                <mat-datepicker-toggle matSuffix [for]="dp" />
                <mat-datepicker #dp />
              </mat-form-field>
            </div>
            <div class="field-group">
              <label class="field-label">Salary (₹) <span class="opt-tag">optional</span></label>
              <div style="position:relative">
                <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--c-text-2);font-weight:600">₹</span>
                <input aria-label="Monthly salary" class="input-premium" style="padding-left:28px" formControlName="salary" type="number" min="0" placeholder="Monthly salary">
              </div>
              <app-field-error [field]="form.get('salary')" label="Salary" />
            </div>
            <div class="field-group" style="grid-column:1/-1">
              <label class="field-label" for="employee-form-notes-optional">Notes <span class="opt-tag">optional</span></label>
              <input id="employee-form-notes-optional" class="input-premium" formControlName="notes" placeholder="Additional notes">
            </div>
          </div>

          <!-- Login Account -->
          @if (!isEdit) {
            <div class="section-heading" style="margin-top:var(--sp-3)">
              <span class="sh-label">Login Account</span>
              <div class="sh-line"></div>
            </div>
            <div class="login-hint">
              <mat-icon>info</mat-icon>
              Leave username blank if no portal access is needed for this employee.
            </div>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="employee-form-username-optional">Username <span class="opt-tag">optional</span></label>
                <input id="employee-form-username-optional" class="input-premium" formControlName="username" placeholder="e.g. photographer1" autocomplete="off">
              </div>
              <div class="field-group">
                <label class="field-label">Password <span class="opt-tag">optional</span></label>
                <div style="position:relative">
                  <input aria-label="Min 6 characters" class="input-premium" [type]="showPwd ? 'text' : 'password'"
                    formControlName="password" placeholder="Min 6 characters" autocomplete="new-password">
                  <button type="button" class="eye-btn" (click)="showPwd=!showPwd" aria-label="Show or hide password">
                    <mat-icon>{{ showPwd ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </div>
              </div>
            </div>
          }

          <div class="form-actions">
            <a routerLink="/employees" class="btn-ghost">Cancel</a>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || saving">
              <mat-icon>{{ saving ? 'hourglass_empty' : (isEdit ? 'save' : 'person_add') }}</mat-icon>
              {{ saving ? 'Saving…' : (isEdit ? 'Save Changes' : 'Add Employee') }}
            </button>
          </div>

        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-hint { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: rgba(59,130,246,0.08); border-radius: var(--r-lg); font-size: 13px; color: var(--info-text); margin-bottom: var(--sp-2); mat-icon { font-size: 18px; } }
    .opt-tag { font-size: 10px; color: var(--c-text-3); font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; margin-left: 4px; }
    .eye-btn { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--c-text-3); display: flex; align-items: center; mat-icon { font-size: 18px; } }
  `]
})
export class EmployeeFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  saving = false;
  showPwd = false;
  employeeId?: number;

  roles: { value: EmployeeRole; label: string; icon: string }[] = [
    { value: 'MANAGER',        label: 'Manager',        icon: 'manage_accounts' },
    { value: 'PHOTOGRAPHER',   label: 'Photographer',   icon: 'camera_alt' },
    { value: 'VIDEOGRAPHER',   label: 'Videographer',   icon: 'videocam' },
    { value: 'EDITOR',         label: 'Editor',         icon: 'auto_fix_high' },
    { value: 'ALBUM_DESIGNER', label: 'Album Designer', icon: 'photo_album' },
    { value: 'ACCOUNTANT',     label: 'Accountant',     icon: 'calculate' },
    { value: 'FREELANCER',     label: 'Freelancer',     icon: 'badge' }
  ];

  selectedRoleLabel(): string {
    return this.roles.find(r => r.value === this.form?.value.role)?.label ?? '';
  }

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.employeeId = this.route.snapshot.params['id'];
    this.isEdit     = !!this.employeeId;

    this.form = this.fb.group({
      name:        ['', Validators.required],
      mobile:      ['', Validators.required],
      email:       ['', [Validators.required, Validators.email]],
      role:        ['', Validators.required],
      joiningDate: [null],
      salary:      [null, Validators.min(0)],
      notes:       [''],
      username:    [''],
      password:    ['']
    });

    if (this.isEdit) {
      this.api.getEmployee(+this.employeeId!).subscribe((e: Employee) => {
        this.form.patchValue({
          name: e.name, mobile: e.mobile, email: e.email,
          role: e.role, joiningDate: e.joiningDate,
          salary: e.salary, notes: e.notes
        });
      });
    }
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const v = this.form.value;
    const joiningDate = this.formatDate(v.joiningDate);

    if (this.isEdit) {
      this.api.updateEmployee(+this.employeeId!, {
        name: v.name, mobile: v.mobile, email: v.email,
        role: v.role, joiningDate,
        salary: v.salary || undefined, notes: v.notes || undefined
      }).subscribe({
        next: () => {
          this.toastr.success('Employee updated');
          this.router.navigate(['/employees']);
        },
        error: () => { this.saving = false; }
      });
    } else {
      this.api.createEmployee({
        name: v.name, mobile: v.mobile, email: v.email,
        role: v.role, joiningDate,
        salary: v.salary || undefined, notes: v.notes || undefined,
        username: v.username || undefined,
        password: v.password || undefined
      }).subscribe({
        next: (e) => {
          this.toastr.success(`${e.name} added as ${e.role.replace('_', ' ').toLowerCase()}`);
          this.router.navigate(['/employees']);
        },
        error: () => { this.saving = false; }
      });
    }
  }

  private formatDate(d: Date | string): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }
}
