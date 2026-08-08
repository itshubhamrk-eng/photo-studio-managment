import { Component } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, MatIconModule],
  template: `
    <div class="page-wrapper">

      <div class="page-header animate-fade-up">
        <div>
          <h1 class="page-title">My Tasks</h1>
          <p class="page-subtitle">Your pending work, deadlines and assignments</p>
        </div>
      </div>

      <!-- Task Stats -->
      <div class="grid-4 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">
        @for (s of statCards; track s.label) {
          <div class="kpi-card" [style.--bg]="s.bg">
            <div class="kpi-top"><div class="kpi-icon"><mat-icon>{{ s.icon }}</mat-icon></div></div>
            <div class="kpi-num">{{ s.value }}</div>
            <div class="kpi-label">{{ s.label }}</div>
            <div class="kpi-decor"></div>
          </div>
        }
      </div>

      <!-- Tab navigation -->
      <div class="tab-row animate-fade-up">
        @for (t of tabs; track t) {
          <button class="tab-btn" [class.active]="activeTab === t" (click)="activeTab = t">{{ t }}</button>
        }
      </div>

      <div class="card animate-fade-up" style="padding:0;overflow:hidden;margin-top:var(--sp-3)">
        <div class="coming-soon">
          <div class="cs-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)">
            <mat-icon>task_alt</mat-icon>
          </div>
          <h3>{{ activeTab }}</h3>
          <p>Task management is being set up. Your <strong>{{ activeTab.toLowerCase() }}</strong> — photo uploads, editing queues, and delivery assignments — will appear here once configured.</p>
          <a routerLink="/dashboard" class="btn-secondary btn-sm">
            <mat-icon>arrow_back</mat-icon> Back to Dashboard
          </a>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .kpi-card { background:var(--bg); border-radius:var(--card-radius); padding:var(--card-pad); color:white; position:relative; overflow:hidden; transition:transform var(--t-base); &:hover { transform:translateY(-3px); } }
    .kpi-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-2); }
    .kpi-icon { width:40px; height:40px; border-radius:var(--r-md); background:rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; mat-icon { font-size:20px; } }
    .kpi-num { font-size:26px; font-weight:800; letter-spacing:-0.5px; margin-bottom:4px; }
    .kpi-label { font-size:11px; opacity:0.8; font-weight:500; }
    .kpi-decor { position:absolute; right:-18px; bottom:-18px; width:90px; height:90px; border-radius:50%; background:rgba(255,255,255,0.08); }
    .tab-row { display:flex; gap:4px; border-bottom:1px solid var(--c-border); flex-wrap:wrap; }
    .tab-btn { padding:8px 16px; border:none; background:none; font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; font-weight:600; color:var(--c-text-2); cursor:pointer; border-bottom:2px solid transparent; margin-bottom:-1px; transition:all var(--t-fast); &:hover { color:var(--c-text); } &.active { color:var(--brand); border-bottom-color:var(--brand); } }
    .coming-soon { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 40px; text-align:center; gap:var(--sp-2); }
    .cs-icon { width:64px; height:64px; border-radius:var(--r-xl); display:flex; align-items:center; justify-content:center; mat-icon { font-size:32px; color:white; } }
    .coming-soon h3 { font-size:20px; font-weight:800; color:var(--c-text); margin:0; }
    .coming-soon p { font-size:14px; color:var(--c-text-2); max-width:420px; line-height:1.7; margin:0; }
  `]
})
export class TasksComponent {
  activeTab = 'Pending Tasks';
  tabs = ['Pending Tasks', 'In Progress', 'Completed', 'Deadlines'];

  statCards = [
    { label: 'Pending',    value: '—', icon: 'pending_actions', bg: 'linear-gradient(135deg,#f59e0b,#f97316)' },
    { label: 'In Progress',value: '—', icon: 'autorenew',       bg: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { label: 'Completed',  value: '—', icon: 'task_alt',        bg: 'linear-gradient(135deg,#10b981,#059669)' },
    { label: 'Overdue',    value: '—', icon: 'alarm',           bg: 'linear-gradient(135deg,#ef4444,#dc2626)' },
  ];
}
