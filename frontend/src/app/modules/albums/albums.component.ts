import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-albums',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, MatCardModule, MatTableModule, MatButtonModule, MatIconModule, MatChipsModule],
  template: `
    <div class="page-header">
      <h1>Album Management</h1>
    </div>

    <div class="info-cards">
      <mat-card class="stat-card" style="background:#e8f5e9">
        <div class="stat-value">0</div>
        <div class="stat-label">Albums Designing</div>
        <mat-icon class="stat-icon">design_services</mat-icon>
      </mat-card>
      <mat-card class="stat-card" style="background:#fff3e0">
        <div class="stat-value">0</div>
        <div class="stat-label">Sent for Printing</div>
        <mat-icon class="stat-icon">print</mat-icon>
      </mat-card>
      <mat-card class="stat-card" style="background:#e3f2fd">
        <div class="stat-value">0</div>
        <div class="stat-label">Ready to Deliver</div>
        <mat-icon class="stat-icon">inventory_2</mat-icon>
      </mat-card>
      <mat-card class="stat-card" style="background:#f3e5f5">
        <div class="stat-value">0</div>
        <div class="stat-label">Delivered</div>
        <mat-icon class="stat-icon">local_shipping</mat-icon>
      </mat-card>
    </div>

    <mat-card>
      <mat-card-header><mat-card-title>All Albums</mat-card-title></mat-card-header>
      <mat-card-content>
        <div class="empty-state">
          <mat-icon>photo_album</mat-icon>
          <p>Albums are created automatically when an order moves to Album Designing stage.</p>
          <button mat-raised-button color="primary" routerLink="/orders">View Orders</button>
        </div>
      </mat-card-content>
    </mat-card>
  `,
  styles: [`
    .info-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 16px; }
    .empty-state { text-align: center; padding: 48px; }
    .empty-state mat-icon { font-size: 64px; width: 64px; height: 64px; display: block; margin: 0 auto 16px; opacity: 0.3; }
    @media (max-width: 768px) { .info-cards { grid-template-columns: 1fr 1fr; } }
  `]
})
export class AlbumsComponent implements OnInit {
  constructor() {}
  ngOnInit(): void {}
}
