import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { Chart, registerables } from 'chart.js';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { LeadService } from '../../core/services/lead.service';
import { DashboardStats } from '../../shared/models/order.models';
import { LeadStats } from '../../shared/models/lead.models';
import { SubscriptionWidgetComponent } from '../subscription/subscription-widget.component';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink, MatIconModule, MatButtonModule, BaseChartDirective, SubscriptionWidgetComponent, HumanizePipe],
  template: `
    <!-- ══════════════════════════════════════════════════════════ -->
    <!-- STUDIO ADMIN DASHBOARD                                     -->
    <!-- ══════════════════════════════════════════════════════════ -->
    @if (auth.isStudioAdmin()) {

    <div class="page-wrapper">

      <!-- Hero Header -->
      <div class="dash-hero animate-fade-up">
        <div class="hero-left">
          <div class="greeting-line">
            <span class="greeting-emoji">{{ greetingEmoji }}</span>
            <h1 class="greeting-text">{{ greeting }}, <span class="text-grad">{{ firstName }}</span></h1>
          </div>
          <p class="hero-date">{{ today | date:'EEEE, MMMM d, yyyy' }} · <span class="studio-chip">{{ studioName }}</span></p>
        </div>
        <div class="hero-actions">
          <a routerLink="/calendar" class="btn-secondary btn-sm"><mat-icon>calendar_today</mat-icon> Calendar</a>
          <a routerLink="/orders/new" class="btn-primary"><mat-icon>add</mat-icon> New Booking</a>
        </div>
      </div>

      <!-- KPI Row 1: Daily Operations -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Today's Operations</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-5 stagger-children animate-fade-up" style="margin-bottom:var(--sp-3)">

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#f43f5e 0%,#ec4899 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>photo_camera</mat-icon></div><span class="kpi-badge">Today</span></div>
          <div class="kpi-num">{{ stats?.todayShoots ?? 0 }}</div>
          <div class="kpi-label">Today's Shoots</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>event</mat-icon></div><span class="kpi-badge">30 days</span></div>
          <div class="kpi-num">{{ display.upcomingEvents }}</div>
          <div class="kpi-label">Upcoming Events</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#f59e0b 0%,#f97316 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>payment</mat-icon></div><span class="kpi-badge kpi-badge-warn">Due</span></div>
          <div class="kpi-num">{{ (stats?.pendingPayments || 0) | currency:'INR':'₹':'1.0-0' }}</div>
          <div class="kpi-label">Pending Payments</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#06b6d4 0%,#3b82f6 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>local_shipping</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.pendingDeliveries ?? 0 }}</div>
          <div class="kpi-label">Pending Deliveries</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#10b981 0%,#059669 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>pending_actions</mat-icon></div><span class="kpi-badge">Active</span></div>
          <div class="kpi-num">{{ display.activeOrders }}</div>
          <div class="kpi-label">Active Projects</div>
          <div class="kpi-decor"></div>
        </div>

      </div>

      <!-- KPI Row 2: Financials -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Monthly Financials</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-5 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#10b981 0%,#059669 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>currency_rupee</mat-icon></div><span class="kpi-badge">+8%</span></div>
          <div class="kpi-num">{{ (stats?.monthlyRevenue || 0) | currency:'INR':'₹':'1.0-0' }}</div>
          <div class="kpi-label">Monthly Revenue</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#ef4444 0%,#dc2626 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>receipt_long</mat-icon></div></div>
          <div class="kpi-num">{{ (stats?.monthlyExpenses || 0) | currency:'INR':'₹':'1.0-0' }}</div>
          <div class="kpi-label">Monthly Expenses</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#8b5cf6 0%,#a855f7 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>trending_up</mat-icon></div><span class="kpi-badge">Net</span></div>
          <div class="kpi-num">{{ (stats?.monthlyProfit || 0) | currency:'INR':'₹':'1.0-0' }}</div>
          <div class="kpi-label">Monthly Profit</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#3b82f6 0%,#6366f1 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>touch_app</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.selectionPending ?? 0 }}</div>
          <div class="kpi-label">Client Selections Pending</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#f43f5e 0%,#ec4899 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>photo_album</mat-icon></div></div>
          <div class="kpi-num">{{ stats?.albumsInProgress ?? 0 }}</div>
          <div class="kpi-label">Albums In Progress</div>
          <div class="kpi-decor"></div>
        </div>

      </div>

      <!-- Lead / Marketing KPIs -->
      @if (leadStats) {
        <div class="section-heading animate-fade-up">
          <span class="sh-label">Leads & Marketing</span>
          <div class="sh-line"></div>
          <a routerLink="/leads" class="sh-link">View all <mat-icon>arrow_forward</mat-icon></a>
        </div>
        <div class="grid-4 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">

          <div class="kpi-card" style="--bg:linear-gradient(135deg,#f43f5e 0%,#f97316 100%)" routerLink="/leads">
            <div class="kpi-top"><div class="kpi-icon"><mat-icon>fiber_new</mat-icon></div><span class="kpi-badge">New</span></div>
            <div class="kpi-num">{{ leadStats.newCount }}</div>
            <div class="kpi-label">New Website Leads</div>
            <div class="kpi-decor"></div>
          </div>

          <div class="kpi-card" style="--bg:linear-gradient(135deg,#06b6d4 0%,#3b82f6 100%)" routerLink="/leads">
            <div class="kpi-top"><div class="kpi-icon"><mat-icon>today</mat-icon></div><span class="kpi-badge">Today</span></div>
            <div class="kpi-num">{{ leadStats.todayInquiries }}</div>
            <div class="kpi-label">Today's Inquiries</div>
            <div class="kpi-decor"></div>
          </div>

          <div class="kpi-card" style="--bg:linear-gradient(135deg,#f59e0b 0%,#f97316 100%)" routerLink="/leads">
            <div class="kpi-top"><div class="kpi-icon"><mat-icon>pending_actions</mat-icon></div></div>
            <div class="kpi-num">{{ leadStats.pendingFollowUps }}</div>
            <div class="kpi-label">Pending Follow-Ups</div>
            <div class="kpi-decor"></div>
          </div>

          <div class="kpi-card" style="--bg:linear-gradient(135deg,#10b981 0%,#059669 100%)" routerLink="/leads">
            <div class="kpi-top"><div class="kpi-icon"><mat-icon>check_circle</mat-icon></div><span class="kpi-badge">Won</span></div>
            <div class="kpi-num">{{ leadStats.convertedCount }}</div>
            <div class="kpi-label">Converted to Booking</div>
            <div class="kpi-decor"></div>
          </div>

        </div>
      }

      <!-- Workflow Pipeline -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Workflow Overview</span>
        <div class="sh-line"></div>
        <a routerLink="/workflow" class="sh-link">View all <mat-icon>arrow_forward</mat-icon></a>
      </div>
      <div class="workflow-pipeline animate-fade-up" style="margin-bottom:var(--sp-4)">
        @for (stage of workflowStages; track stage.label; let last = $last) {
          <div class="wf-stage">
            <div class="wf-node" [style.background]="stage.color">
              <mat-icon>{{ stage.icon }}</mat-icon>
            </div>
            <div class="wf-count">{{ stage.count }}</div>
            <div class="wf-label">{{ stage.label }}</div>
          </div>
          @if (!last) { <div class="wf-arrow"><mat-icon>chevron_right</mat-icon></div> }
        }
      </div>

      <!-- Revenue Chart + Quick Stats -->
      <div class="grid-main-aside animate-fade-up" style="margin-bottom:var(--sp-4)">

        <div class="card chart-card">
          <div class="chart-head">
            <div>
              <div class="heading-sm">Revenue Overview</div>
              <div class="muted text-sm mt-1">{{ currentYear }} · monthly breakdown</div>
            </div>
            <div class="chart-legend">
              <div class="legend-item"><div class="legend-dot" style="background:#6366f1"></div>Revenue</div>
              <div class="legend-item"><div class="legend-dot" style="background:#ef4444"></div>Expenses</div>
              <div class="legend-item"><div class="legend-dot" style="background:#10b981"></div>Profit</div>
            </div>
          </div>
          @if (revenueChart) {
            <div class="chart-wrap">
              <canvas baseChart [data]="revenueChart" [options]="barOpts" type="bar" height="200"></canvas>
            </div>
          } @else {
            <div class="skeleton" style="height:200px;border-radius:var(--r-lg)"></div>
          }
        </div>

        <!-- Right column: Team + Finance overview -->
        <div class="flex-col gap-3">

          <!-- Team Overview -->
          <div class="card" style="padding:var(--card-pad)">
            <div class="flex-between mb-2">
              <div class="heading-sm">Team Overview</div>
              <a routerLink="/employees" class="btn-ghost btn-sm" style="color:var(--brand)">View all</a>
            </div>
            @for (role of teamRoles; track role.label) {
              <div class="team-row">
                <div class="tr-dot" [style.background]="role.color"></div>
                <div class="tr-label">{{ role.label }}</div>
                <div class="tr-count">{{ role.count }}</div>
              </div>
            }
          </div>

          <!-- Calendar Snapshot -->
          <div class="card" style="padding:var(--card-pad)">
            <div class="flex-between mb-2">
              <div class="heading-sm">Calendar</div>
              <a routerLink="/calendar" class="btn-ghost btn-sm" style="color:var(--brand)">Open</a>
            </div>
            @for (item of calendarSnap; track item.label) {
              <div class="cal-row">
                <div class="cal-icon" [style.background]="item.color"><mat-icon>{{ item.icon }}</mat-icon></div>
                <div class="cal-info">
                  <div class="cal-label">{{ item.label }}</div>
                  <div class="cal-val">{{ item.value }}</div>
                </div>
              </div>
            }
          </div>

          <!-- Subscription Widget -->
          <app-subscription-widget></app-subscription-widget>

        </div>
      </div>

      <!-- Recent Activity + Upcoming Events -->
      <div class="grid-main-aside animate-fade-up">

        <!-- Recent Activity Feed -->
        <div class="card" style="padding:0;overflow:hidden">
          <div class="card-head-row">
            <div><div class="heading-sm">Recent Activity</div><div class="muted text-sm mt-1">Latest actions in your studio</div></div>
          </div>
          <div class="activity-list">
            @for (a of recentActivity; track a.text) {
              <div class="activity-row">
                <div class="act-icon" [style.background]="a.color"><mat-icon>{{ a.icon }}</mat-icon></div>
                <div class="act-info">
                  <div class="act-text">{{ a.text }}</div>
                  <div class="act-time muted text-sm">{{ a.time }}</div>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Upcoming Events -->
        <div class="card upcoming-card">
          <div class="card-head-row">
            <div><div class="heading-sm">Upcoming Events</div><div class="muted text-sm mt-1">Next 30 days</div></div>
            <a routerLink="/calendar" class="btn-ghost btn-sm" style="color:var(--brand)">Calendar <mat-icon>arrow_forward</mat-icon></a>
          </div>
          @if (upcomingEvents.length === 0) {
            <div class="empty-state" style="padding:32px">
              <div class="empty-icon"><mat-icon>event_available</mat-icon></div>
              <p>No upcoming events</p>
            </div>
          } @else {
            <div class="events-list">
              @for (e of upcomingEvents; track e.orderId) {
                <a class="event-row" [routerLink]="['/orders', e.orderId]">
                  <div class="event-type-badge" [class]="'et-' + e.eventType.toLowerCase()">
                    <mat-icon>{{ eventIcon(e.eventType) }}</mat-icon>
                  </div>
                  <div class="event-info">
                    <div class="event-name">{{ e.clientName }}</div>
                    <div class="event-meta">{{ e.eventType | humanize }}{{ e.location ? ' · ' + e.location : '' }}</div>
                  </div>
                  <div class="event-date-block">
                    <span class="ed-d">{{ e.eventDate | date:'d' }}</span>
                    <span class="ed-m">{{ e.eventDate | date:'MMM' }}</span>
                  </div>
                  <span class="badge" [class]="'status-' + e.status.toLowerCase()">{{ e.status | humanize }}</span>
                  <mat-icon class="event-arrow">chevron_right</mat-icon>
                </a>
              }
            </div>
          }
        </div>

      </div>

    </div>

    } @else {
    <!-- ══════════════════════════════════════════════════════════ -->
    <!-- EMPLOYEE DASHBOARD                                         -->
    <!-- ══════════════════════════════════════════════════════════ -->
    <div class="page-wrapper">

      <!-- Hero -->
      <div class="dash-hero animate-fade-up">
        <div class="hero-left">
          <div class="greeting-line">
            <span class="greeting-emoji">{{ greetingEmoji }}</span>
            <h1 class="greeting-text">{{ greeting }}, <span class="text-grad">{{ firstName }}</span></h1>
          </div>
          <p class="hero-date">{{ today | date:'EEEE, MMMM d, yyyy' }} · <span class="role-chip">{{ roleLabel }}</span></p>
        </div>
        <div class="hero-actions">
          <a routerLink="/calendar" class="btn-secondary btn-sm"><mat-icon>calendar_today</mat-icon> My Calendar</a>
        </div>
      </div>

      <!-- Employee KPIs -->
      <div class="grid-4 stagger-children animate-fade-up" style="margin-bottom:var(--sp-4)">

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>assignment</mat-icon></div><span class="kpi-badge">Active</span></div>
          <div class="kpi-num">{{ stats?.assignedProjects ?? display.activeOrders }}</div>
          <div class="kpi-label">Assigned Projects</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#f43f5e 0%,#ec4899 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>photo_camera</mat-icon></div><span class="kpi-badge">Upcoming</span></div>
          <div class="kpi-num">{{ display.upcomingEvents }}</div>
          <div class="kpi-label">Upcoming Shoots</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#f59e0b 0%,#f97316 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>task_alt</mat-icon></div><span class="kpi-badge kpi-badge-warn">Pending</span></div>
          <div class="kpi-num">{{ stats?.pendingTasks ?? display.activeEditing }}</div>
          <div class="kpi-label">Pending Tasks</div>
          <div class="kpi-decor"></div>
        </div>

        <div class="kpi-card" style="--bg:linear-gradient(135deg,#ef4444 0%,#dc2626 100%)">
          <div class="kpi-top"><div class="kpi-icon"><mat-icon>alarm</mat-icon></div><span class="kpi-badge">Soon</span></div>
          <div class="kpi-num">{{ stats?.upcomingDeadlines ?? 0 }}</div>
          <div class="kpi-label">Deadlines This Week</div>
          <div class="kpi-decor"></div>
        </div>

      </div>

      <!-- Quick Actions (employee-specific) -->
      <div class="section-heading animate-fade-up">
        <span class="sh-label">Quick Actions</span>
        <div class="sh-line"></div>
      </div>
      <div class="grid-4 animate-fade-up stagger-children" style="margin-bottom:var(--sp-4)">
        @for (qa of employeeQuickActions; track qa.label) {
          <a class="quick-action" [routerLink]="qa.route">
            <div class="qa-icon" [style.background]="qa.color"><mat-icon>{{ qa.icon }}</mat-icon></div>
            <div class="qa-label">{{ qa.label }}</div>
          </a>
        }
      </div>

      <!-- Assigned Orders / Upcoming Shoots -->
      <div class="grid-main-aside animate-fade-up">

        <div class="card upcoming-card">
          <div class="card-head-row">
            <div><div class="heading-sm">My Upcoming Shoots</div><div class="muted text-sm mt-1">Next 30 days</div></div>
            <a routerLink="/calendar" class="btn-ghost btn-sm" style="color:var(--brand)">Calendar <mat-icon>arrow_forward</mat-icon></a>
          </div>
          @if (upcomingEvents.length === 0) {
            <div class="empty-state" style="padding:32px">
              <div class="empty-icon"><mat-icon>event_available</mat-icon></div>
              <p>No upcoming shoots assigned</p>
            </div>
          } @else {
            <div class="events-list">
              @for (e of upcomingEvents; track e.orderId) {
                <a class="event-row" [routerLink]="['/orders', e.orderId]">
                  <div class="event-type-badge" [class]="'et-' + e.eventType.toLowerCase()">
                    <mat-icon>{{ eventIcon(e.eventType) }}</mat-icon>
                  </div>
                  <div class="event-info">
                    <div class="event-name">{{ e.clientName }}</div>
                    <div class="event-meta">{{ e.eventType | humanize }}{{ e.location ? ' · ' + e.location : '' }}</div>
                  </div>
                  <div class="event-date-block">
                    <span class="ed-d">{{ e.eventDate | date:'d' }}</span>
                    <span class="ed-m">{{ e.eventDate | date:'MMM' }}</span>
                  </div>
                  <mat-icon class="event-arrow">chevron_right</mat-icon>
                </a>
              }
            </div>
          }
        </div>

        <!-- Notifications panel -->
        <div class="card" style="padding:var(--card-pad)">
          <div class="flex-between mb-3">
            <div class="heading-sm">Notifications</div>
            <span class="notif-count-badge">{{ notifications.length }}</span>
          </div>
          @for (n of notifications; track n.text) {
            <div class="notif-row" [class.notif-unread]="n.unread">
              <div class="notif-dot" [style.background]="n.color"></div>
              <div class="notif-info">
                <div class="notif-text">{{ n.text }}</div>
                <div class="notif-time muted text-sm">{{ n.time }}</div>
              </div>
            </div>
          }
          @if (notifications.length === 0) {
            <div class="empty-state" style="padding:24px">
              <div class="empty-icon"><mat-icon>notifications_none</mat-icon></div>
              <p>No new notifications</p>
            </div>
          }
        </div>

      </div>

    </div>

    }
  `,
  styles: [`
    /* Hero */
    .dash-hero { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-2); margin-bottom:var(--sp-4); }
    .greeting-line { display:flex; align-items:center; gap:var(--sp-1); margin-bottom:4px; }
    .greeting-emoji { font-size:28px; line-height:1; }
    .greeting-text { font-size:clamp(20px,2.5vw,28px); font-weight:800; letter-spacing:-0.5px; color:var(--c-text); }
    .hero-date { font-size:13px; color:var(--c-text-2); font-weight:400; }
    .hero-actions { display:flex; gap:var(--sp-1); align-items:center; flex-wrap:wrap; }
    .studio-chip, .role-chip { display:inline-block; padding:2px 8px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand); font-size:11px; font-weight:700; }

    /* 5-column KPI grid */
    .grid-5 { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--sp-2); }
    @media (max-width:1200px) { .grid-5 { grid-template-columns:repeat(3,1fr); } }
    @media (max-width:700px) { .grid-5 { grid-template-columns:repeat(2,1fr); } }

    /* KPI cards */
    .kpi-card { background:var(--bg); border-radius:var(--card-radius); padding:var(--card-pad); color:white; position:relative; overflow:hidden; transition:transform var(--t-base),box-shadow var(--t-base); cursor:default; &:hover { transform:translateY(-3px) scale(1.01); box-shadow:0 16px 40px rgba(0,0,0,0.2); } }
    .kpi-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-2); }
    .kpi-icon { width:40px; height:40px; border-radius:var(--r-md); background:rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; mat-icon { font-size:20px; width:20px; height:20px; } }
    .kpi-badge { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); background:rgba(255,255,255,0.2); white-space:nowrap; }
    .kpi-badge-warn { background:rgba(251,191,36,0.3) !important; }
    .kpi-num { font-size:clamp(18px,2.2vw,24px); font-weight:800; letter-spacing:-0.8px; line-height:1; margin-bottom:5px; }
    .kpi-label { font-size:11px; opacity:0.8; font-weight:500; letter-spacing:0.2px; }
    .kpi-decor { position:absolute; right:-18px; bottom:-18px; width:90px; height:90px; border-radius:50%; background:rgba(255,255,255,0.08); }

    /* Workflow Pipeline */
    .workflow-pipeline { display:flex; align-items:center; background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); padding:20px 24px; gap:4px; overflow-x:auto; flex-wrap:nowrap; }
    .wf-stage { display:flex; flex-direction:column; align-items:center; gap:6px; min-width:80px; flex-shrink:0; }
    .wf-node { width:44px; height:44px; border-radius:50%; display:flex; align-items:center; justify-content:center; mat-icon { font-size:20px; color:white; width:20px; height:20px; } }
    .wf-count { font-size:18px; font-weight:800; color:var(--c-text); line-height:1; }
    .wf-label { font-size:10px; color:var(--c-text-2); text-align:center; font-weight:600; letter-spacing:0.2px; }
    .wf-arrow { color:var(--c-text-3); flex-shrink:0; mat-icon { font-size:20px; } }

    /* Chart */
    .chart-card { padding:var(--card-pad); }
    .chart-head { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-1); margin-bottom:var(--sp-3); }
    .chart-legend { display:flex; align-items:center; gap:var(--sp-2); flex-wrap:wrap; }
    .legend-item { display:flex; align-items:center; gap:5px; font-size:12px; color:var(--c-text-2); font-weight:500; }
    .legend-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .chart-wrap { position:relative; }

    /* Team overview */
    .flex-col { display:flex; flex-direction:column; }
    .gap-3 { gap:var(--sp-3); }
    .mb-2 { margin-bottom:var(--sp-2); }
    .mt-1 { margin-top:4px; }
    .team-row { display:flex; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid var(--c-border); &:last-child { border-bottom:none; } }
    .tr-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .tr-label { font-size:13px; color:var(--c-text-2); flex:1; }
    .tr-count { font-size:14px; font-weight:700; color:var(--c-text); }

    /* Calendar snapshot */
    .cal-row { display:flex; align-items:center; gap:10px; padding:6px 0; }
    .cal-icon { width:32px; height:32px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:16px; color:white; width:16px; height:16px; } }
    .cal-info { flex:1; }
    .cal-label { font-size:11px; color:var(--c-text-2); font-weight:600; }
    .cal-val { font-size:13px; font-weight:700; color:var(--c-text); }

    /* Activity feed */
    .card-head-row { display:flex; align-items:flex-start; justify-content:space-between; flex-wrap:wrap; gap:var(--sp-1); padding:var(--card-pad) var(--card-pad) var(--sp-2); }
    .activity-list { display:flex; flex-direction:column; }
    .activity-row { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--card-pad); border-top:1px solid var(--c-border); }
    .act-icon { width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:16px; color:white; width:16px; height:16px; } }
    .act-info { flex:1; min-width:0; }
    .act-text { font-size:13px; font-weight:600; color:var(--c-text); }
    .act-time { font-size:11px; color:var(--c-text-2); margin-top:1px; }

    /* Events */
    .upcoming-card { padding:0; overflow:hidden; }
    .events-list { display:flex; flex-direction:column; }
    .event-row { display:flex; align-items:center; gap:var(--sp-2); padding:var(--sp-2) var(--card-pad); text-decoration:none; color:var(--c-text); transition:background var(--t-fast); border-top:1px solid var(--c-border); &:hover { background:var(--c-surface-2); } }
    .event-type-badge { width:40px; height:40px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { font-size:20px; width:20px; height:20px; color:white; } }
    .et-wedding { background:var(--grad-rose); } .et-engagement { background:var(--grad-brand); } .et-pre_wedding { background:var(--grad-cool); }
    .et-birthday { background:var(--grad-amber); } .et-maternity { background:var(--grad-green); } .et-corporate { background:var(--grad-blue); } .et-other { background:linear-gradient(135deg,#6b7280,#9ca3af); }
    .event-info { flex:1; min-width:0; }
    .event-name { font-size:14px; font-weight:700; color:var(--c-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .event-meta { font-size:12px; color:var(--c-text-2); margin-top:2px; }
    .event-date-block { text-align:center; flex-shrink:0; min-width:32px; }
    .ed-d { font-size:20px; font-weight:800; line-height:1; color:var(--c-text); display:block; }
    .ed-m { font-size:10px; text-transform:uppercase; letter-spacing:0.6px; color:var(--c-text-2); display:block; }
    .event-arrow { color:var(--c-text-3); font-size:20px; flex-shrink:0; }

    /* Quick actions */
    .quick-action { display:flex; flex-direction:column; align-items:center; gap:8px; padding:16px 8px; border-radius:var(--r-xl); background:var(--c-surface); border:1px solid var(--c-border); text-decoration:none; transition:all var(--t-fast); &:hover { transform:translateY(-2px); box-shadow:var(--shadow-md); border-color:var(--c-border-2); } }
    .qa-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { font-size:22px; color:white; width:22px; height:22px; } }
    .qa-label { font-size:12px; font-weight:700; color:var(--c-text); text-align:center; }

    /* Notifications */
    .notif-count-badge { background:var(--danger); color:white; font-size:11px; font-weight:700; padding:2px 7px; border-radius:var(--r-full); }
    .notif-row { display:flex; align-items:flex-start; gap:10px; padding:10px 0; border-bottom:1px solid var(--c-border); &:last-child { border-bottom:none; } }
    .notif-unread .notif-text { font-weight:700; }
    .notif-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; margin-top:4px; }
    .notif-info { flex:1; }
    .notif-text { font-size:13px; color:var(--c-text); }
    .notif-time { font-size:11px; color:var(--c-text-2); margin-top:2px; }

    /* Section heading */
    .section-heading { display:flex; align-items:center; gap:var(--sp-2); margin-bottom:var(--sp-2); }
    .sh-label { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:var(--c-text-2); white-space:nowrap; }
    .sh-line { flex:1; height:1px; background:var(--c-border); }
    .sh-link { display:inline-flex; align-items:center; gap:3px; font-size:12px; font-weight:600; color:var(--brand); text-decoration:none; white-space:nowrap; mat-icon { font-size:14px; width:14px; height:14px; } &:hover { text-decoration:underline; } }
  `]
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  upcomingEvents: any[] = [];
  revenueChart: ChartData<'bar'> | null = null;
  today = new Date();
  currentYear = new Date().getFullYear();

  display = { totalClients: 0, activeOrders: 0, upcomingEvents: 0, activeEditing: 0 };

  workflowStages = [
    { label: 'Confirmed',     icon: 'check_circle',     color: 'linear-gradient(135deg,#6366f1,#8b5cf6)', count: 0 },
    { label: 'Shoot Done',    icon: 'photo_camera',     color: 'linear-gradient(135deg,#3b82f6,#6366f1)', count: 0 },
    { label: 'Selection',     icon: 'touch_app',        color: 'linear-gradient(135deg,#f59e0b,#f97316)', count: 0 },
    { label: 'Editing',       icon: 'auto_fix_high',    color: 'linear-gradient(135deg,#06b6d4,#3b82f6)', count: 0 },
    { label: 'Album Design',  icon: 'photo_album',      color: 'linear-gradient(135deg,#a855f7,#ec4899)', count: 0 },
    { label: 'Printing',      icon: 'print',            color: 'linear-gradient(135deg,#10b981,#059669)', count: 0 },
    { label: 'Delivered',     icon: 'local_shipping',   color: 'linear-gradient(135deg,#10b981,#065f46)', count: 0 },
  ];

  teamRoles = [
    { label: 'Photographers',  count: 0, color: '#6366f1' },
    { label: 'Videographers',  count: 0, color: '#3b82f6' },
    { label: 'Editors',        count: 0, color: '#10b981' },
    { label: 'Album Designers',count: 0, color: '#f59e0b' },
    { label: 'Freelancers',    count: 0, color: '#94a3b8' },
  ];

  calendarSnap = [
    { label: 'Upcoming Shoots',  value: '—', icon: 'photo_camera',   color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { label: 'Delivery Dates',   value: '—', icon: 'local_shipping',  color: 'linear-gradient(135deg,#10b981,#059669)' },
    { label: 'Payment Due Dates',value: '—', icon: 'payment',         color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
  ];

  recentActivity = [
    { text: 'Employee uploaded 248 raw photos',       time: '2 hours ago',   icon: 'cloud_upload',  color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { text: 'Client selected 87 photos for album',    time: '5 hours ago',   icon: 'touch_app',     color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    { text: 'Album sent for printing (Raj & Priya)',  time: 'Yesterday',     icon: 'print',         color: 'linear-gradient(135deg,#10b981,#059669)' },
    { text: 'Payment received ₹25,000',               time: 'Yesterday',     icon: 'payment',       color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
    { text: 'New booking created: Birthday Event',    time: '2 days ago',    icon: 'add_circle',    color: 'linear-gradient(135deg,#f43f5e,#ec4899)' },
  ];

  notifications = [
    { text: 'New booking assigned to you',      time: '1 hour ago',   color: 'var(--brand)',   unread: true },
    { text: 'Shoot tomorrow at 10:00 AM',       time: '3 hours ago',  color: 'var(--warning)', unread: true },
    { text: 'Photos uploaded for editing',      time: 'Yesterday',    color: '#10b981',         unread: false },
    { text: 'Album design ready for review',    time: '2 days ago',   color: 'var(--info)',     unread: false },
  ];

  employeeQuickActions = [
    { icon: 'assignment',     label: 'My Projects',  route: '/orders',    color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    { icon: 'photo_library',  label: 'Upload Photos',route: '/photos',    color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
    { icon: 'calendar_month', label: 'My Calendar',  route: '/calendar',  color: 'linear-gradient(135deg,#06b6d4,#10b981)' },
    { icon: 'settings',       label: 'My Profile',   route: '/settings',  color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
  ];

  barOpts: ChartOptions<'bar'> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor:'rgba(9,9,15,0.92)', titleFont:{ family:'Plus Jakarta Sans', size:13, weight:'bold' }, bodyFont:{ family:'Plus Jakarta Sans', size:12 }, padding:12, cornerRadius:12, borderColor:'rgba(99,102,241,0.2)', borderWidth:1 }
    },
    scales: {
      x: { grid:{ display:false }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } },
      y: { grid:{ color:'rgba(148,163,184,0.1)' }, border:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:11 }, color:'#94a3b8' } }
    }
  };

  get studioName(): string { return this.auth.studioName || 'Photography Studio'; }
  get firstName(): string {
    const name = this.auth.currentUser()?.fullName || '';
    return name.split(' ')[0] || 'there';
  }
  get roleLabel(): string {
    if (this.auth.isPhotographer()) return 'Photographer';
    if (this.auth.isVideographer()) return 'Videographer';
    if (this.auth.isEditor())       return 'Photo Editor';
    if (this.auth.isAlbumDesigner())return 'Album Designer';
    if (this.auth.isAccountant())   return 'Accountant';
    return 'Team Member';
  }
  get greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }
  get greetingEmoji(): string {
    const h = new Date().getHours();
    if (h < 12) return '☀️';
    if (h < 17) return '👋';
    return '🌙';
  }

  leadStats: LeadStats | null = null;

  constructor(private api: ApiService, public auth: AuthService, private router: Router, private leadSvc: LeadService) {}

  ngOnInit() {
    if (this.auth.isSystemAdmin()) {
      this.router.navigate(['/system-admin/dashboard'], { replaceUrl: true });
      return;
    }
    this.api.getDashboardStats().subscribe(s => {
      this.stats = s;
      this.animateCounters(s);
      this.populateWorkflow(s);
      this.populateTeam(s);
      this.updateCalendarSnap(s);
    });
    this.api.getUpcomingEvents(30).subscribe(e => this.upcomingEvents = e.slice(0, 6));
    if (this.auth.isStudioAdmin()) {
      this.leadSvc.getStats().subscribe(s => this.leadStats = s);
    }
    this.api.getRevenueChart(this.currentYear).subscribe(c => {
      this.revenueChart = {
        labels: c.months,
        datasets: [
          { label: 'Revenue',  data: c.revenue,  backgroundColor: 'rgba(99,102,241,0.85)', borderRadius: 8, borderSkipped: false },
          { label: 'Expenses', data: c.expenses, backgroundColor: 'rgba(239,68,68,0.7)',   borderRadius: 8, borderSkipped: false },
          { label: 'Profit',   data: c.profit,   backgroundColor: 'rgba(16,185,129,0.8)',  borderRadius: 8, borderSkipped: false }
        ]
      };
    });
  }

  private populateWorkflow(s: DashboardStats) {
    this.workflowStages[0].count = s.confirmedBookings  ?? 0;
    this.workflowStages[1].count = s.shootCompleted     ?? 0;
    this.workflowStages[2].count = s.selectionPending   ?? 0;
    this.workflowStages[3].count = s.editingInProgress  ?? s.activeEditing ?? 0;
    this.workflowStages[4].count = s.albumDesigning     ?? 0;
    this.workflowStages[5].count = s.printing           ?? 0;
    this.workflowStages[6].count = s.delivered          ?? 0;
  }

  private populateTeam(s: DashboardStats) {
    this.teamRoles[0].count = s.photographers  ?? 0;
    this.teamRoles[1].count = s.videographers  ?? 0;
    this.teamRoles[2].count = s.editors        ?? 0;
    this.teamRoles[3].count = s.albumDesigners ?? 0;
    this.teamRoles[4].count = s.freelancers    ?? 0;
  }

  private updateCalendarSnap(s: DashboardStats) {
    this.calendarSnap[0].value = `${s.upcomingEvents ?? 0} shoots`;
    this.calendarSnap[1].value = `${s.pendingDeliveries ?? 0} albums`;
    this.calendarSnap[2].value = `${(s.pendingPayments || 0) > 0 ? '₹' + s.pendingPayments.toLocaleString('en-IN') : 'None'}`;
  }

  animateCounters(s: DashboardStats) {
    this.animateTo('totalClients',   s.totalClients,   800);
    this.animateTo('activeOrders',   s.activeOrders,   900);
    this.animateTo('upcomingEvents', s.upcomingEvents, 600);
    this.animateTo('activeEditing',  s.activeEditing,  700);
  }

  animateTo(key: keyof typeof this.display, target: number, duration: number) {
    const start = performance.now();
    const update = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.display[key] = Math.round(ease * target);
      if (t < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

  eventIcon(type: string): string {
    const m: Record<string, string> = {
      WEDDING: 'favorite', ENGAGEMENT: 'diamond', PRE_WEDDING: 'photo_camera',
      BIRTHDAY: 'cake', MATERNITY: 'pregnant_woman', CORPORATE: 'business', OTHER: 'event'
    };
    return m[type] || 'event';
  }
}
