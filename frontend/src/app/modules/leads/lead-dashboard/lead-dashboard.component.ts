import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LeadService } from '../../../core/services/lead.service';
import {
  LeadSummary, LeadStats, LeadStatus, LeadSource,
  SOURCE_LABELS, STATUS_LABELS, STATUS_COLORS, EVENT_LABELS
} from '../../../shared/models/lead.models';

@Component({
  selector: 'app-lead-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatTooltipModule],
  template: `
    <div class="leads-wrap">

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
            <mat-icon>contacts</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Leads</h1>
            <p class="page-sub">Track and convert your studio inquiries</p>
          </div>
        </div>
        <button class="btn-primary" (click)="showNewForm=true">
          <mat-icon>add</mat-icon> New Lead
        </button>
      </div>

      <!-- Stats Grid -->
      @if (stats) {
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)">
              <mat-icon>fiber_new</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.newCount }}</div>
              <div class="stat-label">New Leads</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#06b6d4,#3b82f6)">
              <mat-icon>today</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.todayInquiries }}</div>
              <div class="stat-label">Today's Inquiries</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)">
              <mat-icon>pending_actions</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.pendingFollowUps }}</div>
              <div class="stat-label">Pending Follow-Ups</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)">
              <mat-icon>check_circle</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.convertedCount }}</div>
              <div class="stat-label">Converted</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#a855f7,#8b5cf6)">
              <mat-icon>groups</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-num">{{ stats.total }}</div>
              <div class="stat-label">Total Leads</div>
            </div>
          </div>
        </div>
      }

      <!-- Status Pipeline -->
      <div class="pipeline card">
        @for (s of statusPipeline; track s.status) {
          <button class="pipe-stage" [class.active]="filterStatus===s.status"
            (click)="setStatusFilter(s.status)">
            <span class="pipe-dot" [style.background]="s.color"></span>
            <span class="pipe-label">{{ s.label }}</span>
            <span class="pipe-count">{{ getStatusCount(s.status) }}</span>
          </button>
        }
      </div>

      <!-- Filters -->
      <div class="filter-bar card">
        <div class="search-wrap">
          <mat-icon class="search-icon">search</mat-icon>
          <input class="search-input" placeholder="Search name, mobile, email..."
            [(ngModel)]="searchQuery" (input)="onSearch()">
        </div>
        <select class="filter-select" [(ngModel)]="filterSource" (change)="load()">
          <option value="">All Sources</option>
          @for (src of sources; track src.value) {
            <option [value]="src.value">{{ src.label }}</option>
          }
        </select>
        <select class="filter-select" [(ngModel)]="filterStatus" (change)="load()">
          <option value="">All Status</option>
          @for (st of statuses; track st.value) {
            <option [value]="st.value">{{ st.label }}</option>
          }
        </select>
      </div>

      <!-- Lead List -->
      <div class="leads-list card">
        @if (loading) {
          <div class="empty-state"><div class="skeleton" style="height:300px"></div></div>
        } @else if (leads.length === 0) {
          <div class="empty-state">
            <mat-icon>contacts</mat-icon>
            <p>No leads found</p>
            <button class="btn-primary" (click)="showNewForm=true">Add First Lead</button>
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Event</th>
                <th>Source</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Follow-ups</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (lead of leads; track lead.id) {
                <tr class="lead-row" [routerLink]="['/leads', lead.id]">
                  <td>
                    <div class="lead-name">{{ lead.name }}</div>
                    @if (lead.location) {
                      <div class="lead-sub">{{ lead.location }}</div>
                    }
                  </td>
                  <td>
                    <div class="lead-mobile">{{ lead.mobile }}</div>
                    @if (lead.email) {
                      <div class="lead-sub">{{ lead.email }}</div>
                    }
                  </td>
                  <td>
                    @if (lead.eventType) {
                      <span class="badge">{{ eventLabels[lead.eventType] }}</span>
                    }
                    @if (lead.eventDate) {
                      <div class="lead-sub">{{ lead.eventDate | date:'dd MMM yyyy' }}</div>
                    }
                    @if (lead.budget) {
                      <div class="lead-sub">₹{{ lead.budget | number }}</div>
                    }
                  </td>
                  <td><span class="source-tag">{{ sourceLabels[lead.source] }}</span></td>
                  <td>
                    <span class="status-pill" [style.background]="statusColor(lead.status)+'18'"
                      [style.color]="statusColor(lead.status)">
                      {{ statusLabels[lead.status] }}
                    </span>
                  </td>
                  <td>{{ lead.assignedToName || '—' }}</td>
                  <td>
                    @if (lead.followUpCount > 0) {
                      <span class="badge badge-info">{{ lead.followUpCount }}</span>
                    } @else { — }
                  </td>
                  <td class="lead-sub">{{ lead.createdAt | date:'dd MMM' }}</td>
                  <td>
                    <button class="icon-btn" [routerLink]="['/leads', lead.id]"
                      (click)="$event.stopPropagation()" matTooltip="View details">
                      <mat-icon>chevron_right</mat-icon>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Pagination -->
          @if (totalPages > 1) {
            <div class="pagination">
              <button class="page-btn" [disabled]="currentPage===0" (click)="goPage(currentPage-1)">
                <mat-icon>chevron_left</mat-icon>
              </button>
              <span class="page-info">{{ currentPage+1 }} / {{ totalPages }}</span>
              <button class="page-btn" [disabled]="currentPage>=totalPages-1" (click)="goPage(currentPage+1)">
                <mat-icon>chevron_right</mat-icon>
              </button>
            </div>
          }
        }
      </div>

    </div>

    <!-- New Lead Modal -->
    @if (showNewForm) {
      <div class="modal-overlay" (click)="showNewForm=false">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add New Lead</h3>
            <button class="icon-btn" (click)="showNewForm=false"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label>Name *</label>
                <input class="form-control" [(ngModel)]="newLead.name" placeholder="Full name">
              </div>
              <div class="form-group">
                <label>Mobile *</label>
                <input class="form-control" [(ngModel)]="newLead.mobile" placeholder="10-digit mobile">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Email</label>
                <input class="form-control" [(ngModel)]="newLead.email" placeholder="Email address">
              </div>
              <div class="form-group">
                <label>Source</label>
                <select class="form-control" [(ngModel)]="newLead.source">
                  @for (src of sources; track src.value) {
                    <option [value]="src.value">{{ src.label }}</option>
                  }
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Event Type</label>
                <select class="form-control" [(ngModel)]="newLead.eventType">
                  <option value="">Select event</option>
                  @for (e of events; track e.value) {
                    <option [value]="e.value">{{ e.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Event Date</label>
                <input class="form-control" type="date" [(ngModel)]="newLead.eventDate">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Location</label>
                <input class="form-control" [(ngModel)]="newLead.location" placeholder="City / venue">
              </div>
              <div class="form-group">
                <label>Budget (₹)</label>
                <input class="form-control" type="number" [(ngModel)]="newLead.budget" placeholder="Approx. budget">
              </div>
            </div>
            <div class="form-group">
              <label>Message</label>
              <textarea class="form-control" rows="3" [(ngModel)]="newLead.message"
                placeholder="Notes about the inquiry..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="showNewForm=false">Cancel</button>
            <button class="btn-primary" (click)="createLead()" [disabled]="saving">
              {{ saving ? 'Saving…' : 'Create Lead' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .leads-wrap { padding: var(--sp-4); max-width: 1400px; margin: 0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-4); }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .stats-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--sp-3); margin-bottom:var(--sp-3); }
    .stat-card { display:flex; align-items:center; gap:12px; padding:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); }
    .stat-icon { width:44px; height:44px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:22px; } }
    .stat-num { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:12px; color:var(--c-text-3); margin-top:3px; }

    .pipeline { display:flex; gap:4px; padding:var(--sp-2); flex-wrap:wrap; margin-bottom:var(--sp-3); }
    .pipe-stage { display:flex; align-items:center; gap:6px; padding:6px 12px; border-radius:var(--r-full); border:1px solid var(--c-border); background:transparent; cursor:pointer; font-size:12px; font-weight:600; color:var(--c-text-2); transition:all var(--t-fast); }
    .pipe-stage:hover, .pipe-stage.active { background:var(--c-surface-2); color:var(--c-text); border-color:var(--c-border-2); }
    .pipe-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .pipe-count { background:var(--c-surface-2); border-radius:var(--r-full); padding:1px 7px; font-size:11px; font-weight:700; }

    .filter-bar { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--sp-3); margin-bottom:var(--sp-3); flex-wrap:wrap; }
    .search-wrap { flex:1; min-width:200px; display:flex; align-items:center; gap:8px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:var(--r-md); padding:6px 12px; }
    .search-icon { font-size:18px; color:var(--c-text-3); }
    .search-input { border:none; background:transparent; outline:none; font-size:13px; color:var(--c-text); flex:1; }
    .filter-select { padding:7px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; cursor:pointer; }

    .data-table { width:100%; border-collapse:collapse; }
    .data-table th { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.8px; color:var(--c-text-3); padding:10px 12px; border-bottom:1px solid var(--c-border); text-align:left; }
    .data-table td { padding:12px; border-bottom:1px solid var(--c-border); font-size:13px; color:var(--c-text); }
    .lead-row { cursor:pointer; transition:background var(--t-fast); &:hover { background:var(--c-surface-2); } }
    .lead-name { font-weight:600; color:var(--c-text); }
    .lead-mobile { font-weight:600; }
    .lead-sub { font-size:11px; color:var(--c-text-3); margin-top:2px; }
    .source-tag { font-size:11px; font-weight:600; color:var(--c-text-2); background:var(--c-surface-2); padding:2px 8px; border-radius:var(--r-full); }
    .status-pill { font-size:11px; font-weight:700; padding:3px 10px; border-radius:var(--r-full); white-space:nowrap; }
    .badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand); }
    .badge-info { background:rgba(6,182,212,0.1); color:#06b6d4; }
    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; padding:4px; border-radius:var(--r-md); &:hover { background:var(--c-surface-2); color:var(--c-text); } }

    .pagination { display:flex; align-items:center; justify-content:center; gap:var(--sp-2); padding:var(--sp-2); }
    .page-btn { background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:var(--r-md); padding:6px; cursor:pointer; color:var(--c-text-2); display:flex; align-items:center; &:disabled { opacity:0.4; cursor:not-allowed; } }
    .page-info { font-size:13px; font-weight:600; color:var(--c-text-2); }

    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:620px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }

    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }
    textarea.form-control { resize:vertical; }

    .empty-state { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:var(--sp-6); gap:var(--sp-2); mat-icon { font-size:48px; width:48px; height:48px; color:var(--c-text-3); opacity:0.5; } p { font-size:14px; color:var(--c-text-3); margin:0; } }

    @media (max-width: 900px) {
      .stats-grid { grid-template-columns: repeat(2,1fr); }
    }
    @media (max-width: 600px) {
      .stats-grid { grid-template-columns: 1fr; }
      .form-row { grid-template-columns: 1fr; }
    }
  `]
})
export class LeadDashboardComponent implements OnInit {
  private svc = inject(LeadService);

