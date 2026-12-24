import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { WorkflowTask, WorkflowTaskList } from '../../shared/models/order.models';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';
import { DueBadgeComponent, todayIso } from '../../shared/components/due-badge/due-badge.component';

type Tab = 'late' | 'today' | 'upcoming' | 'delivered';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, MatIconModule, HumanizePipe, DueBadgeComponent],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">Tasks</h1>
          <p class="page-subtitle">{{ mine ? 'The next step on every booking you are handling' : 'The next step on every booking in the studio' }}</p>
        </div>
        @if (canManage) {
          <div class="scope" role="group" aria-label="Whose tasks">
            <button class="filter-chip" [class.active]="!mine" (click)="setMine(false)">Whole studio</button>
            <button class="filter-chip" [class.active]="mine" (click)="setMine(true)">Only mine</button>
          </div>
        }
      </div>

      <div class="kpis animate-fade-up">
        @for (t of tabs; track t.key) {
          <button class="kpi-card" [style.--bg]="t.bg" [class.selected]="tab === t.key" [attr.aria-pressed]="tab === t.key" (click)="tab = t.key">
            <span class="kpi-icon"><mat-icon>{{ t.icon }}</mat-icon></span>
            <span class="kpi-num">{{ list ? rows(t.key).length : '–' }}</span>
            <span class="kpi-label">{{ t.label }}</span>
          </button>
        }
      </div>

      <div class="card animate-fade-up task-card">
        @if (failed) {
          <div class="empty-state">
            <div class="empty-icon"><mat-icon>cloud_off</mat-icon></div>
            <h3>Tasks could not be loaded</h3>
            <button class="btn-secondary btn-sm" (click)="load()">Try again</button>
          </div>
        } @else if (!list) {
          <div class="empty-state"><p>Loading tasks…</p></div>
        } @else {
          @for (t of rows(tab); track t.orderId) {
            <a class="task-row" routerLink="/workflow" [queryParams]="{ orderId: t.orderId }">
              <div class="task-main">
                <div class="task-title">{{ t.task || 'Delivered' }}</div>
                <div class="task-meta">{{ t.clientName }} · {{ t.eventType | humanize }}, {{ t.eventDate | date:'d MMM yyyy' }} · {{ t.orderNumber }}</div>
                @for (w of t.warnings; track w) {
                  <div class="task-warn"><mat-icon>warning_amber</mat-icon>{{ w }}</div>
                }
              </div>
              <div class="task-side">
                @if (t.task) {
                  <app-due-badge [dueDate]="t.dueDate" [daysLate]="t.daysLate" />
                  <span class="task-owner"><mat-icon>person</mat-icon>{{ t.ownerName || 'Nobody assigned' }}</span>
                } @else {
                  <span class="badge badge-green">{{ t.deliveredAt | date:'d MMM' }}</span>
                }
              </div>
              <mat-icon class="task-arrow">chevron_right</mat-icon>
            </a>
          } @empty {
            <div class="empty-state">
              <div class="empty-icon"><mat-icon>{{ tab === 'late' ? 'thumb_up' : 'task_alt' }}</mat-icon></div>
              <h3>{{ emptyTitle }}</h3>
            </div>
          }
        }
      </div>

    </div>
  `,
  styles: [`
    .scope { display:flex; gap:8px; flex-wrap:wrap; }
    .kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:var(--card-gap); margin-bottom:var(--sp-3); }
    .kpi-card { display:grid; grid-template-columns:auto 1fr; align-items:center; column-gap:12px; text-align:left; background:var(--bg); border:0; border-radius:var(--card-radius); padding:var(--card-pad); color:#fff; font-family:inherit; cursor:pointer; opacity:.78; transition:opacity var(--t-fast), box-shadow var(--t-fast); }
    .kpi-card:hover, .kpi-card.selected { opacity:1; }
    .kpi-card.selected { box-shadow:0 0 0 3px var(--c-surface), 0 0 0 5px var(--brand); }
    .kpi-card:focus-visible { outline:3px solid var(--brand); outline-offset:3px; }
    .kpi-icon { grid-row:span 2; width:40px; height:40px; border-radius:var(--r-md); background:rgba(255,255,255,.2); display:flex; align-items:center; justify-content:center; }
    .kpi-icon mat-icon { font-size:20px; width:20px; height:20px; }
    .kpi-num { font-size:26px; font-weight:800; line-height:1.1; }
    .kpi-label { font-size:12px; font-weight:600; }
    .task-card { padding:0; overflow:hidden; }
    .task-row { display:flex; align-items:center; gap:16px; padding:16px var(--card-pad); color:inherit; text-decoration:none; border-bottom:1px solid var(--c-border); transition:background var(--t-fast); }
    .task-row:last-child { border-bottom:0; }
    .task-row:hover, .task-row:focus-visible { background:var(--c-surface-2); }
    .task-main { flex:1; min-width:0; }
    .task-title { font-size:14px; font-weight:700; color:var(--c-text); }
    .task-meta { font-size:12px; color:var(--c-text-2); margin-top:3px; overflow-wrap:anywhere; }
    .task-warn { display:flex; align-items:center; gap:5px; font-size:12px; font-weight:600; color:#b45309; margin-top:5px; }
    :host-context(.dark-theme) .task-warn { color:#fbbf24; }
    .task-warn mat-icon { font-size:15px; width:15px; height:15px; flex-shrink:0; }
    .task-side { display:flex; flex-direction:column; align-items:flex-end; gap:6px; flex-shrink:0; }
    .task-owner { display:flex; align-items:center; gap:4px; font-size:12px; color:var(--c-text-2); }
    .task-owner mat-icon { font-size:15px; width:15px; height:15px; }
    .task-arrow { color:var(--c-text-3); flex-shrink:0; }
    @media (max-width:600px) {
      .kpis { grid-template-columns:1fr 1fr; }
      .task-row { flex-wrap:wrap; gap:8px; }
      .task-main { flex-basis:100%; }
      .task-side { flex-direction:row; align-items:center; justify-content:space-between; flex:1; }
      .task-arrow { display:none; }
    }
  `]
})
export class TasksComponent implements OnInit {
  list?: WorkflowTaskList;
  failed = false;
  tab: Tab = 'late';
  canManage = this.auth.isSystemAdmin() || this.auth.isStudioAdmin() || this.auth.isManager();
  mine = !this.canManage;

  private readonly today = todayIso();
  private readonly allTabs: { key: Tab; label: string; icon: string; bg: string }[] = [
    { key: 'late',      label: 'Late',                     icon: 'alarm',      bg: 'linear-gradient(135deg,#ef4444,#dc2626)' },
    { key: 'today',     label: 'Due today',                icon: 'today',      bg: 'linear-gradient(135deg,#d97706,#c2410c)' },
    { key: 'upcoming',  label: 'Coming up',                icon: 'event_note', bg: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { key: 'delivered', label: 'Delivered, last 30 days',  icon: 'task_alt',   bg: 'linear-gradient(135deg,#059669,#047857)' }
  ];

  constructor(private api: ApiService, private auth: AuthService) {}

  ngOnInit(): void { this.load(); }

  get tabs() { return this.allTabs.filter(t => t.key !== 'delivered' || !this.mine); }

  get emptyTitle(): string {
    return { late: 'Nothing is late', today: 'Nothing is due today', upcoming: 'Nothing coming up', delivered: 'Nothing delivered yet' }[this.tab];
  }

  setMine(mine: boolean): void {
    if (this.mine === mine) return;
    this.mine = mine;
    this.load();
  }

  load(): void {
    this.failed = false;
    this.list = undefined;
    const mine = this.mine;
    this.api.getWorkflowTasks(mine).subscribe({
      next: list => {
        if (mine !== this.mine) return; // switched while loading
        this.list = list;
        if (!this.rows(this.tab).length || (mine && this.tab === 'delivered')) {
          this.tab = (['late', 'today', 'upcoming'] as Tab[]).find(t => this.rows(t).length) ?? 'late';
        }
      },
      error: () => { this.failed = true; }
    });
  }

  rows(tab: Tab): WorkflowTask[] {
    if (!this.list) return [];
    switch (tab) {
      case 'late':      return this.list.open.filter(t => t.daysLate > 0);
      case 'today':     return this.list.open.filter(t => t.daysLate === 0 && t.dueDate! <= this.today);
      case 'upcoming':  return this.list.open.filter(t => t.daysLate === 0 && t.dueDate! > this.today);
      case 'delivered': return this.list.delivered;
    }
  }
}
