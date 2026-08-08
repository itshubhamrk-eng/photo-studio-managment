import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTabsModule } from '@angular/material/tabs';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, ReactiveFormsModule, MatCardModule,
    MatButtonModule, MatIconModule, MatTableModule, MatFormFieldModule, MatSelectModule,
    MatDatepickerModule, MatNativeDateModule, MatTabsModule, BaseChartDirective],
  template: `
    <div class="page-header">
      <h1>Reports & Analytics</h1>
      <div class="flex flex-gap-8">
        <button mat-stroked-button (click)="exportPdf()"><mat-icon>picture_as_pdf</mat-icon> PDF</button>
        <button mat-stroked-button (click)="exportExcel()"><mat-icon>table_chart</mat-icon> Excel</button>
      </div>
    </div>

    <!-- Filters -->
    <mat-card style="margin-bottom:16px">
      <mat-card-content>
        <form [formGroup]="filterForm" class="filter-form">
          <mat-form-field appearance="outline">
            <mat-label>Year</mat-label>
            <mat-select formControlName="year">
              @for (y of years; track y) { <mat-option [value]="y">{{ y }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Month</mat-label>
            <mat-select formControlName="month">
              <mat-option value="">All Months</mat-option>
              @for (m of months; track m.value) { <mat-option [value]="m.value">{{ m.label }}</mat-option> }
            </mat-select>
          </mat-form-field>
          <button mat-raised-button color="primary" (click)="loadData()">Apply</button>
        </form>
      </mat-card-content>
    </mat-card>

    <mat-tab-group>
      <mat-tab label="Revenue Overview">
        <div class="tab-content">
          <div class="summary-cards">
            <mat-card class="stat-card" style="background:#e8f5e9">
              <div class="stat-value">{{ stats?.monthlyRevenue | currency:'INR':'symbol':'1.0-0' }}</div>
              <div class="stat-label">Total Revenue</div>
            </mat-card>
            <mat-card class="stat-card" style="background:#ffebee">
              <div class="stat-value">{{ stats?.monthlyExpenses | currency:'INR':'symbol':'1.0-0' }}</div>
              <div class="stat-label">Total Expenses</div>
            </mat-card>
            <mat-card class="stat-card" style="background:#e3f2fd">
              <div class="stat-value">{{ stats?.monthlyProfit | currency:'INR':'symbol':'1.0-0' }}</div>
              <div class="stat-label">Net Profit</div>
            </mat-card>
            <mat-card class="stat-card" style="background:#fff3e0">
              <div class="stat-value">{{ stats?.pendingPayments | currency:'INR':'symbol':'1.0-0' }}</div>
              <div class="stat-label">Pending Dues</div>
            </mat-card>
          </div>
          @if (revenueChart) {
            <mat-card>
              <mat-card-content>
                <canvas baseChart [data]="revenueChart" type="bar" height="120"></canvas>
              </mat-card-content>
            </mat-card>
          }
        </div>
      </mat-tab>

      <mat-tab label="Booking Report">
        <div class="tab-content">
          <div class="summary-cards">
            <mat-card class="stat-card" style="background:#e8f5e9">
              <div class="stat-value">{{ stats?.totalOrders ?? 0 }}</div>
              <div class="stat-label">Total Bookings</div>
            </mat-card>
            <mat-card class="stat-card" style="background:#e3f2fd">
              <div class="stat-value">{{ stats?.activeOrders ?? 0 }}</div>
              <div class="stat-label">Active Orders</div>
            </mat-card>
          </div>
        </div>
      </mat-tab>
    </mat-tab-group>
  `,
  styles: [`
    .filter-form { display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start; }
    .filter-form mat-form-field { min-width: 160px; }
    .tab-content { padding: 16px 0; }
    .summary-cards { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; margin-bottom: 16px; }
    @media (max-width: 768px) { .summary-cards { grid-template-columns: 1fr 1fr; } }
  `]
})
export class ReportsComponent implements OnInit {
  stats: any = null;
  revenueChart: ChartData<'bar'> | null = null;
  currentYear = new Date().getFullYear();

  filterForm: FormGroup;
  years = [this.currentYear, this.currentYear - 1, this.currentYear - 2];
  months = [
    { value: 1, label: 'January' }, { value: 2, label: 'February' },
    { value: 3, label: 'March' }, { value: 4, label: 'April' },
    { value: 5, label: 'May' }, { value: 6, label: 'June' },
    { value: 7, label: 'July' }, { value: 8, label: 'August' },
    { value: 9, label: 'September' }, { value: 10, label: 'October' },
    { value: 11, label: 'November' }, { value: 12, label: 'December' }
  ];

  constructor(private api: ApiService, private fb: FormBuilder) {
    this.filterForm = this.fb.group({ year: [this.currentYear], month: [''] });
  }

  ngOnInit(): void { this.loadData(); }

  loadData(): void {
    const year = this.filterForm.value.year;
    this.api.getDashboardStats().subscribe(s => this.stats = s);
    this.api.getRevenueChart(year).subscribe(chart => {
      this.revenueChart = {
        labels: chart.months,
        datasets: [
          { label: 'Revenue', data: chart.revenue, backgroundColor: '#4caf50' },
          { label: 'Expenses', data: chart.expenses, backgroundColor: '#f44336' }
        ]
      };
    });
  }

  exportPdf(): void { alert('PDF export — integrate iText or JasperReports on backend'); }
  exportExcel(): void { alert('Excel export — integrate Apache POI on backend'); }
}
