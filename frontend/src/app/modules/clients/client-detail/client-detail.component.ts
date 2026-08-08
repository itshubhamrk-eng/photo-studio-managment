import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { ApiService } from '../../../core/services/api.service';
import { Client, OrderSummary } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-client-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatCardModule, MatButtonModule, MatIconModule, MatChipsModule, MatDividerModule, HumanizePipe],
  template: `
    <div class="page-header">
      <div>
        <button mat-button routerLink="/clients"><mat-icon>arrow_back</mat-icon> Clients</button>
        <h1>{{ client?.name }}</h1>
      </div>
      <button mat-raised-button color="primary" [routerLink]="['/clients', client?.id, 'edit']">
        <mat-icon>edit</mat-icon> Edit Client
      </button>
    </div>

    @if (client) {
      <div class="detail-grid">
        <mat-card>
          <mat-card-header><mat-card-title>Contact Information</mat-card-title></mat-card-header>
          <mat-card-content>
            <div class="info-row"><mat-icon>phone</mat-icon> {{ client.mobile }}</div>
            <div class="info-row"><mat-icon>email</mat-icon> {{ client.email || 'Not provided' }}</div>
            <div class="info-row"><mat-icon>location_on</mat-icon> {{ client.address || 'Not provided' }}</div>
            <div class="info-row"><mat-icon>location_city</mat-icon> {{ client.city }}{{ client.state ? ', ' + client.state : '' }} {{ client.pincode }}</div>
            @if (client.notes) {
              <mat-divider style="margin: 12px 0" />
              <div><strong>Notes:</strong> {{ client.notes }}</div>
            }
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Order History ({{ orders.length }})</mat-card-title>
            <div style="flex:1;display:flex;justify-content:flex-end">
              <button mat-button color="primary" routerLink="/orders/new">+ New Order</button>
            </div>
          </mat-card-header>
          <mat-card-content>
            @for (order of orders; track order.id) {
              <div class="order-item" [routerLink]="['/orders', order.id]">
                <div>
                  <strong>{{ order.orderNumber }}</strong>
                  <span class="event-type">{{ order.eventType | humanize }}</span>
                </div>
                <div class="order-meta">
                  <span>{{ order.eventDate }}</span>
                  <span class="status-chip" [class]="'status-' + order.status.toLowerCase()">
                    {{ order.status | humanize }}
                  </span>
                </div>
              </div>
            }
            @if (orders.length === 0) {
              <div class="empty">No orders yet</div>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [`
    .detail-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 16px; }
    .info-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
    .order-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #eee; cursor: pointer; }
    .order-item:hover { background: #f5f5f5; }
    .order-meta { display: flex; gap: 12px; align-items: center; }
    .event-type { font-size: 12px; opacity: 0.6; margin-left: 8px; }
    .empty { text-align: center; padding: 24px; opacity: 0.5; }
    @media (max-width: 768px) { .detail-grid { grid-template-columns: 1fr; } }
  `]
})
export class ClientDetailComponent implements OnInit {
  client?: Client;
  orders: OrderSummary[] = [];

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const id = +this.route.snapshot.params['id'];
    this.api.getClient(id).subscribe(c => this.client = c);
    this.api.getOrders({ clientId: id }).subscribe(r => this.orders = r.content);
  }
}
