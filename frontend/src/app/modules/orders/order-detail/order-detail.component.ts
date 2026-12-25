import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Order, Payment } from '../../../shared/models/order.models';
import { Invoice } from '../../../shared/models/invoice.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, MatIconModule, HumanizePipe],
  template: `
    <div class="page-wrapper">
      <a routerLink="/orders" class="back-link"><mat-icon>arrow_back</mat-icon> Bookings</a>
      @if (order) {
        <div class="page-header">
          <div>
            <div class="title-row">
              <h1 class="page-title">{{ order.orderNumber }}</h1>
              <span class="badge" [class]="'status-' + order.status.toLowerCase()">{{ order.status | humanize }}</span>
            </div>
            <p class="page-subtitle">{{ order.client.name }} · {{ order.eventType | humanize }} · {{ order.eventDate | date:'d MMM y' }}</p>
          </div>
          <a class="btn-primary" [routerLink]="['/orders', order.id, 'edit']"><mat-icon>edit</mat-icon> Edit</a>
        </div>

        <div class="actions">
          <a class="btn-secondary btn-sm" routerLink="/photos" [queryParams]="{ orderId: order.id }"><mat-icon>photo_library</mat-icon> Photos</a>
          <a class="btn-secondary btn-sm" routerLink="/workflow" [queryParams]="{ orderId: order.id }"><mat-icon>timeline</mat-icon> Workflow</a>
          <a class="btn-secondary btn-sm" routerLink="/highlight-reels" [queryParams]="{ orderId: order.id, orderLabel: order.orderNumber + ' — ' + order.client.name }"><mat-icon>movie</mat-icon> Highlight Reel</a>
          @if (order.driveFolderLink) {
            <a class="btn-secondary btn-sm" [href]="order.driveFolderLink" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> Open in Drive</a>
          }
          <button class="btn-secondary btn-sm" [disabled]="pushingToDrive" (click)="pushToDrive()">
            <mat-icon>cloud_upload</mat-icon> {{ order.driveFolderLink ? 'Re-push to Drive' : 'Push to Drive' }}
          </button>
          @if (auth.canSeeFinance()) {
            <button class="btn-secondary btn-sm" [disabled]="invoiceBusy" (click)="invoice ? downloadInvoice() : generateInvoice()">
              <mat-icon>receipt_long</mat-icon> {{ invoice ? 'Download GST Invoice' : 'Generate GST Invoice' }}
            </button>
          }
        </div>

        <div class="grid-3">
          <section class="card card-body">
            <h2 class="card-title">Client</h2>
            <dl class="info-list">
              <div><dt>Name</dt><dd><a class="text-link" [routerLink]="['/clients', order.client.id]">{{ order.client.name }}</a></dd></div>
              <div><dt>Mobile</dt><dd>{{ order.client.mobile }}</dd></div>
              <div><dt>Email</dt><dd>{{ order.client.email || 'Not provided' }}</dd></div>
            </dl>
          </section>

          <section class="card card-body">
            <h2 class="card-title">Event Details</h2>
            <dl class="info-list">
              <div><dt>Event</dt><dd>{{ order.eventType | humanize }}</dd></div>
              <div><dt>Date</dt><dd>{{ order.eventDate | date:'d MMM y' }}</dd></div>
              <div><dt>Location</dt><dd>{{ order.location || 'Not set' }}</dd></div>
              <div><dt>Venue</dt><dd>{{ order.venue || 'Not set' }}</dd></div>
              <div><dt>Package</dt><dd>{{ order.packageName || 'None' }}</dd></div>
            </dl>
          </section>

          <section class="card card-body">
            <h2 class="card-title">Payment Summary</h2>
            <div class="amount-row"><span>Total amount</span><strong>{{ (order.totalAmount || 0) | currency:'INR':'₹':'1.0-0' }}</strong></div>
            <div class="amount-row"><span>Received</span><strong class="ok">{{ received | currency:'INR':'₹':'1.0-0' }}</strong></div>
            <div class="amount-row balance"><span>Balance due</span><strong [class.due]="(order.pendingAmount || 0) > 0">{{ (order.pendingAmount || 0) | currency:'INR':'₹':'1.0-0' }}</strong></div>
          </section>
        </div>

        @if (order.notes) {
          <section class="card card-body block"><h2 class="card-title">Notes</h2><p class="notes">{{ order.notes }}</p></section>
        }

        <section class="card block">
          <h2 class="card-title pay-head">
            Payments ({{ payments.length }})
            @if (auth.canSeeFinance()) {
              <a class="btn-primary btn-sm" routerLink="/payments" [queryParams]="{ orderId: order.id }"><mat-icon>add</mat-icon> Record Payment</a>
            }
          </h2>
          @for (p of payments; track p.id) {
            <div class="payment-row">
              <div>
                <strong>{{ p.amount | currency:'INR':'₹':'1.0-0' }}</strong>
                <div class="muted text-sm">{{ p.paymentMode | humanize }} · {{ p.paymentDate | date:'d MMM y' }}{{ p.transactionId ? ' · Ref ' + p.transactionId : '' }}</div>
              </div>
              <span class="badge" [class]="'status-' + p.status.toLowerCase()">{{ p.status | humanize }}</span>
            </div>
          } @empty {
            <div class="empty-state" style="padding:32px"><p>No payments recorded yet</p></div>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .page-header { margin-bottom: var(--sp-2); }
    .actions { display: flex; flex-wrap: wrap; gap: var(--sp-1); margin-bottom: var(--sp-3); }
    .block { margin-top: var(--card-gap); }
    .text-link { color: var(--brand-text); text-decoration: none; &:hover { text-decoration: underline; } }
    .amount-row { display: flex; justify-content: space-between; padding: 8px 0; color: var(--c-text-2); strong { color: var(--c-text); } .ok { color: var(--success-text); } .due { color: var(--danger-text); } }
    .balance { border-top: 1px solid var(--c-border); font-weight: 600; margin-top: 4px; padding-top: 12px; }
    .notes { white-space: pre-line; }
    .pay-head { padding: var(--card-pad) var(--card-pad) 0; }
    .payment-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px var(--card-pad); border-top: 1px solid var(--c-border); }
  `]
})
export class OrderDetailComponent implements OnInit {
  order?: Order;
  payments: Payment[] = [];
  pushingToDrive = false;
  invoice?: Invoice;
  invoiceBusy = false;