  leads: LeadSummary[] = [];
  stats: LeadStats | null = null;
  loading = false;
  saving = false;
  showNewForm = false;
  currentPage = 0;
  totalPages = 1;
  filterStatus = '';
  filterSource = '';
  searchQuery = '';
  private searchTimeout: any;

  newLead: any = { source: 'MANUAL' };

  sourceLabels = SOURCE_LABELS;
  statusLabels  = STATUS_LABELS;
  eventLabels   = EVENT_LABELS;

  sources = Object.entries(SOURCE_LABELS).map(([value, label]) => ({ value, label }));
  statuses = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));
  events   = Object.entries(EVENT_LABELS).map(([value, label]) => ({ value, label }));

  statusPipeline = [
    { status: 'NEW' as LeadStatus,            label: 'New',             color: STATUS_COLORS['NEW'] },
    { status: 'CONTACTED' as LeadStatus,      label: 'Contacted',       color: STATUS_COLORS['CONTACTED'] },
    { status: 'FOLLOW_UP' as LeadStatus,      label: 'Follow-Up',       color: STATUS_COLORS['FOLLOW_UP'] },
    { status: 'QUOTATION_SENT' as LeadStatus, label: 'Quotation Sent',  color: STATUS_COLORS['QUOTATION_SENT'] },
    { status: 'CONFIRMED' as LeadStatus,      label: 'Confirmed',       color: STATUS_COLORS['CONFIRMED'] },
    { status: 'CONVERTED' as LeadStatus,      label: 'Converted',       color: STATUS_COLORS['CONVERTED'] },
    { status: 'LOST' as LeadStatus,           label: 'Lost',            color: STATUS_COLORS['LOST'] },
  ];

  ngOnInit() {
    this.load();
    this.loadStats();
  }

  load() {
    this.loading = true;
    this.svc.getAll(
      this.currentPage, 20,
      (this.filterStatus as LeadStatus) || undefined,
      (this.filterSource as LeadSource) || undefined,
      this.searchQuery || undefined
    ).subscribe({
      next: page => {
        this.leads = page.content;
        this.totalPages = page.totalPages;
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  loadStats() {
    this.svc.getStats().subscribe(s => this.stats = s);
  }

  setStatusFilter(status: LeadStatus) {
    this.filterStatus = this.filterStatus === status ? '' : status;
    this.currentPage = 0;
    this.load();
  }

  onSearch() {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.currentPage = 0;
      this.load();
    }, 350);
  }

  goPage(p: number) {
    this.currentPage = p;
    this.load();
  }

  createLead() {
    if (!this.newLead.name || !this.newLead.mobile) return;
    this.saving = true;
    this.svc.create(this.newLead).subscribe({
      next: () => {
        this.showNewForm = false;
        this.newLead = { source: 'MANUAL' };
        this.saving = false;
        this.load();
        this.loadStats();
      },
      error: () => { this.saving = false; }
    });
  }

  statusColor(s: LeadStatus) { return STATUS_COLORS[s] ?? '#6366f1'; }

  getStatusCount(status: LeadStatus): number {
    if (!this.stats) return 0;
    const map: Record<LeadStatus, keyof LeadStats> = {
      NEW: 'newCount', CONTACTED: 'contactedCount', FOLLOW_UP: 'followUpCount',
      QUOTATION_SENT: 'quotationSentCount', NEGOTIATION: 'quotationSentCount',
      CONFIRMED: 'confirmedCount', CONVERTED: 'convertedCount', LOST: 'lostCount'
    };
    return (this.stats[map[status]] as number) ?? 0;
  }
}
