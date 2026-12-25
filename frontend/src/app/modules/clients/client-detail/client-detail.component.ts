import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../../core/services/api.service';
import { Client, OrderSummary } from '../../../shared/models/order.models';
import { HumanizePipe } from '../../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-client-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, MatIconModule, HumanizePipe],
  template: `
    <div class="page-wrapper">
      <a routerLink="/clients" class="back-link"><mat-icon>arrow_back</mat-icon> Clients</a>
      @if (client) {
        <div class="page-header">
          <div>
            <h1 class="page-title">{{ client.name }}</h1>
            <p class="page-subtitle">{{ client.mobile }}{{ client.city ? ' · ' + client.city : '' }}</p>
          </div>
          <a class="btn-primary" [routerLink]="['/clients', client.id, 'edit']"><mat-icon>edit</mat-icon> Edit Client</a>
        </div>

        <div class="detail-grid">
          <section class="card card-body">
            <h2 class="card-title">Contact Information</h2>
            <dl class="info-list">
              <div><dt>Mobile</dt><dd>{{ client.mobile }}</dd></div>
              <div><dt>Email</dt><dd>{{ client.email || 'Not provided' }}</dd></div>
              <div><dt>Address</dt><dd>{{ address || 'Not provided' }}</dd></div>
              @if (client.notes) { <div><dt>Notes</dt><dd>{{ client.notes }}</dd></div> }
            </dl>
          </section>

          <section class="card">
            <h2 class="card-title history-head">
              Bookings ({{ total }})
              <a class="btn-secondary btn-sm" routerLink="/orders/new" [queryParams]="{ clientId: client.id }"><mat-icon>add</mat-icon> New Booking</a>
            </h2>
            @for (order of orders; track order.id) {
              <a class="order-item" [routerLink]="['/orders', order.id]">
                <div>
                  <strong>{{ order.orderNumber }}</strong>
                  <div class="muted text-sm">{{ order.eventType | humanize }} · {{ order.eventDate | date:'d MMM y' }}</div>
                </div>
                <span class="badge" [class]="'status-' + order.status.toLowerCase()">{{ order.status | humanize }}</span>
              </a>
            } @empty {
              <div class="empty-state" style="padding:32px"><p>No bookings yet</p></div>
            }
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .detail-grid { display: grid; grid-template-columns: 1fr 2fr; gap: var(--card-gap); align-items: start; }
    .info-list { grid-template-columns: 1fr; }
    .history-head { padding: var(--card-pad) var(--card-pad) 0; }
    .order-item { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px var(--card-pad); border-top: 1px solid var(--c-border); color: var(--c-text); text-decoration: none; }
    .order-item:hover { background: var(--c-surface-2); }
    @media (max-width: 900px) { .detail-grid { grid-template-columns: 1fr; } }
  `]
})
export class ClientDetailComponent implements OnInit {
  client?: Client;
  orders: OrderSummary[] = [];
  total = 0;

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  get address(): string {
    const c = this.client;
    return [c?.address, c?.city, c?.state, c?.pincode].filter(Boolean).join(', ');
  }

  ngOnInit(): void {
    const id = +this.route.snapshot.params['id'];
    this.api.getClient(id).subscribe(c => this.client = c);
    this.api.getOrders({ clientId: id, size: 50 }).subscribe(r => { this.orders = r.content; this.total = r.totalElements; });
  }
}
