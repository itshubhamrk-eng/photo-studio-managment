import { Component, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { debounceTime } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../core/services/api.service';
import { Payment, PaymentMode, PaymentStatus, OrderSummary } from '../../shared/models/order.models';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';
import { FieldErrorComponent } from '../../shared/components/field-error/field-error.component';

interface PaymentModeOption {
  value: PaymentMode;
  label: string;
  icon: string;
  color: string;
  showRef: boolean;
  refLabel: string;
}

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [FieldErrorComponent,
    CommonModule, CurrencyPipe, DatePipe, RouterLink, ReactiveFormsModule,
    MatIconModule, MatTabsModule, MatSelectModule, MatFormFieldModule,
    MatInputModule, MatDatepickerModule, MatNativeDateModule, MatAutocompleteModule, HumanizePipe
  ],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Payments</h1>
          <p class="page-subtitle">Record and track all client payments</p>
        </div>
        <button class="btn-primary" (click)="toggleForm()">
          <mat-icon>{{ showForm() ? 'close' : 'add' }}</mat-icon>
          {{ showForm() ? 'Cancel' : 'Record Payment' }}
        </button>
      </div>

      <!-- ── Record Payment Form ─────────────────────────────── -->
      @if (showForm()) {
        <div class="record-form-card animate-fade-down">

          <div class="rfc-header">
            <div class="rfc-icon">
              <mat-icon>payments</mat-icon>
            </div>
            <div>
              <div class="heading-sm">Record New Payment</div>
              <div class="muted text-sm mt-1">Select order and enter payment details</div>
            </div>
          </div>

          <form [formGroup]="payForm" (ngSubmit)="submitPayment()">

            <!-- Step 1: Order selector -->
            <div class="form-section">
              <div class="fs-label">
                <span class="fs-step">1</span> Select Order
              </div>
              <div class="order-search-wrap">
                <mat-icon class="search-ic">search</mat-icon>
                <input aria-label="Search by order number or client name" class="search-input" [formControl]="orderSearchCtrl"
                  [matAutocomplete]="orderAuto"
                  placeholder="Search by order number or client name…">
                <mat-autocomplete #orderAuto (optionSelected)="onOrderSelected($event)">
                  @for (o of filteredOrders; track o.id) {
                    <mat-option [value]="o.id">
                      <div class="order-option">
                        <div class="oo-main">
                          <span class="oo-num">{{ o.orderNumber }}</span>
                          <span class="oo-client">{{ o.clientName }}</span>
                        </div>
                        <div class="oo-meta">
                          <span>{{ o.eventType | humanize }}</span>
                          @if ((o.pendingAmount || 0) > 0) {
                            <span class="oo-due">₹{{ o.pendingAmount | number:'1.0-0' }} due</span>
                          } @else {
                            <span class="oo-paid">Fully paid</span>
                          }
                        </div>
                      </div>
                    </mat-option>
                  }
                </mat-autocomplete>
              </div>

              <!-- Selected order info -->
              @if (selectedOrder) {
                <div class="selected-order-card">
                  <div class="soc-left">
                    <div class="soc-av avatar-gradient" style="width:38px;height:38px;font-size:13px">
                      {{ selectedOrder.clientName.charAt(0) }}
                    </div>
                    <div>
                      <div class="soc-name">{{ selectedOrder.clientName }}</div>
                      <div class="soc-order">{{ selectedOrder.orderNumber }} · {{ selectedOrder.eventType | humanize }}</div>
                    </div>
                  </div>
                  <div class="soc-right">
                    <div class="soc-total">Total: {{ selectedOrder.totalAmount | currency:'INR':'₹':'1.0-0' }}</div>
                    @if ((selectedOrder.pendingAmount || 0) > 0) {
                      <div class="soc-due">
                        <mat-icon>warning</mat-icon>
                        ₹{{ selectedOrder.pendingAmount | number:'1.0-0' }} pending
                      </div>
                    } @else {
                      <div class="soc-settled">
                        <mat-icon>check_circle</mat-icon> Fully settled
                      </div>
                    }
                  </div>
                  <button type="button" class="soc-clear" (click)="clearOrder()" aria-label="Close">
                    <mat-icon>close</mat-icon>
                  </button>
                </div>
              }
            </div>

            <!-- Step 2: Payment mode -->
            <div class="form-section">
              <div class="fs-label">
                <span class="fs-step">2</span> Payment Mode
              </div>
              <div class="mode-grid">
                @for (m of paymentModes; track m.value) {
                  <button type="button" class="mode-card"
                    [class.selected]="payForm.get('paymentMode')?.value === m.value"
                    [style.--mc]="m.color"
                    (click)="selectMode(m.value)">
                    <mat-icon class="mode-icon">{{ m.icon }}</mat-icon>
                    <span class="mode-label">{{ m.label }}</span>
                  </button>
                }
              </div>
            </div>

            <!-- Step 3: Amount + Date + Status -->
            <div class="form-section">
              <div class="fs-label">
                <span class="fs-step">3</span> Payment Details
              </div>
              <div class="details-grid">

                <div class="field-group">
                  <label class="field-label" for="payments-amount">Amount (₹) *</label>
                  <div class="amt-field">
                    <span class="amt-prefix">₹</span>
                    <input id="payments-amount" class="input-premium" style="padding-left:32px"
                      formControlName="amount" type="number" min="1"
                      placeholder="{{ (selectedOrder?.pendingAmount || 0) > 0 ? (selectedOrder?.pendingAmount | number:'1.0-0') : '0' }}">
                    <app-field-error [field]="payForm.get('amount')" label="Amount" />
                  </div>
                </div>

                <div class="field-group">
                  <label class="field-label">{{ payForm.value.status === 'PENDING' ? 'Due Date' : 'Payment Date' }} *</label>
                  <mat-form-field appearance="outline" style="width:100%">
                    <input matInput aria-label="Date" [matDatepicker]="datePicker" formControlName="paymentDate">
                    <mat-datepicker-toggle matSuffix [for]="datePicker" />
                    <mat-datepicker #datePicker />
                  </mat-form-field>
                </div>

                <div class="field-group">
                  <label class="field-label">Status *</label>
                  <mat-form-field appearance="outline" style="width:100%">
                    <mat-select aria-label="Status" formControlName="status">
                      <mat-option value="PAID">
                        <span class="status-opt paid">Paid</span>
                      </mat-option>
                      <mat-option value="PENDING">
                        <span class="status-opt pending">Pending</span>
                      </mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>

                <!-- Reference field (shown for non-cash modes) -->
                @if (showRefField) {
                  <div class="field-group">
                    <label class="field-label" for="payments-ref">{{ currentRefLabel }}</label>
                    <input id="payments-ref" class="input-premium" formControlName="transactionId"
                      [placeholder]="currentRefPlaceholder">
                  </div>
                }

                <div class="field-group">
                  <label class="field-label" for="payments-receipt-no-optional">Receipt No. <span class="opt-tag">optional</span></label>
                  <input id="payments-receipt-no-optional" class="input-premium" formControlName="receiptNumber"
                    placeholder="e.g. RCP-2026-001">
                </div>

                <div class="field-group" style="grid-column: 1 / -1">
                  <label class="field-label" for="payments-notes-optional">Notes <span class="opt-tag">optional</span></label>
                  <input id="payments-notes-optional" class="input-premium" formControlName="notes"
                    placeholder="Any additional notes…">
                </div>

              </div>
            </div>

            <!-- Submit -->
            <div class="form-submit">
              <button type="button" class="btn-ghost" (click)="toggleForm()">Cancel</button>
              <button type="submit" class="btn-primary btn-lg"
                [disabled]="payForm.invalid || !payForm.get('paymentMode')?.value || submitting">
                @if (submitting) {
                  <mat-icon class="spin-icon">hourglass_empty</mat-icon>
                  Saving…
                } @else {
                  <mat-icon>check</mat-icon>
                  Record Payment
                }
              </button>
            </div>

          </form>
        </div>
      }

      <!-- ── KPI Cards ──────────────────────────────────────── -->
      <div class="pay-kpi-grid stagger-children animate-fade-up">

        <div class="pay-kpi-card">
          <div class="pkc-icon" style="background:var(--grad-rose)">
            <mat-icon>warning_amber</mat-icon>
          </div>
          <div class="pkc-body">
            <div class="pkc-value" style="color:var(--danger-text)">{{ overduePayments.length }}</div>
            <div class="pkc-label">Overdue</div>
          </div>
          <div class="pkc-decor" style="background:var(--danger)"></div>
        </div>

        <div class="pay-kpi-card">
          <div class="pkc-icon" style="background:var(--grad-green)">
            <mat-icon>currency_rupee</mat-icon>
          </div>
          <div class="pkc-body">
            <div class="pkc-value" style="color:var(--success-text)">{{ recentPayments.length }}</div>
            <div class="pkc-label">Recent Payments</div>
          </div>
          <div class="pkc-decor" style="background:var(--success)"></div>
        </div>

        <div class="pay-kpi-card">
          <div class="pkc-icon" style="background:linear-gradient(135deg,#ef4444,#dc2626)">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <div class="pkc-body">
            <div class="pkc-value" style="color:var(--danger-text)">{{ overdueTotal | currency:'INR':'₹':'1.0-0' }}</div>
            <div class="pkc-label">Total Overdue</div>
          </div>
          <div class="pkc-decor" style="background:var(--danger)"></div>
        </div>

      </div>

      <!-- ── Tabs ───────────────────────────────────────────── -->
      <mat-tab-group class="animate-fade-up">

        <!-- Recent payments tab -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">receipt_long</mat-icon>
            Recent Payments
            @if (recentPayments.length > 0) {
              <span class="tab-pill success">{{ recentPayments.length }}</span>
            }
          </ng-template>
          <div class="tab-content">
            @if (recentPayments.length === 0) {
              <div class="empty-state">
                <div class="empty-icon"><mat-icon>receipt_long</mat-icon></div>
                <h3>No payments recorded yet</h3>
                <p>Click "Record Payment" above to add the first payment entry.</p>
              </div>
            } @else {
              <div class="pay-list">
                @for (p of recentPayments; track p.id) {
                  <div class="pay-entry animate-fade-up">
                    <div class="pe-mode" [style.background]="getModeColor(p.paymentMode)">
                      <mat-icon>{{ getModeIcon(p.paymentMode) }}</mat-icon>
                    </div>
                    <div class="pe-info">
                      <div class="pe-client">{{ p.clientName }}</div>
                      <div class="pe-meta">
                        <a [routerLink]="['/orders', p.orderId]" class="pe-order">{{ p.orderNumber }}</a>
                        <span class="pe-dot">·</span>
                        <span>{{ getModeLabel(p.paymentMode) }}</span>
                        @if (p.transactionId) {
                          <span class="pe-dot">·</span>
                          <span class="pe-ref">{{ p.transactionId }}</span>
                        }
                      </div>
                      @if (p.notes) {
                        <div class="pe-notes">{{ p.notes }}</div>
                      }
                    </div>
                    <div class="pe-right">
                      <div class="pe-amount">{{ p.amount | currency:'INR':'₹':'1.0-0' }}</div>
                      <div class="pe-date">{{ p.paymentDate | date:'d MMM y' }}</div>
                      <span class="badge" [class]="'status-' + (p.status || 'paid').toLowerCase()">
                        {{ p.status | titlecase }}
                      </span>
                    </div>
                    <button class="pe-del" (click)="deletePayment(p)" title="Delete" aria-label="Delete">
                      <mat-icon>delete_outline</mat-icon>
                    </button>
                  </div>
                }
              </div>
            }
          </div>
        </mat-tab>

        <!-- Overdue tab -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">warning_amber</mat-icon>
            Overdue
            @if (overduePayments.length > 0) {
              <span class="tab-pill danger">{{ overduePayments.length }}</span>
            }
          </ng-template>
          <div class="tab-content">
            @if (overduePayments.length === 0) {
              <div class="empty-state">
                <div class="empty-icon" style="background:rgba(16,185,129,0.08)">
                  <mat-icon style="color:var(--success-text)">check_circle</mat-icon>
                </div>
                <h3>No overdue payments!</h3>
                <p>All payments are up to date.</p>
              </div>
            } @else {
              <div class="pay-list">
                @for (p of overduePayments; track p.id) {
                  <div class="pay-entry overdue animate-fade-up">
                    <div class="pe-mode" style="background:var(--grad-rose)">
                      <mat-icon>warning</mat-icon>
                    </div>
                    <div class="pe-info">
                      <div class="pe-client">{{ p.clientName }}</div>
                      <div class="pe-meta">
                        <a [routerLink]="['/orders', p.orderId]" class="pe-order">{{ p.orderNumber }}</a>
                        <span class="pe-dot">·</span>
                        <span class="pe-overdue-date">Due {{ p.dueDate | date:'d MMM y' }}</span>
                      </div>
                    </div>
                    <div class="pe-right">
                      <div class="pe-amount danger">{{ p.amount | currency:'INR':'₹':'1.0-0' }}</div>
                      <span class="badge badge-red">Overdue</span>
                      <button class="record-now-btn" (click)="recordForOrder(p.orderId)">
                        <mat-icon>add</mat-icon> Record
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </mat-tab>

      </mat-tab-group>

    </div>
  `,
  styles: [`
    /* ── Record Form ──────────────────────────────────────── */
    .record-form-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-2xl); padding: 28px; margin-bottom: 28px;
      box-shadow: var(--shadow-lg);
    }

    .rfc-header {
      display: flex; align-items: center; gap: 14px; margin-bottom: 28px;
      padding-bottom: 20px; border-bottom: 1px solid var(--c-border);
    }
    .rfc-icon {
      width: 48px; height: 48px; border-radius: var(--r-xl);
      background: var(--grad-brand); display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; box-shadow: var(--shadow-brand);
      mat-icon { font-size: 24px; color: white; }
    }

    /* Form sections */
    .form-section {
      margin-bottom: 24px;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--c-border);
      &:last-of-type { border-bottom: none; margin-bottom: 0; }
    }
    .fs-label {
      display: flex; align-items: center; gap: 10px;
      font-size: 13px; font-weight: 700; color: var(--c-text);
      margin-bottom: 14px;
    }
    .fs-step {
      width: 22px; height: 22px; border-radius: 50%;
      background: var(--grad-brand); color: white;
      font-size: 11px; font-weight: 800;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    /* Order search */
    .order-search-wrap { position: relative; max-width: 480px; margin-bottom: 12px; }
    .search-ic {
      position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
      font-size: 18px; color: var(--c-text-3); pointer-events: none;
    }
    .search-input {
      width: 100%; padding: 11px 12px 11px 40px;
      background: var(--c-surface); border: 1.5px solid var(--c-border);
      border-radius: var(--r-md); font-size: 14px; color: var(--c-text);
      outline: none; font-family: 'Plus Jakarta Sans', sans-serif;
      transition: border-color var(--t-fast), box-shadow var(--t-fast);
      &:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
      &::placeholder { color: var(--c-text-3); }
    }

    /* Order autocomplete options */
    .order-option { display: flex; flex-direction: column; gap: 2px; padding: 2px 0; }
    .oo-main { display: flex; gap: 8px; align-items: center; }
    .oo-num    { font-size: 13px; font-weight: 700; color: var(--c-text); }
    .oo-client { font-size: 12px; color: var(--c-text-2); }
    .oo-meta   { display: flex; gap: 8px; font-size: 11px; color: var(--c-text-3); }
    .oo-due    { color: var(--warning-text); font-weight: 600; }
    .oo-paid   { color: var(--success-text); font-weight: 600; }

    /* Selected order card */
    .selected-order-card {
      display: flex; align-items: center; gap: 12px;
      background: var(--brand-alpha); border: 1.5px solid rgba(99,102,241,0.25);
      border-radius: var(--r-xl); padding: 12px 16px; max-width: 580px;
    }
    .soc-left { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
    .soc-av { border-radius: var(--r-md) !important; }
    .soc-name  { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .soc-order { font-size: 12px; color: var(--c-text-2); margin-top: 1px; }
    .soc-right { text-align: right; flex-shrink: 0; }
    .soc-total { font-size: 12px; color: var(--c-text-2); font-weight: 500; }
    .soc-due {
      display: flex; align-items: center; gap: 3px;
      font-size: 13px; font-weight: 700; color: var(--warning-text); margin-top: 2px;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .soc-settled {
      display: flex; align-items: center; gap: 3px;
      font-size: 13px; font-weight: 700; color: var(--success-text); margin-top: 2px;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .soc-clear {
      width: 28px; height: 28px; border: none; background: transparent;
      border-radius: 50%; cursor: pointer; color: var(--c-text-3);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; transition: all var(--t-fast);
      mat-icon { font-size: 16px; }
      &:hover { background: rgba(239,68,68,0.1); color: var(--danger-text); }
    }

    /* Payment mode grid */
    .mode-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 10px;
    }
    .mode-card {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 14px 10px; border-radius: var(--r-xl);
      border: 2px solid var(--c-border); background: var(--c-surface);
      cursor: pointer; transition: all var(--t-spring);
      font-family: 'Plus Jakarta Sans', sans-serif;

      &:hover {
        border-color: var(--mc);
        background: color-mix(in srgb, var(--mc) 8%, var(--c-surface));
        transform: translateY(-2px);
        .mode-icon { transform: scale(1.1); }
      }

      &.selected {
        border-color: var(--mc);
        background: color-mix(in srgb, var(--mc) 12%, var(--c-surface));
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--mc) 20%, transparent);
        .mode-icon { color: var(--mc) !important; }
      }
    }
    .mode-icon {
      font-size: 26px; width: 26px; height: 26px;
      color: var(--c-text-2); transition: all var(--t-spring);
    }
    .mode-label { font-size: 12px; font-weight: 700; color: var(--c-text); text-align: center; }

    /* Details grid */
    .details-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 0 16px;
    }
    .amt-field { position: relative; }
    .amt-prefix {
      position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
      color: var(--c-text-2); font-weight: 600; font-size: 15px; pointer-events: none;
    }
    .opt-tag { font-size: 10px; color: var(--c-text-3); font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; margin-left: 4px; }
    .status-opt { font-size: 13px; font-weight: 600; }
    .status-opt.paid    { color: var(--success-text); }
    .status-opt.partial { color: var(--warning-text); }
    .status-opt.pending { color: var(--info-text); }

    /* Submit row */
    .form-submit {
      display: flex; gap: 12px; justify-content: flex-end;
      margin-top: 0;
    }
    .spin-icon { animation: spin-slow 1s linear infinite; }

    /* ── KPI Grid ──────────────────────────────────────────── */
    .pay-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 14px; margin-bottom: 28px;
    }
    .pay-kpi-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-xl); padding: 20px 22px;
      display: flex; align-items: center; gap: 16px;
      position: relative; overflow: hidden;
      transition: box-shadow var(--t-base), transform var(--t-base);
      &:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    }
    .pkc-icon {
      width: 48px; height: 48px; border-radius: var(--r-lg);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 24px; color: white; }
    }
    .pkc-body { flex: 1; min-width: 0; }
    .pkc-value { font-size: 26px; font-weight: 800; letter-spacing: -0.6px; line-height: 1; }
    .pkc-label { font-size: 12px; color: var(--c-text-2); font-weight: 500; margin-top: 4px; }
    .pkc-decor { position: absolute; right: -16px; top: 50%; transform: translateY(-50%); width: 72px; height: 72px; border-radius: 50%; opacity: 0.06; }

    /* ── Tabs ─────────────────────────────────────────────── */
    .tab-icon { font-size: 16px; width: 16px; height: 16px; margin-right: 6px; }
    .tab-pill {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 18px; height: 18px; border-radius: var(--r-full);
      font-size: 10px; font-weight: 700; margin-left: 6px; color: white; padding: 0 4px;
      &.danger  { background: #b91c1c; }
      &.warning { background: var(--warning); }
      &.success { background: #047857; }
    }
    .tab-content { padding-top: 20px; }
    /* A plain label sits above these fields, so Material's own label space is not needed */
    .details-grid .mat-mdc-form-field { margin-top: 0; }
    @media (max-width: 480px) {
      .record-form-card { padding: var(--sp-2); }
      .pay-entry { padding: 12px; gap: 10px; }
      .pe-del.pe-del { width: 36px; height: 36px; flex-shrink: 0; }
    }

    /* ── Payment Entries List ─────────────────────────────── */
    .pay-list { display: flex; flex-direction: column; gap: 8px; }

    .pay-entry {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-xl); padding: 14px 16px;
      display: flex; align-items: center; gap: 14px;
      transition: all var(--t-fast); position: relative;

      &:hover {
        box-shadow: var(--shadow-md); border-color: var(--c-border-2);
      }

      &.overdue { border-left: 3px solid var(--danger); }
    }

    .pe-mode {
      width: 42px; height: 42px; border-radius: var(--r-lg);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 20px; color: white; }
    }
    .pe-info { flex: 1; min-width: 0; }
    .pe-client { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .pe-meta   { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 12px; color: var(--c-text-2); margin-top: 3px; }
    .pe-order  { color: var(--brand-text); font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }
    .pe-dot    { color: var(--c-text-3); }
    .pe-ref    { font-family: monospace; font-size: 11px; color: var(--c-text-3); }
    .pe-notes  { font-size: 11px; color: var(--c-text-3); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px; }
    .pe-overdue-date { color: var(--danger-text); font-weight: 600; }

    .pe-right  { text-align: right; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 5px; }
    .pe-amount { font-size: 17px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; &.danger { color: var(--danger-text); } }
    .pe-date   { font-size: 11px; color: var(--c-text-3); font-weight: 500; }

    .pe-del {
      width: 30px; height: 30px; border-radius: var(--r-md); border: none;
      background: transparent; cursor: pointer; color: var(--c-text-3);
      display: flex; align-items: center; justify-content: center;
      transition: all var(--t-fast); flex-shrink: 0;
      mat-icon { font-size: 17px; }
      &:hover { background: rgba(239,68,68,0.1); color: var(--danger-text); }
    }

    .record-now-btn {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: var(--r-full);
      border: 1.5px solid var(--brand); background: var(--brand-alpha);
      color: var(--brand-text); font-size: 11px; font-weight: 700;
      cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif;
      transition: all var(--t-fast);
      mat-icon { font-size: 13px; }
      &:hover { background: var(--brand); color: white; }
    }
  `]
})
export class PaymentsComponent implements OnInit {

  showForm = signal(false);
  submitting = false;

  overduePayments: Payment[] = [];
  recentPayments:  Payment[] = [];
  allOrders:       OrderSummary[] = [];
  filteredOrders:  OrderSummary[] = [];
  selectedOrder:   OrderSummary | null = null;

  orderSearchCtrl = this.fb.control('');
  payForm: FormGroup;

  readonly paymentModes: PaymentModeOption[] = [
    { value: 'CASH',          label: 'Cash',          icon: 'payments',             color: '#10b981', showRef: false, refLabel: '' },
    { value: 'UPI',           label: 'UPI',           icon: 'phone_android',        color: '#6366f1', showRef: true,  refLabel: 'UPI Transaction ID' },
    { value: 'BANK_TRANSFER', label: 'Bank Transfer', icon: 'account_balance',      color: '#3b82f6', showRef: true,  refLabel: 'UTR / Reference No.' },
    { value: 'CARD',          label: 'Card',          icon: 'credit_card',          color: '#f59e0b', showRef: true,  refLabel: 'Last 4 digits / Ref' },
    { value: 'CHEQUE',        label: 'Cheque',        icon: 'receipt',              color: '#8b5cf6', showRef: true,  refLabel: 'Cheque Number' },
    { value: 'ONLINE',        label: 'Online',        icon: 'language',             color: '#06b6d4', showRef: true,  refLabel: 'Transaction ID' },
  ];

  get overdueTotal(): number { return this.overduePayments.reduce((s, p) => s + p.amount, 0); }

  get showRefField(): boolean {
    const mode = this.paymentModes.find(m => m.value === this.payForm.get('paymentMode')?.value);
    return mode?.showRef ?? false;
  }
  get currentRefLabel(): string {
    return this.paymentModes.find(m => m.value === this.payForm.get('paymentMode')?.value)?.refLabel ?? 'Reference';
  }
  get currentRefPlaceholder(): string {
    const mode = this.payForm.get('paymentMode')?.value as PaymentMode;
    const map: Partial<Record<PaymentMode, string>> = {
      UPI: 'e.g. 9876543210@okaxis', BANK_TRANSFER: 'e.g. UTR123456789',
      CARD: 'e.g. 4321', CHEQUE: 'e.g. 123456', ONLINE: 'e.g. TXN987654'
    };
    return map[mode] ?? '';
  }

  constructor(private route: ActivatedRoute, private api: ApiService, private fb: FormBuilder, private toastr: ToastrService) {
    this.payForm = this.fb.group({
      orderId:       [null, Validators.required],
      paymentMode:   [null, Validators.required],
      amount:        [null, [Validators.required, Validators.min(1)]],
      paymentDate:   [new Date(), Validators.required],
      status:        ['PAID', Validators.required],
      transactionId: [''],
      receiptNumber: [''],
      notes:         ['']
    });
  }

  ngOnInit() {
    this.loadData();
    this.loadAllOrders();

    // "Record Payment" on a booking opens this form with the booking already chosen
    const orderId = +this.route.snapshot.queryParams['orderId'];
    if (orderId) this.recordForOrder(orderId);

    this.orderSearchCtrl.valueChanges.pipe(debounceTime(200)).subscribe(q => {
      const query = (q || '').toLowerCase().trim();
      if (!query) { this.filteredOrders = this.allOrders.slice(0, 20); return; }
      this.filteredOrders = this.allOrders.filter(o =>
        o.clientName.toLowerCase().includes(query) ||
        o.orderNumber.toLowerCase().includes(query)
      ).slice(0, 15);
    });
  }

  loadData() {
    this.api.getOverduePayments().subscribe(p => this.overduePayments = p);
    this.api.getRecentPayments(50).subscribe(p => this.recentPayments = p);
  }

  loadAllOrders() {
    this.api.getOrders({ page: 0, size: 100 }).subscribe(r => {
      this.allOrders = r.content;
      this.filteredOrders = r.content.slice(0, 20);
    });
  }

  toggleForm() {
    this.showForm.update(v => !v);
    if (!this.showForm()) { this.resetForm(); }
  }

  onOrderSelected(event: any) {
    const id = event.option.value;
    const order = this.allOrders.find(o => o.id === id);
    if (!order) return;
    this.selectedOrder = order;
    this.payForm.patchValue({ orderId: id });
    if ((order.pendingAmount || 0) > 0) {
      this.payForm.patchValue({ amount: order.pendingAmount });
    }
    this.orderSearchCtrl.setValue(`${order.orderNumber} — ${order.clientName}`, { emitEvent: false });
  }

  clearOrder() {
    this.selectedOrder = null;
    this.payForm.patchValue({ orderId: null, amount: null });
    this.orderSearchCtrl.setValue('', { emitEvent: false });
    this.filteredOrders = this.allOrders.slice(0, 20);
  }

  selectMode(mode: PaymentMode) {
    this.payForm.patchValue({ paymentMode: mode });
    if (!this.paymentModes.find(m => m.value === mode)?.showRef) {
      this.payForm.patchValue({ transactionId: '' });
    }
  }

  recordForOrder(orderId: number) {
    this.showForm.set(true);
    this.api.getOrder(orderId).subscribe(o => {
      this.selectedOrder = { ...o, clientName: o.client.name } as unknown as OrderSummary;
      this.payForm.patchValue({ orderId });
      // Suggest the balance, unless an amount was typed while the booking loaded
      if (this.payForm.get('amount')!.pristine && (o.pendingAmount || 0) > 0) this.payForm.patchValue({ amount: o.pendingAmount });
      this.orderSearchCtrl.setValue(`${o.orderNumber} — ${o.client.name}`, { emitEvent: false });
    });
    setTimeout(() => document.querySelector('.record-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }

  submitPayment() {
    if (this.payForm.invalid) { this.payForm.markAllAsTouched(); return; }
    this.submitting = true;

    const value = this.payForm.value;
    const payload: Partial<Payment> = {
      orderId:       value.orderId,
      amount:        +value.amount,
      paymentMode:   value.paymentMode,
      paymentDate:   this.formatDate(value.paymentDate),
      dueDate:       value.status === 'PENDING' ? this.formatDate(value.paymentDate) : undefined,
      status:        value.status,
      transactionId: value.transactionId || undefined,
      receiptNumber: value.receiptNumber || undefined,
      notes:         value.notes || undefined
    };

    this.api.createPayment(payload).subscribe({
      next: (saved) => {
        this.toastr.success(`Payment of ₹${saved.amount.toLocaleString('en-IN')} recorded successfully`, 'Payment Recorded');
        this.loadData();
        this.loadAllOrders();
        this.resetForm();
        this.showForm.set(false);
        this.submitting = false;
      },
      error: () => { this.submitting = false; }
    });
  }

  private formatDate(d: Date | string): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }

  deletePayment(p: Payment) {
    if (!confirm(`Delete payment of ₹${p.amount.toLocaleString('en-IN')} for ${p.clientName}?`)) return;
    this.api.deletePayment(p.id).subscribe(() => {
      this.toastr.success('Payment deleted');
      this.loadData();
      this.loadAllOrders();
    });
  }

  resetForm() {
    this.payForm.reset({ paymentDate: new Date(), status: 'PAID' });
    this.selectedOrder = null;
    this.orderSearchCtrl.setValue('', { emitEvent: false });
    this.filteredOrders = this.allOrders.slice(0, 20);
  }

  getModeIcon(mode?: PaymentMode): string {
    return this.paymentModes.find(m => m.value === mode)?.icon ?? 'payments';
  }
  getModeLabel(mode?: PaymentMode): string {
    return this.paymentModes.find(m => m.value === mode)?.label ?? 'Unknown';
  }
  getModeColor(mode?: PaymentMode): string {
    const hex = this.paymentModes.find(m => m.value === mode)?.color ?? '#6366f1';
    return `linear-gradient(135deg, ${hex}, ${hex}cc)`;
  }
}
