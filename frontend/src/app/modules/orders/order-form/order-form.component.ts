import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormControl } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { EventType, OrderStatus } from '../../../shared/models/order.models';
import { PhotographyPackage } from '../../../shared/models/package.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule, MatAutocompleteModule, HumanizePipe],
  template: `
    <div class="page-wrapper">
      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">{{ isEdit ? 'Edit Booking' : 'New Booking' }}</h1>
          <p class="page-subtitle">{{ isEdit ? 'Update booking details' : 'Create a new client booking' }}</p>
        </div>
        <a routerLink="/orders" class="btn-ghost">
          <mat-icon>arrow_back</mat-icon> Back
        </a>
      </div>

      <div class="card animate-fade-up" style="padding:var(--card-pad);max-width:800px;margin:0 auto">
        <form [formGroup]="form" (ngSubmit)="submit()">

          <div class="section-heading">
            <span class="sh-label">Client & Event</span>
            <div class="sh-line"></div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Client Name (search) *</label>
              <input class="form-control" [formControl]="clientSearch" [matAutocomplete]="clientAuto"
                (blur)="form.get('clientId')!.markAsTouched()"
                placeholder="Search by name or mobile…">
              <mat-autocomplete #clientAuto (optionSelected)="onClientSelect($event.option.value)">
                @for (c of filteredClients; track c.id) {
                  <mat-option [value]="c">{{ c.name }} — {{ c.mobile }}</mat-option>
                }
              </mat-autocomplete>
              @if (form.get('clientId')!.touched && !form.get('clientId')!.value) {
                <div class="field-error">Pick a client from the dropdown list</div>
              }
            </div>

            <div class="form-group">
              <label>Event Type *</label>
              <select class="form-control" formControlName="eventType">
                <option value="" disabled>Select event type</option>
                @for (t of eventTypes; track t) {
                  <option [value]="t">{{ t | humanize }}</option>
                }
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Event Date *</label>
              <input class="form-control" type="date" formControlName="eventDate">
            </div>
            <div class="form-group">
              <label>Location</label>
              <input class="form-control" formControlName="location" placeholder="City / area">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Venue</label>
              <input class="form-control" formControlName="venue" placeholder="Venue name">
            </div>
            <div class="form-group">
              <label>Package Name</label>
              <input class="form-control" formControlName="packageName" placeholder="e.g. Premium Wedding">
            </div>
          </div>

          @if (packages.length > 0) {
            <div class="form-group">
              <label>Quick-fill from Package</label>
              <div class="pkg-grid">
                @for (pkg of packages; track pkg.id) {
                  <div class="pkg-card" [class.pkg-selected]="selectedPackageId === pkg.id"
                       (click)="onPackageSelect(pkg)">
                    @if (selectedPackageId === pkg.id) {
                      <div class="pkg-badge">Selected</div>
                    }
                    <div class="pkg-name">{{ pkg.name }}</div>
                    <div class="pkg-price">
                      <span class="pkg-currency">₹</span>
                      <span class="pkg-amount">{{ pkg.price | number }}</span>
                    </div>
                    <div class="pkg-meta">
                      @if (pkg.eventType) {
                        <span class="pkg-chip">
                          <mat-icon>event</mat-icon>{{ pkg.eventType | humanize }}
                        </span>
                      }
                      @if (pkg.durationLabel) {
                        <span class="pkg-chip">
                          <mat-icon>schedule</mat-icon>{{ pkg.durationLabel }}
                        </span>
                      }
                      @if (pkg.advanceAmount) {
                        <span class="pkg-chip">
                          <mat-icon>payments</mat-icon>₹{{ pkg.advanceAmount | number }} advance
                        </span>
                      }
                    </div>
                    @if (pkg.deliverables) {
                      <div class="pkg-deliverables">{{ pkg.deliverables }}</div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <div class="section-heading">
            <span class="sh-label">Pricing</span>
            <div class="sh-line"></div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Total Amount (₹)</label>
              <div class="amt-field">
                <span class="amt-prefix">₹</span>
                <input class="form-control" style="padding-left:28px" formControlName="totalAmount" type="number" min="0">
              </div>
            </div>
            <div class="form-group">
              <label>Advance Paid (₹)</label>
              <div class="amt-field">
                <span class="amt-prefix">₹</span>
                <input class="form-control" style="padding-left:28px" formControlName="advanceAmount" type="number" min="0">
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>Notes</label>
            <textarea class="form-control" formControlName="notes" rows="3" placeholder="Notes about this booking..."></textarea>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-secondary" (click)="router.navigate(['/orders'])">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="form.invalid || loading">
              {{ isEdit ? 'Update' : 'Create' }} Booking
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
    .field-error { color: var(--c-danger, #dc2626); font-size: 12px; margin-top: 4px; }

    .pkg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--sp-2); }
    .pkg-card {
      background: var(--c-surface-2); border: 1.5px solid var(--c-border); border-radius: var(--r-lg);
      padding: 14px; display: flex; flex-direction: column; gap: 8px; position: relative;
      cursor: pointer; transition: transform var(--t-fast), box-shadow var(--t-fast), border-color var(--t-fast);
    }
    .pkg-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.1); border-color: var(--c-border-2); }
    .pkg-selected { border-color: var(--brand); box-shadow: 0 0 0 2px var(--brand-alpha); }
    .pkg-badge {
      position: absolute; top: -10px; right: 12px; background: var(--brand); color: white;
      font-size: 10px; font-weight: 700; padding: 2px 10px; border-radius: 999px;
    }
    .pkg-name { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .pkg-price { display: flex; align-items: baseline; gap: 1px; }
    .pkg-currency { font-size: 13px; font-weight: 700; color: var(--c-text-2); }
    .pkg-amount { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; color: var(--c-text); }
    .pkg-meta { display: flex; flex-wrap: wrap; gap: 5px; }
    .pkg-chip {
      display: inline-flex; align-items: center; gap: 3px; background: var(--c-surface);
      border-radius: 999px; padding: 2px 8px; font-size: 10px; font-weight: 600; color: var(--c-text-2);
      mat-icon { font-size: 12px; width: 12px; height: 12px; }
    }
    .pkg-deliverables { font-size: 11px; color: var(--c-text-3); line-height: 1.4; }
  `]
})
export class OrderFormComponent implements OnInit {
  form!: FormGroup;
  clientSearch = new FormControl('');
  filteredClients: any[] = [];
  isEdit = false;
  loading = false;
  orderId?: number;

