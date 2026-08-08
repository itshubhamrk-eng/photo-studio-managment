import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../../core/services/api.service';
import { Order, Payment, WorkflowStatus } from '../../../shared/models/order.models';
import { Invoice } from '../../../shared/models/invoice.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, MatCardModule,
    MatButtonModule, MatIconModule, MatTabsModule, MatDividerModule, MatChipsModule, HumanizePipe],
  template: `
    <div class="page-header">
      <div>
        <button mat-button routerLink="/orders"><mat-icon>arrow_back</mat-icon> Orders</button>
        <h1>{{ order?.orderNumber }}</h1>
        @if (order) {
          <span class="status-chip" [class]="'status-' + order.status.toLowerCase()">
            {{ order.status | humanize }}
          </span>
        }
      </div>
      @if (order) {
        <div class="flex flex-gap-8">
          <button mat-stroked-button [routerLink]="['/photos']" [queryParams]="{orderId: order.id}">
            <mat-icon>photo_library</mat-icon> Photos
          </button>
          <button mat-stroked-button [routerLink]="['/workflow']" [queryParams]="{orderId: order.id}">
            <mat-icon>timeline</mat-icon> Workflow
          </button>
          <button mat-stroked-button [routerLink]="['/highlight-reels']" [queryParams]="{orderId: order.id, orderLabel: order.orderNumber + ' — ' + order.client.name}">
            <mat-icon>movie</mat-icon> Highlight Reel
          </button>
          @if (order.driveFolderLink) {
            <a mat-stroked-button [href]="order.driveFolderLink" target="_blank" rel="noopener">
              <mat-icon>open_in_new</mat-icon> Open in Drive
            </a>
          }
          <button mat-stroked-button [disabled]="pushingToDrive" (click)="pushToDrive()">
            <mat-icon>cloud_upload</mat-icon> {{ order.driveFolderLink ? 'Re-push to Drive' : 'Push to Drive' }}
          </button>
          <button mat-stroked-button [disabled]="invoiceBusy" (click)="invoice ? downloadInvoice() : generateInvoice()">
            <mat-icon>receipt_long</mat-icon> {{ invoice ? 'Download GST Invoice' : 'Generate GST Invoice' }}
          </button>
          <button mat-raised-button color="primary" [routerLink]="['/orders', order.id, 'edit']">
            <mat-icon>edit</mat-icon> Edit
          </button>
        </div>
      }
    </div>

    @if (order) {
      <mat-tab-group>
        <mat-tab label="Overview">
          <div class="tab-content">
            <div class="detail-grid">
              <mat-card>
                <mat-card-header><mat-card-title>Client</mat-card-title></mat-card-header>
                <mat-card-content>
                  <div class="info-row"><mat-icon>person</mat-icon> {{ order.client.name }}</div>
                  <div class="info-row"><mat-icon>phone</mat-icon> {{ order.client.mobile }}</div>
                  <div class="info-row"><mat-icon>email</mat-icon> {{ order.client.email || 'N/A' }}</div>
                </mat-card-content>
              </mat-card>

              <mat-card>
                <mat-card-header><mat-card-title>Event Details</mat-card-title></mat-card-header>
                <mat-card-content>
                  <div class="info-row"><mat-icon>event</mat-icon> {{ order.eventType | humanize }} — {{ order.eventDate | date }}</div>
                  <div class="info-row"><mat-icon>location_on</mat-icon> {{ order.location || 'N/A' }}</div>
                  <div class="info-row"><mat-icon>place</mat-icon> {{ order.venue || 'N/A' }}</div>
                  <div class="info-row"><mat-icon>card_giftcard</mat-icon> {{ order.packageName || 'N/A' }}</div>
                </mat-card-content>
              </mat-card>

              <mat-card>
                <mat-card-header><mat-card-title>Payment Summary</mat-card-title></mat-card-header>
                <mat-card-content>
                  <div class="amount-row">
                    <span>Total Amount</span>
                    <strong>{{ order.totalAmount | currency:'INR':'symbol':'1.0-0' }}</strong>
                  </div>
                  <div class="amount-row">
                    <span>Advance Paid</span>
                    <span style="color:#4caf50">{{ order.advanceAmount | currency:'INR':'symbol':'1.0-0' }}</span>
                  </div>
                  <mat-divider style="margin: 8px 0" />
                  <div class="amount-row">
                    <span><strong>Balance Due</strong></span>
                    <strong style="color:#f44336">{{ order.pendingAmount | currency:'INR':'symbol':'1.0-0' }}</strong>
                  </div>
                </mat-card-content>
              </mat-card>
            </div>
            @if (order.notes) {
              <mat-card style="margin-top:16px">
                <mat-card-content><strong>Notes:</strong> {{ order.notes }}</mat-card-content>
              </mat-card>
            }
          </div>
        </mat-tab>

        <mat-tab label="Payments ({{ payments.length }})">
          <div class="tab-content">
            <div class="tab-header-actions">
              <button mat-raised-button color="primary" (click)="addPaymentDialog()">
                <mat-icon>add</mat-icon> Record Payment
              </button>
            </div>
            @for (p of payments; track p.id) {
              <mat-card style="margin-bottom:8px">
                <mat-card-content>
                  <div class="payment-row">
                    <div>
                      <strong>{{ p.amount | currency:'INR':'symbol':'1.0-0' }}</strong>
                      <span class="status-chip" [class]="'status-' + p.status.toLowerCase()" style="margin-left:8px">{{ p.status }}</span>
                    </div>
                    <div>
                      <small>{{ p.paymentMode }} — {{ p.paymentDate | date }}</small>
                      @if (p.transactionId) { <small> | Ref: {{ p.transactionId }}</small> }
                    </div>
                  </div>
                </mat-card-content>
              </mat-card>
            }
            @if (payments.length === 0) {
              <div class="empty-state">No payments recorded yet</div>
            }
          </div>
        </mat-tab>
      </mat-tab-group>
    }
  `,
  styles: [`
    .tab-content { padding: 16px 0; }
    .detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .info-row { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-size: 14px; }
    .amount-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .tab-header-actions { display: flex; justify-content: flex-end; margin-bottom: 12px; }
    .payment-row { display: flex; justify-content: space-between; align-items: center; }
    .empty-state { text-align: center; padding: 32px; opacity: 0.5; }
    @media (max-width: 768px) { .detail-grid { grid-template-columns: 1fr; } }
  `]
})
export class OrderDetailComponent implements OnInit {
  order?: Order;
  payments: Payment[] = [];
  workflow?: WorkflowStatus;
  pushingToDrive = false;
  invoice?: Invoice;
  invoiceBusy = false;

  constructor(private api: ApiService, private route: ActivatedRoute, private toastr: ToastrService) {}

  ngOnInit(): void {
    const id = +this.route.snapshot.params['id'];
    this.api.getOrder(id).subscribe(o => this.order = o);
    this.api.getPaymentsByOrder(id).subscribe(p => this.payments = p);
    this.api.getWorkflow(id).subscribe(w => this.workflow = w);
    this.api.getInvoiceByOrder(id).subscribe({
      next: inv => this.invoice = inv,
      error: () => { /* no invoice generated yet */ }
    });
  }

  addPaymentDialog(): void {
    // In production: open MatDialog with payment form
    alert('Payment dialog — implement with MatDialog');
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
