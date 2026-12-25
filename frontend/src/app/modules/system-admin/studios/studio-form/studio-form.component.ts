import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../../core/services/api.service';
import { Studio, SubscriptionPlan } from '../../../../shared/models/studio.models';
import { FieldErrorComponent } from '../../../../shared/components/field-error/field-error.component';

@Component({
  selector: 'app-studio-form',
  standalone: true,
  imports: [FieldErrorComponent, CommonModule, ReactiveFormsModule, RouterLink, MatIconModule,
    MatSelectModule, MatFormFieldModule, MatInputModule],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ isEdit ? 'Edit Studio' : 'Create Studio' }}</h1>
          <p class="page-subtitle">{{ isEdit ? 'Update studio details' : 'Onboard a new photography studio' }}</p>
        </div>
        <a routerLink="/system-admin/studios" class="btn-ghost">
          <mat-icon>arrow_back</mat-icon> Back
        </a>
      </div>

      <div class="card animate-fade-up" style="padding:var(--card-pad);max-width:760px;margin:0 auto">
        <form [formGroup]="form" (ngSubmit)="submit()">

          <!-- Studio Info -->
          <div class="section-heading">
            <span class="sh-label">Studio Information</span>
            <div class="sh-line"></div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label" for="studio-form-studio-name">Studio Name *</label>
              <input id="studio-form-studio-name" class="input-premium" formControlName="studioName" placeholder="e.g. Shutter & Soul Studio">
              @if (f['studioName'].invalid && f['studioName'].touched) {
                <span class="field-error">Studio name is required</span>
              }
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-owner-name">Owner Name *</label>
              <input id="studio-form-owner-name" class="input-premium" formControlName="ownerName" placeholder="Full name">
              <app-field-error [field]="form.get('ownerName')" label="Owner name" />
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-email">Email *</label>
              <input id="studio-form-email" class="input-premium" formControlName="email" type="email" placeholder="studio@example.com">
              <app-field-error [field]="form.get('email')" label="Email" />
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-mobile">Mobile *</label>
              <input id="studio-form-mobile" class="input-premium" formControlName="mobile" placeholder="+91 98765 43210">
              <app-field-error [field]="form.get('mobile')" label="Mobile" hint="Enter a 10-digit mobile number" />
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-city">City</label>
              <input id="studio-form-city" class="input-premium" formControlName="city" placeholder="Mumbai">
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-state">State</label>
              <input id="studio-form-state" class="input-premium" formControlName="state" placeholder="Maharashtra">
            </div>
            <div class="field-group" style="grid-column:1/-1">
              <label class="field-label" for="studio-form-address">Address</label>
              <input id="studio-form-address" class="input-premium" formControlName="address" placeholder="Street, Area">
            </div>
          </div>

          <!-- Subscription -->
          <div class="section-heading" style="margin-top:var(--sp-3)">
            <span class="sh-label">Subscription & Storage</span>
            <div class="sh-line"></div>
          </div>

          <div class="form-grid-2">
            <div class="field-group">
              <label class="field-label">Subscription Plan *</label>
              <mat-form-field appearance="outline" style="width:100%">
                <mat-select formControlName="subscriptionPlan">
                  @for (p of plans; track p.value) {
                    <mat-option [value]="p.value">{{ p.label }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </div>
            <div class="field-group">
              <label class="field-label" for="studio-form-storage-limit-gb">Storage Limit (GB)</label>
              <input id="studio-form-storage-limit-gb" class="input-premium" formControlName="storageLimitGb" type="number" min="1" placeholder="50">
              <app-field-error [field]="form.get('storageLimitGb')" label="Storage limit" />
            </div>
          </div>

          <!-- Admin Account (create only) -->
          @if (!isEdit) {
            <div class="section-heading" style="margin-top:var(--sp-3)">
              <span class="sh-label">Studio Admin Account</span>
              <div class="sh-line"></div>
            </div>
            <div class="admin-hint">
              <mat-icon>info</mat-icon>
              An admin account will be auto-created and credentials sent to the studio email.
            </div>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="studio-form-admin-username">Admin Username *</label>
                <input id="studio-form-admin-username" class="input-premium" formControlName="adminUsername" placeholder="e.g. shutterstudio_admin">
                @if (f['adminUsername'].invalid && f['adminUsername'].touched) {
                  <span class="field-error">Username is required</span>
                }
              </div>
              <div class="field-group">
                <label class="field-label">Admin Password *</label>
                <div style="position:relative">
                  <input aria-label="Min 6 characters" class="input-premium" [type]="showPwd ? 'text' : 'password'"
                    formControlName="adminPassword" placeholder="Min 6 characters">
                  <button type="button" class="eye-btn" (click)="showPwd=!showPwd" aria-label="Show or hide password">
                    <mat-icon>{{ showPwd ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                </div>
                <app-field-error [field]="form.get('adminPassword')" label="Password" />
              </div>
            </div>
          }

          <!-- Actions -->
          <div class="form-actions">
            <a routerLink="/system-admin/studios" class="btn-ghost">Cancel</a>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || saving">
              <mat-icon>{{ saving ? 'hourglass_empty' : (isEdit ? 'save' : 'add_business') }}</mat-icon>
              {{ saving ? 'Saving…' : (isEdit ? 'Save Changes' : 'Create Studio') }}
            </button>
          </div>

        </form>
      </div>

      <!-- Credential display after create -->
      @if (createdCreds) {
        <div class="creds-card animate-scale-in">
          <div class="creds-icon"><mat-icon>check_circle</mat-icon></div>
          <div class="creds-body">
            <div class="heading-sm" style="color:var(--success-text);margin-bottom:8px">
              Studio created successfully!
            </div>
            <p class="text-sm muted mb-2">
              Share these credentials with the studio owner. They will be sent by email as well.
            </p>
            <div class="cred-line"><span>Username:</span><code>{{ createdCreds.username }}</code></div>
            <div class="cred-line"><span>Password:</span><code>{{ createdCreds.password }}</code></div>
          </div>
          <a routerLink="/system-admin/studios" class="btn-primary btn-sm" style="align-self:flex-start">
            <mat-icon>list</mat-icon> View All Studios
          </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .admin-hint { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: var(--brand-alpha); border-radius: var(--r-lg); font-size: 13px; color: var(--brand-text); margin-bottom: var(--sp-2); mat-icon { font-size: 18px; } }
    .eye-btn { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: var(--c-text-3); display: flex; align-items: center; mat-icon { font-size: 18px; } }
    .creds-card { display: flex; align-items: flex-start; gap: 16px; background: var(--c-surface); border: 2px solid var(--success); border-radius: var(--r-2xl); padding: var(--card-pad); margin-top: var(--sp-3); max-width: 560px; }
    .creds-icon { mat-icon { font-size: 36px; color: var(--success-text); } }
    .creds-body { flex: 1; min-width: 0; }
    .cred-line { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 4px 0; span { color: var(--c-text-2); font-weight: 600; width: 80px; } code { background: var(--c-surface-2); padding: 3px 10px; border-radius: var(--r-sm); font-size: 13px; color: var(--c-text); } }
  `]
})
export class StudioFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  saving = false;
  showPwd = false;
  studioId?: number;
  createdCreds?: { username: string; password: string };

  plans: { value: SubscriptionPlan; label: string }[] = [
    { value: 'FREE',         label: 'Free' },
    { value: 'BASIC',        label: 'Basic' },
    { value: 'PROFESSIONAL', label: 'Professional' },
    { value: 'ENTERPRISE',   label: 'Enterprise' }
  ];

  get f() { return this.form.controls; }

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.studioId = this.route.snapshot.params['id'];
    this.isEdit   = !!this.studioId;

    this.form = this.fb.group({
      studioName:       ['', [Validators.required, Validators.maxLength(150)]],
      ownerName:        ['', Validators.required],
      email:            ['', [Validators.required, Validators.email]],
      mobile:           ['', Validators.required],
      city:             [''],
      state:            [''],
      address:          [''],
      subscriptionPlan: ['PROFESSIONAL', Validators.required],
      storageLimitGb:   [50, [Validators.min(1)]],
      adminUsername:    [this.isEdit ? null : '', this.isEdit ? [] : [Validators.required]],
      adminPassword:    [this.isEdit ? null : '', this.isEdit ? [] : [Validators.required, Validators.minLength(6)]]
    });

    if (this.isEdit) {
      this.api.getStudio(+this.studioId!).subscribe((s: Studio) => {
        this.form.patchValue({
          studioName:       s.studioName,
          ownerName:        s.ownerName,
          email:            s.email,
          mobile:           s.mobile,
          city:             s.city,
          state:            s.state,
          address:          s.address,
          subscriptionPlan: s.subscriptionPlan,
          storageLimitGb:   s.storageLimitGb
        });
      });
    }
  }

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const v = this.form.value;

    if (this.isEdit) {
      this.api.updateStudio(+this.studioId!, {
        studioName: v.studioName, ownerName: v.ownerName,
        email: v.email, mobile: v.mobile,
        city: v.city, state: v.state, address: v.address,
        subscriptionPlan: v.subscriptionPlan, storageLimitGb: v.storageLimitGb
      }).subscribe({
        next: () => {
          this.toastr.success('Studio updated');
          this.router.navigate(['/system-admin/studios']);
        },
        error: () => { this.saving = false; }
      });
    } else {
      this.api.createStudio({
        studioName: v.studioName, ownerName: v.ownerName,
        email: v.email, mobile: v.mobile,
        city: v.city, state: v.state, address: v.address,
        subscriptionPlan: v.subscriptionPlan, storageLimitGb: v.storageLimitGb,
        adminUsername: v.adminUsername, adminPassword: v.adminPassword
      }).subscribe({
        next: (s) => {
          this.saving = false;
          this.createdCreds = { username: s.adminUsername!, password: s.adminPassword! };
          this.toastr.success(`Studio "${s.studioName}" created!`);
        },
        error: () => { this.saving = false; }
      });
    }
  }
}
