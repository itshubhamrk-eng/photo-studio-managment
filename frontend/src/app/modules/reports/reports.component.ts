import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartData, ChartOptions, registerables } from 'chart.js';
import { ApiService } from '../../core/services/api.service';
import { DashboardStats, RevenueChart } from '../../shared/models/order.models';

Chart.register(...registerables);

interface MonthRow { month: string; revenue: number; expenses: number; profit: number; }

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, FormsModule, MatIconModule, BaseChartDirective],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1 class="page-title">Reports</h1>
          <p class="page-subtitle">Income, expenses and profit · {{ periodLabel }}</p>
        </div>
        <button class="btn-secondary" [disabled]="!rows.length" (click)="exportCsv()">
          <mat-icon>download</mat-icon> Export CSV
        </button>
      </div>

      <div class="card filters">
        <div class="form-group">
          <label for="report-year">Year</label>
          <select id="report-year" class="form-control" [(ngModel)]="year" (ngModelChange)="load()">
            @for (y of years; track y) { <option [ngValue]="y">{{ y }}</option> }
          </select>
        </div>
        <div class="form-group">
          <label for="report-month">Month</label>
          <select id="report-month" class="form-control" [(ngModel)]="month">
            <option [ngValue]="0">All months</option>
            @for (m of monthNames; track m; let i = $index) { <option [ngValue]="i + 1">{{ m }}</option> }
          </select>
        </div>
      </div>

      <div class="stats-grid">
        @for (k of figures; track k.label) {
          <div class="stat-card">
            <div class="stat-icon" [style.background]="k.color"><mat-icon>{{ k.icon }}</mat-icon></div>
            <div class="stat-body">
              <div class="stat-num">{{ k.value | currency:'INR':'₹':'1.0-0' }}</div>
              <div class="stat-label">{{ k.label }}</div>
            </div>
          </div>
        }
      </div>

      <div class="card card-body block">
        <h2 class="card-title">Income and expenses by month, {{ year }}</h2>
        @if (chartData) {
          <div class="chart-wrap"><canvas baseChart [data]="chartData" [options]="chartOptions" type="bar"
            role="img" [attr.aria-label]="'Income and expenses for each month of ' + year"></canvas></div>
        }
      </div>

      <div class="card block">
        <h2 class="card-title table-title">Monthly breakdown</h2>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Expenses</th><th class="num">Profit</th></tr></thead>
            <tbody>
              @for (r of visibleRows; track r.month) {
                <tr>
                  <td>{{ r.month }}</td>
                  <td class="num">{{ r.revenue | currency:'INR':'₹':'1.0-0' }}</td>
                  <td class="num">{{ r.expenses | currency:'INR':'₹':'1.0-0' }}</td>
                  <td class="num" [class.loss]="r.profit < 0">{{ r.profit | currency:'INR':'₹':'1.0-0' }}</td>
                </tr>
              }
              @if (!month) {
                <tr class="total">
                  <td>Total</td>
                  <td class="num">{{ total.revenue | currency:'INR':'₹':'1.0-0' }}</td>
                  <td class="num">{{ total.expenses | currency:'INR':'₹':'1.0-0' }}</td>
                  <td class="num" [class.loss]="total.profit < 0">{{ total.profit | currency:'INR':'₹':'1.0-0' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (stats) {
        <div class="card card-body">
          <h2 class="card-title">Right now</h2>
          <dl class="info-list">
            <div><dt>Total bookings</dt><dd>{{ stats.totalOrders ?? 0 }}</dd></div>
            <div><dt>Active bookings</dt><dd>{{ stats.activeOrders ?? 0 }}</dd></div>
            <div><dt>Waiting for payment</dt><dd>{{ (stats.pendingPayments || 0) | currency:'INR':'₹':'1.0-0' }}</dd></div>
          </dl>
        </div>
      }
    </div>
  `,
  styles: [`
    .filters { display: flex; flex-wrap: wrap; gap: var(--sp-2); padding: var(--sp-2) var(--card-pad); margin-bottom: var(--sp-3); }
    .filters .form-group { flex: 0 1 200px; margin: 0; }
    .block { margin-bottom: var(--sp-3); }
    .chart-wrap { position: relative; height: 280px; }
    .table-title { padding: var(--card-pad) var(--card-pad) 0; }
    .num { text-align: right !important; font-variant-numeric: tabular-nums; }
    .total td { font-weight: 700; background: var(--c-surface-2); }
    .loss { color: var(--danger-text) !important; }
  `]
})
export class ReportsComponent implements OnInit {
  readonly monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];
  readonly years = [0, 1, 2, 3, 4].map(n => new Date().getFullYear() - n);

  year = this.years[0];
  month = 0;
  rows: MonthRow[] = [];
  stats?: DashboardStats;
  chartData?: ChartData<'bar'>;

  readonly chartOptions: ChartOptions<'bar'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { color: '#7c8aa0', boxWidth: 12 } } },
    scales: {
      x: { ticks: { color: '#7c8aa0' }, grid: { display: false } },
      y: {
        beginAtZero: true, grid: { color: 'rgba(148,163,184,0.2)' },
        ticks: { color: '#7c8aa0', callback: v => '₹' + Number(v).toLocaleString('en-IN') }
      }
    }
  };

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getDashboardStats().subscribe(s => this.stats = s);
    this.load();
  }

  load(): void {
    this.api.getRevenueChart(this.year).subscribe(c => this.show(c));
  }

  private show(c: RevenueChart): void {
    this.rows = this.monthNames.map((month, i) => {
      const revenue = Number(c.revenue[i] || 0), expenses = Number(c.expenses[i] || 0);
      return { month, revenue, expenses, profit: revenue - expenses };
    });
    this.chartData = {
      labels: this.monthNames.map(m => m.slice(0, 3)),
      datasets: [
        { label: 'Income', data: this.rows.map(r => r.revenue), backgroundColor: '#6366f1', borderRadius: 4 },
        { label: 'Expenses', data: this.rows.map(r => r.expenses), backgroundColor: '#f97316', borderRadius: 4 }
      ]
    };
  }

  get visibleRows(): MonthRow[] {
    return this.month ? this.rows.slice(this.month - 1, this.month) : this.rows;
  }

  get total(): MonthRow {
    return this.visibleRows.reduce((t, r) => ({
      month: 'Total', revenue: t.revenue + r.revenue, expenses: t.expenses + r.expenses, profit: t.profit + r.profit
    }), { month: 'Total', revenue: 0, expenses: 0, profit: 0 });
  }

  get periodLabel(): string {
    return this.month ? `${this.monthNames[this.month - 1]} ${this.year}` : `${this.year}`;
  }

  get figures() {
    const t = this.total;
    return [
      { label: 'Income',   value: t.revenue,  icon: 'trending_up',            color: '#4f46e5' },
      { label: 'Expenses', value: t.expenses, icon: 'receipt_long',           color: '#c2410c' },
      { label: 'Profit',   value: t.profit,   icon: 'account_balance_wallet', color: '#047857' },
    ];
  }

  exportCsv(): void {
    const lines = [['Month', 'Income', 'Expenses', 'Profit'],
      ...this.visibleRows.map(r => [r.month, r.revenue, r.expenses, r.profit])];
    if (!this.month) lines.push(['Total', this.total.revenue, this.total.expenses, this.total.profit]);
    const url = URL.createObjectURL(new Blob([lines.map(l => l.join(',')).join('\r\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `studio-report-${this.periodLabel.replace(' ', '-').toLowerCase()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url));
  }
}
