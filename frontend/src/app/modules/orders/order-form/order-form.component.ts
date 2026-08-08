import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { EventType, OrderStatus } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatDatepickerModule, MatNativeDateModule,
    MatButtonModule, MatIconModule, MatAutocompleteModule, HumanizePipe],
  template: `
    <div class="page-header">
      <h1>{{ isEdit ? 'Edit Booking' : 'New Booking' }}</h1>
    </div>

    <mat-card style="max-width: 800px">
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <h3>Client & Event</h3>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Client Name (search)</mat-label>
              <input matInput [formControl]="clientSearch" [matAutocomplete]="clientAuto">
              <mat-autocomplete #clientAuto (optionSelected)="onClientSelect($event.option.value)">
                @for (c of filteredClients; track c.id) {
                  <mat-option [value]="c">{{ c.name }} — {{ c.mobile }}</mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Event Type *</mat-label>
              <mat-select formControlName="eventType">
                @for (t of eventTypes; track t) {
                  <mat-option [value]="t">{{ t | humanize }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Event Date *</mat-label>
              <input matInput [matDatepicker]="picker" formControlName="eventDate">
              <mat-datepicker-toggle matSuffix [for]="picker" />
              <mat-datepicker #picker />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Location</mat-label>
              <input matInput formControlName="location">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Venue</mat-label>
              <input matInput formControlName="venue">
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Package Name</mat-label>
              <input matInput formControlName="packageName">
            </mat-form-field>
          </div>

          <h3>Pricing</h3>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Total Amount (₹)</mat-label>
              <input matInput formControlName="totalAmount" type="number" min="0">
              <span matPrefix>₹</span>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Advance Paid (₹)</mat-label>
              <input matInput formControlName="advanceAmount" type="number" min="0">
              <span matPrefix>₹</span>
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" style="width:100%">
            <mat-label>Notes</mat-label>
            <textarea matInput formControlName="notes" rows="3"></textarea>
          </mat-form-field>

          <div class="form-actions">
            <button mat-button type="button" (click)="router.navigate(['/orders'])">Cancel</button>
            <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid || loading">
              {{ isEdit ? 'Update' : 'Create' }} Booking
            </button>
          </div>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
    h3 { color: #3f51b5; margin: 16px 0 8px; font-size: 15px; font-weight: 600; }
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 16px; }
    @media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } }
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
          eventDate: new Date(o.eventDate),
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

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    const payload = { ...this.form.value, eventDate: this.formatDate(this.form.value.eventDate) };
    const action = this.isEdit
      ? this.api.updateOrder(this.orderId!, payload)
      : this.api.createOrder(payload);

    action.subscribe({
      next: (order) => {
        this.toastr.success(`Booking ${this.isEdit ? 'updated' : 'created'} successfully`);
        this.router.navigate(['/orders', order.id]);
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; }
    });
  }

  private formatDate(d: Date | string): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }
}
