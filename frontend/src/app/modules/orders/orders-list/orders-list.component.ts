import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ApiService } from '../../../core/services/api.service';
import { OrderSummary, EventType, OrderStatus } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-orders-list',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, ReactiveFormsModule,
    MatIconModule, MatButtonModule, MatSelectModule, MatFormFieldModule, MatInputModule, HumanizePipe],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Bookings</h1>
          <p class="page-subtitle">{{ totalElements }} total bookings</p>
        </div>
        <a routerLink="new" class="btn-primary">
          <mat-icon>add</mat-icon> New Booking
        </a>
      </div>

      <!-- Filters row -->
      <div class="filter-bar animate-fade-up">
        <div class="search-wrap">
          <mat-icon class="search-ic">search</mat-icon>
          <input aria-label="Search bookings" class="search-input" [formControl]="searchCtrl" placeholder="Search bookings…">
        </div>

        <div class="filter-chips-wrap">
          @for (s of statusFilters; track s.value) {
            <button class="filter-chip"
              [class.active]="filterForm.get('status')?.value === s.value"
              (click)="setStatus(s.value)">
              {{ s.label }}
            </button>
          }
        </div>

        <select class="filter-select" aria-label="Filter by event type" [formControl]="eventTypeCtrl">
          <option value="">All event types</option>
          @for (t of eventTypes; track t) { <option [value]="t">{{ t | humanize }}</option> }
        </select>
      </div>

      <!-- Loading skeletons -->
      @if (loading) {
        <div class="grid-3 stagger-children">
          @for (s of skeletons; track s) {
            <div class="card order-card-skel">
              <div class="skeleton" style="height:4px;border-radius:0;margin:-1px -1px 16px"></div>
              <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
                <div class="skeleton" style="width:40px;height:40px;border-radius:50%;flex-shrink:0"></div>
                <div style="flex:1">
                  <div class="skeleton" style="height:14px;width:55%;margin-bottom:6px"></div>
                  <div class="skeleton" style="height:11px;width:35%"></div>
                </div>
                <div class="skeleton" style="height:22px;width:70px;border-radius:99px"></div>
              </div>
              <div style="display:flex;gap:6px;margin-bottom:14px">
                <div class="skeleton" style="height:22px;width:80px;border-radius:99px"></div>
                <div class="skeleton" style="height:22px;width:90px;border-radius:99px"></div>
              </div>
              <div class="skeleton" style="height:4px;margin-bottom:14px"></div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div class="skeleton" style="height:18px;width:70px"></div>
                <div style="display:flex;gap:6px">
                  <div class="skeleton" style="width:32px;height:32px;border-radius:8px"></div>
                  <div class="skeleton" style="width:32px;height:32px;border-radius:8px"></div>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Empty state -->
      @else if (orders.length === 0) {
        <div class="empty-state animate-fade-up">
          <div class="empty-icon"><mat-icon>assignment_turned_in</mat-icon></div>
          <h3>No bookings found</h3>
          <p>Create your first booking to get started.</p>
          <a routerLink="new" class="btn-primary" style="margin-top:12px">
            <mat-icon>add</mat-icon> New Booking
          </a>
        </div>
      }

      <!-- Orders grid -->
      @else {
        <div class="grid-3 stagger-children">
          @for (order of orders; track order.id) {
            <div class="order-card animate-fade-up">

              <!-- Event type color strip -->
              <div class="order-strip" [class]="'strip-' + order.eventType.toLowerCase()"></div>

              <div class="order-body">

                <!-- Top row: avatar, name, status -->
                <div class="order-top">
                  <div class="client-av avatar-gradient" style="width:42px;height:42px;font-size:15px;font-weight:800;flex-shrink:0">
                    {{ order.clientName.charAt(0) }}
                  </div>
                  <div class="order-meta">
                    <div class="client-name truncate">{{ order.clientName }}</div>
                    <div class="order-num">{{ order.orderNumber }}</div>
                  </div>
                  <span class="badge" [class]="'status-' + order.status.toLowerCase()">
                    {{ formatStatus(order.status) }}
                  </span>
                </div>

                <!-- Event chips -->
                <div class="order-chips">
                  <div class="detail-chip">
                    <mat-icon>{{ eventIcon(order.eventType) }}</mat-icon>
                    {{ order.eventType | humanize }}
                  </div>
                  <div class="detail-chip">
                    <mat-icon>calendar_today</mat-icon>
                    {{ order.eventDate | date:'d MMM y' }}
                  </div>
                  @if (order.location) {
                    <div class="detail-chip truncate" style="max-width:130px">
                      <mat-icon>location_on</mat-icon>
                      {{ order.location }}
                    </div>
                  }
                </div>

                <!-- Workflow progress bar -->
                <div class="workflow-bar">
                  @for (step of workflowSteps; track step.step) {
                    <div class="wb-seg"
                      [class.done]="getOrderStep(order.status) >= step.step"
                      [class.active]="getOrderStep(order.status) === step.step"
                      [title]="step.label"></div>
                  }
                </div>
                <div class="workflow-label">{{ formatStatus(order.status) }}</div>

                <!-- Footer: amount + actions -->
                <div class="order-footer">
                  <div class="order-amount">
                    <div class="amt-total">{{ (order.totalAmount || 0) | currency:'INR':'₹':'1.0-0' }}</div>
                    @if (!order.totalAmount) {
                      <div class="amt-due">Price not set</div>
                    } @else if ((order.pendingAmount || 0) > 0) {
                      <div class="amt-due">₹{{ order.pendingAmount | number:'1.0-0' }} due</div>
                    } @else {
                      <div class="amt-paid"><mat-icon>check_circle</mat-icon> Fully paid</div>
                    }
                  </div>
                  <div class="order-actions">
                    <a [routerLink]="[order.id]" class="act-btn" title="View details" aria-label="View details">
                      <mat-icon>open_in_new</mat-icon>
                    </a>
                    <a [routerLink]="[order.id, 'edit']" class="act-btn" title="Edit" aria-label="Edit">
                      <mat-icon>edit</mat-icon>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages > 1) {
          <div class="pagination">
            <button class="pg-btn" (click)="onPage(page-1)" [disabled]="page===0" aria-label="Previous">
              <mat-icon>chevron_left</mat-icon>
            </button>
            @for (p of pageRange; track p) {
              <button class="pg-btn" [class.active]="p===page" (click)="onPage(p)">
                {{ p + 1 }}
              </button>
            }
            <button class="pg-btn" (click)="onPage(page+1)" [disabled]="page===totalPages-1" aria-label="Next">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    /* Filter bar — inherits global .filter-bar + extra */
    .filter-chips-wrap { display: flex; gap: 6px; flex-wrap: wrap; flex: 1; }

    /* Order card */
    .order-card {
      background: var(--c-surface);
      border: 1px solid var(--c-border);
      border-radius: var(--card-radius);
      overflow: hidden;
      transition: box-shadow var(--t-base), transform var(--t-base), border-color var(--t-base);
      display: flex; flex-direction: column;

      &:hover {
        box-shadow: var(--shadow-lg);
        transform: translateY(-3px);
        border-color: var(--c-border-2);
      }
    }
    .order-card-skel {
      background: var(--c-surface); padding: 0;
      border-radius: var(--card-radius); overflow: hidden;
    }

    /* Strip */
    .order-strip { height: 4px; }
    .strip-wedding     { background: var(--grad-rose); }
    .strip-engagement  { background: var(--grad-brand); }
    .strip-pre_wedding { background: var(--grad-cool); }
    .strip-birthday    { background: var(--grad-amber); }
    .strip-maternity   { background: var(--grad-green); }
    .strip-corporate   { background: var(--grad-blue); }
    .strip-portrait    { background: linear-gradient(135deg,#8b5cf6,#ec4899); }
    .strip-other       { background: linear-gradient(135deg,#64748b,#94a3b8); }

    .order-body { padding: var(--card-pad-sm) var(--card-pad); flex: 1; display: flex; flex-direction: column; }

    /* Top */
    .order-top { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
    .order-meta { flex: 1; min-width: 0; }
    .client-name { font-size: 14px; font-weight: 700; color: var(--c-text); line-height: 1.3; }
    .order-num   { font-size: 11px; color: var(--c-text-3); font-weight: 500; margin-top: 2px; }

    /* Chips */
    .order-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 14px; }
    .detail-chip {
      display: flex; align-items: center; gap: 4px;
      padding: 3px 9px; background: var(--c-surface-2); border: 1px solid var(--c-border);
      border-radius: var(--r-full); font-size: 11px; font-weight: 500; color: var(--c-text-2);
      mat-icon { font-size: 12px; width: 12px; height: 12px; }
    }

    /* Workflow bar */
    .workflow-bar {
      display: flex; gap: 2px; margin-bottom: 5px;
    }
    .wb-seg {
      flex: 1; height: 4px; border-radius: var(--r-full);
      background: var(--c-surface-2);
      transition: background var(--t-base);
      &.done   { background: var(--success); }
      &.active { background: var(--brand); }
    }
    .workflow-label { font-size: 10.5px; color: var(--c-text-3); font-weight: 500; margin-bottom: 14px; }

    /* Footer */
    .order-footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: var(--sp-1); }
    .amt-total { font-size: 17px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; }
    .amt-due {
      font-size: 11px; color: var(--warning-text); font-weight: 600; margin-top: 2px;
    }
    .amt-paid {
      display: flex; align-items: center; gap: 3px;
      font-size: 11px; color: var(--success-text); font-weight: 600; margin-top: 2px;
      mat-icon { font-size: 12px; width: 12px; height: 12px; }
    }

    .order-actions { display: flex; gap: 6px; }
    .act-btn {
      width: 34px; height: 34px; border-radius: var(--r-md);
      background: var(--c-surface-2); border: 1px solid var(--c-border);
      display: flex; align-items: center; justify-content: center;
      text-decoration: none; color: var(--c-text-2);
      transition: all var(--t-fast); cursor: pointer;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:hover { background: var(--brand-alpha); color: var(--brand-text); border-color: rgba(99,102,241,0.3); }
    }
  `]
})
export class OrdersListComponent implements OnInit {
  orders: OrderSummary[] = [];
  totalElements = 0; totalPages = 1; page = 0;
  loading = true;
  skeletons = Array(6).fill(0);

  searchCtrl    = new FormControl('');
  eventTypeCtrl = new FormControl('');
  filterForm    = new FormGroup({ status: new FormControl('') });

  eventTypes: EventType[] = ['WEDDING','ENGAGEMENT','PRE_WEDDING','BIRTHDAY','MATERNITY','CORPORATE','PORTRAIT','OTHER'];

  statusFilters = [
    { value: '', label: 'All' },
    { value: 'CONFIRMED', label: 'Confirmed' },
    { value: 'EDITING', label: 'Editing' },
    { value: 'SELECTION_PENDING', label: 'Selection' },
    { value: 'DELIVERED', label: 'Delivered' }
  ];

  workflowSteps = [
    { step: 1, label: 'Confirmed'  }, { step: 2, label: 'Shoot'     }, { step: 3, label: 'Copied'    },
    { step: 4, label: 'Selection'  }, { step: 5, label: 'Editing'   }, { step: 6, label: 'Edit Done' },
    { step: 7, label: 'Album'      }, { step: 8, label: 'Printing'  }, { step: 9, label: 'Delivered' }
  ];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.load();
    this.filterForm.valueChanges.subscribe(() => { this.page = 0; this.load(); });
    this.eventTypeCtrl.valueChanges.subscribe(() => { this.page = 0; this.load(); });
  }

  load() {
    this.loading = true;
    const { status } = this.filterForm.value;
    this.api.getOrders({
      page: this.page, size: 12,
      status: status || undefined,
      eventType: this.eventTypeCtrl.value || undefined
    }).subscribe(r => {
      this.orders = r.content;
      this.totalElements = r.totalElements;
      this.totalPages = r.totalPages;
      this.loading = false;
    });
  }

  setStatus(v: string) { this.filterForm.patchValue({ status: v }); }
  onPage(p: number) { this.page = p; this.load(); }

  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }

  formatStatus(s: string): string {
    const m: Record<string,string> = {
      INQUIRY:'Inquiry', CONFIRMED:'Confirmed', SHOOT_COMPLETED:'Shoot Done',
      SELECTION_PENDING:'Selection', EDITING:'Editing', ALBUM_DESIGNING:'Album',
      PRINTING:'Printing', DELIVERED:'Delivered', CANCELLED:'Cancelled'
    };
    return m[s] || s;
  }

  getOrderStep(status: string): number {
    const m: Record<string,number> = {
      INQUIRY:0, CONFIRMED:1, SHOOT_COMPLETED:2, SELECTION_PENDING:3,
      EDITING:4, ALBUM_DESIGNING:6, PRINTING:7, DELIVERED:9
    };
    return m[status] ?? 0;
  }

  eventIcon(t: string): string {
    const m: Record<string,string> = {
      WEDDING:'favorite', ENGAGEMENT:'diamond', PRE_WEDDING:'photo_camera',
      BIRTHDAY:'cake', MATERNITY:'pregnant_woman', CORPORATE: 'business', PORTRAIT: 'portrait', OTHER:'event'
    };
    return m[t] || 'event';
  }
}