  eventTypes: EventType[] = ['WEDDING', 'ENGAGEMENT', 'PRE_WEDDING', 'BIRTHDAY', 'MATERNITY', 'CORPORATE', 'PORTRAIT', 'OTHER'];
  packages: PhotographyPackage[] = [];
  selectedPackageId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    public router: Router,
    private route: ActivatedRoute,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.orderId = this.route.snapshot.params['id'];
    this.isEdit = !!this.orderId;

    this.form = this.fb.group({
      clientId: [null, Validators.required],
      eventType: ['', Validators.required],
      eventDate: [null, Validators.required],
      location: [''],
      venue: [''],
      packageName: [''],
      totalAmount: [null],
      advanceAmount: [null],
      notes: ['']
    });

    this.api.getActivePackages().subscribe(p => this.packages = p);

    this.clientSearch.valueChanges.subscribe(() => this.form.patchValue({ clientId: null }));

    this.clientSearch.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(q => q ? this.api.getClients({ search: q, size: 10 }) : of({ content: [] }))
    ).subscribe(r => this.filteredClients = r.content);

    if (this.isEdit) {
      this.api.getOrder(this.orderId!).subscribe(o => {
        this.form.patchValue({
          clientId: o.client.id,
          eventType: o.eventType,
          eventDate: o.eventDate,
          location: o.location,
          venue: o.venue,
          packageName: o.packageName,
          totalAmount: o.totalAmount,
          advanceAmount: o.advanceAmount,
          notes: o.notes
        });
        this.clientSearch.setValue(o.client.name, { emitEvent: false });
      });
    }
  }

  onClientSelect(client: any): void {
    this.form.patchValue({ clientId: client.id });
    this.clientSearch.setValue(client.name, { emitEvent: false });
  }

  onPackageSelect(pkg: PhotographyPackage): void {
    this.selectedPackageId = pkg.id;
    this.form.patchValue({
      packageName: pkg.name,
      totalAmount: pkg.price,
      advanceAmount: pkg.advanceAmount ?? this.form.value.advanceAmount
    });
    if (pkg.eventType && !this.form.value.eventType) {
      this.form.patchValue({ eventType: pkg.eventType });
    }
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const action = this.isEdit
      ? this.api.updateOrder(this.orderId!, this.form.value)
      : this.api.createOrder(this.form.value);

    action.subscribe({
      next: (order) => {
        this.toastr.success(`Booking ${this.isEdit ? 'updated' : 'created'} successfully`);
        this.router.navigate(['/orders', order.id]);
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }
}