  constructor(private api: ApiService, public auth: AuthService, private route: ActivatedRoute, private toastr: ToastrService) {}

  ngOnInit(): void {
    const id = +this.route.snapshot.params['id'];
    this.api.getOrder(id).subscribe(o => this.order = o);
    this.api.getPaymentsByOrder(id).subscribe(p => this.payments = p);
    if (this.auth.canSeeFinance()) {
      this.api.getInvoiceByOrder(id).subscribe(inv => this.invoice = inv);
    }
  }

  get received(): number {
    return (this.order?.totalAmount || 0) - (this.order?.pendingAmount || 0);
  }

  pushToDrive(): void {
    if (!this.order) return;
    this.pushingToDrive = true;
    this.api.pushOrderToDrive(this.order.id).subscribe({
      next: res => {
        this.pushingToDrive = false;
        if (this.order) {
          this.order.driveFolderLink = res.folderLink;
          this.order.driveFolderId = res.folderId;
        }
        this.toastr.success(`Pushed ${res.uploaded} photo(s) to Drive${res.failed ? `, ${res.failed} failed` : ''}`);
      },
      error: () => { this.pushingToDrive = false; }
    });
  }

  generateInvoice(): void {
    if (!this.order) return;
    this.invoiceBusy = true;
    this.api.generateInvoice(this.order.id).subscribe({
      next: inv => {
        this.invoice = inv;
        this.invoiceBusy = false;
        this.downloadInvoice();
      },
      error: () => { this.invoiceBusy = false; }
    });
  }

  downloadInvoice(): void {
    if (!this.order) return;
    this.invoiceBusy = true;
    this.api.downloadInvoicePdf(this.order.id).subscribe({
      next: blob => {
        this.invoiceBusy = false;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${this.order!.orderNumber}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => { this.invoiceBusy = false; this.toastr.error('Could not download invoice'); }
    });
  }
}
