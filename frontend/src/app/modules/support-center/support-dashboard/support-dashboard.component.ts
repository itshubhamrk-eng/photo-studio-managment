import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { SupportTicketService } from '../../../core/services/support-ticket.service';
import {
  TicketSummary, TicketStats, TicketStatus, TicketPriority, TicketCategory,
  CATEGORY_LABELS, PRIORITY_COLORS, STATUS_COLORS
} from '../../../shared/models/ticket.models';

@Component({
  selector: 'app-support-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="support-wrap">

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon"><mat-icon>support_agent</mat-icon></div>
          <div>
            <h1 class="page-title">Support Center</h1>
            <p class="page-sub">Raise and track your support requests</p>
          </div>
        </div>
        <a routerLink="new" class="btn-primary">
          <mat-icon>add</mat-icon> New Ticket
        </a>
      </div>

      <!-- Stats Row -->
      @if (stats) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
              <mat-icon>confirmation_number</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.total }}</div>
              <div class="stat-label">Total Tickets</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#3b82f6,#6366f1)">
              <mat-icon>fiber_new</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.newCount + stats.openCount }}</div>
              <div class="stat-label">Open</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)">
              <mat-icon>pending</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.inProgressCount }}</div>
              <div class="stat-label">In Progress</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)">
              <mat-icon>check_circle</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.resolvedCount }}</div>
              <div class="stat-label">Resolved</div>
            </div>
          </div>
        </div>
      }

      <!-- Filters -->
      <div class="filter-bar card">
        <select class="filter-select" [(ngModel)]="filterStatus" (change)="loadTickets()">
          <option value="">All Status</option>
          <option value="NEW">New</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="WAITING_FOR_CUSTOMER">Waiting for Reply</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </select>
        <select class="filter-select" [(ngModel)]="filterPriority" (change)="loadTickets()">
          <option value="">All Priority</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
        <select class="filter-select" [(ngModel)]="filterCategory" (change)="loadTickets()">
          <option value="">All Categories</option>
          @for (cat of categories; track cat.value) {
            <option [value]="cat.value">{{ cat.label }}</option>
          }
        </select>
      </div>

      <!-- Ticket List -->
      @if (loading) {
        <div class="skeleton-list">
          @for (i of [1,2,3,4]; track i) {
            <div class="skeleton" style="height:76px;border-radius:12px"></div>
          }
        </div>
      } @else if (tickets.length === 0) {
        <div class="empty-state">
          <mat-icon>confirmation_number</mat-icon>
          <h3>No tickets found</h3>
          <p>You have no support tickets. Create one if you need help.</p>
          <a routerLink="new" class="btn-primary">Create Ticket</a>
        </div>
      } @else {
        <div class="ticket-list">
          @for (ticket of tickets; track ticket.id) {
            <a class="ticket-row card" [routerLink]="[ticket.id]">
              <div class="ticket-main">
                <div class="ticket-num">{{ ticket.ticketNumber }}</div>
                <div class="ticket-info">
                  <div class="ticket-subject">{{ ticket.subject }}</div>
                  <div class="ticket-meta">
                    <span class="cat-tag">{{ categoryLabel(ticket.category) }}</span>
                    <span>{{ ticket.createdAt | date:'dd MMM yyyy' }}</span>
                    @if (ticket.replyCount > 0) {
                      <span><mat-icon style="font-size:13px;vertical-align:middle">chat</mat-icon> {{ ticket.replyCount }}</span>
                    }
                  </div>
                </div>
              </div>
              <div class="ticket-badges">
                <span class="priority-badge" [style.color]="priorityColor(ticket.priority)" [style.background]="priorityColor(ticket.priority) + '18'">
                  <span class="dot" [style.background]="priorityColor(ticket.priority)"></span>
                  {{ ticket.priority }}
                </span>
                <span class="status-badge" [style.color]="statusColor(ticket.status)" [style.background]="statusColor(ticket.status) + '18'">
                  {{ statusLabel(ticket.status) }}
                </span>
              </div>
              <mat-icon class="row-arrow">chevron_right</mat-icon>
            </a>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages > 1) {
          <div class="pagination">
            <button class="btn-page" [disabled]="currentPage === 0" (click)="goPage(currentPage - 1)">
              <mat-icon>chevron_left</mat-icon>
            </button>
            <span class="page-info">{{ currentPage + 1 }} / {{ totalPages }}</span>
            <button class="btn-page" [disabled]="currentPage >= totalPages - 1" (click)="goPage(currentPage + 1)">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .support-wrap { max-width:960px; margin:0 auto; padding:24px 16px; display:flex; flex-direction:column; gap:20px; }
    .page-header { display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg,#f59e0b,#f97316); display:flex; align-items:center; justify-content:center; box-shadow:0 4px 14px rgba(245,158,11,0.3); mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
    .stat-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:14px; padding:16px; display:flex; align-items:center; gap:12px; }
    .stat-icon { width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:22px; } }
    .stat-num { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:12px; color:var(--c-text-3); font-weight:500; margin-top:3px; }

    .filter-bar { display:flex; gap:10px; padding:14px 16px; flex-wrap:wrap; }
    .filter-select { background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:8px; padding:7px 12px; font-size:13px; color:var(--c-text); outline:none; cursor:pointer; &:focus { border-color:var(--brand); } }

    .skeleton-list { display:flex; flex-direction:column; gap:10px; }

    .empty-state { text-align:center; padding:64px 24px; mat-icon { font-size:56px; width:56px; height:56px; color:var(--c-text-3); } h3 { font-size:18px; font-weight:700; color:var(--c-text); margin:12px 0 6px; } p { color:var(--c-text-3); margin-bottom:20px; } }

    .ticket-list { display:flex; flex-direction:column; gap:8px; }
    .ticket-row {
      display:flex; align-items:center; gap:16px; padding:14px 16px;
      text-decoration:none; color:inherit; cursor:pointer; border-radius:12px;
      transition:all var(--t-fast);
      &:hover { transform:translateX(3px); border-color:var(--brand); }
    }
    .ticket-main { flex:1; display:flex; align-items:center; gap:14px; min-width:0; }
    .ticket-num { font-size:12px; font-weight:700; color:var(--brand); font-family:monospace; white-space:nowrap; }
    .ticket-info { flex:1; min-width:0; }
    .ticket-subject { font-size:14px; font-weight:600; color:var(--c-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .ticket-meta { display:flex; align-items:center; gap:10px; margin-top:4px; font-size:12px; color:var(--c-text-3); }
    .cat-tag { background:var(--c-surface-2); padding:2px 7px; border-radius:4px; font-weight:600; }
    .ticket-badges { display:flex; gap:8px; align-items:center; flex-shrink:0; }
    .priority-badge, .status-badge { font-size:11px; font-weight:700; padding:4px 10px; border-radius:var(--r-full); display:flex; align-items:center; gap:4px; white-space:nowrap; }
    .dot { width:6px; height:6px; border-radius:50%; flex-shrink:0; }
    .row-arrow { color:var(--c-text-3); font-size:20px; flex-shrink:0; }

    .pagination { display:flex; align-items:center; justify-content:center; gap:12px; }
    .btn-page { background:var(--c-surface); border:1px solid var(--c-border); border-radius:8px; width:36px; height:36px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--c-text-2); transition:all var(--t-fast); &:hover:not(:disabled) { border-color:var(--brand); color:var(--brand); } &:disabled { opacity:0.4; cursor:not-allowed; } }
    .page-info { font-size:13px; color:var(--c-text-2); font-weight:600; }

    @media (max-width: 640px) {
      .stats-grid { grid-template-columns:repeat(2,1fr); }
      .ticket-badges { flex-direction:column; gap:4px; }
    }
  `]
})
export class SupportDashboardComponent implements OnInit {
  private readonly svc = inject(SupportTicketService);

  tickets: TicketSummary[] = [];
  stats: TicketStats | null = null;
  loading = true;
  currentPage = 0;
  totalPages = 1;
  filterStatus: TicketStatus | '' = '';
  filterPriority: TicketPriority | '' = '';
  filterCategory: TicketCategory | '' = '';

  readonly categories = Object.entries(CATEGORY_LABELS)
    .map(([value, label]) => ({ value: value as TicketCategory, label }));

  ngOnInit(): void {
    this.loadTickets();
    this.svc.getStats().subscribe(s => this.stats = s);
  }

  loadTickets(): void {
    this.loading = true;
    this.svc.getAll({
      page: this.currentPage,
      status:   this.filterStatus   || undefined,
      priority: this.filterPriority || undefined,
      category: this.filterCategory || undefined,
    }).subscribe({
      next: r => {
        this.tickets    = r.content;
        this.totalPages = r.totalPages;
        this.loading    = false;
      },
      error: () => this.loading = false
    });
  }

  goPage(p: number): void {
    this.currentPage = p;
    this.loadTickets();
  }

  categoryLabel(c: TicketCategory): string { return CATEGORY_LABELS[c] ?? c; }
  priorityColor(p: TicketPriority): string  { return PRIORITY_COLORS[p]; }
  statusColor(s: TicketStatus): string      { return STATUS_COLORS[s]; }
  statusLabel(s: TicketStatus): string      { return s.replace(/_/g, ' '); }
}
