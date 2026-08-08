import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule,
    MatMenuModule, MatTooltipModule, MatBadgeModule, MatDividerModule],
  template: `
    <header class="navbar glass" [class.navbar-impersonating]="auth.isImpersonating()">

      <!-- Left: menu toggle + page title -->
      <div class="navbar-left">
        <button class="nav-icon-btn" (click)="menuToggle.emit()"
          [matTooltip]="mini ? 'Expand menu' : 'Collapse menu'">
          <mat-icon>{{ isMobile ? 'menu' : (mini ? 'menu_open' : 'menu') }}</mat-icon>
        </button>

        <div class="page-info">
          <div class="page-icon" [style.background]="currentPageColor">
            <mat-icon>{{ currentPageIcon }}</mat-icon>
          </div>
          <span class="page-title">{{ currentPage }}</span>
        </div>
      </div>

      <!-- Right: actions -->
      <div class="navbar-right">

        <!-- Search trigger -->
        <button class="search-trigger" matTooltip="Quick search">
          <mat-icon>search</mat-icon>
          @if (!isMobile) {
            <span class="search-hint">Search…</span>
            <kbd class="kbd">⌘K</kbd>
          }
        </button>

        <!-- Theme toggle -->
        <button class="nav-icon-btn theme-btn" (click)="theme.toggleTheme()"
          [matTooltip]="theme.isDark ? 'Switch to light' : 'Switch to dark'">
          <div class="theme-icon-wrap" [class.dark]="theme.isDark">
            <mat-icon class="sun">light_mode</mat-icon>
            <mat-icon class="moon">dark_mode</mat-icon>
          </div>
        </button>

        <!-- Notifications -->
        <button class="nav-icon-btn notif-btn" matTooltip="Notifications">
          <mat-icon>notifications</mat-icon>
          <span class="notif-dot"></span>
        </button>

        <!-- Impersonation badge -->
        @if (auth.isImpersonating()) {
          <div class="imp-badge">
            <mat-icon>manage_accounts</mat-icon>
            @if (!isMobile) { <span>{{ auth.impersonation()?.studioName }}</span> }
          </div>
        }

        <!-- User menu -->
        <button class="user-pill" [matMenuTriggerFor]="userMenu">
          <div class="user-av avatar-gradient" style="font-size:11px;font-weight:800">
            {{ initials }}
          </div>
          @if (!isMobile) {
            <span class="user-name-pill">{{ (auth.currentUser()?.fullName || '').split(' ')[0] }}</span>
            <mat-icon class="pill-chevron">expand_more</mat-icon>
          }
        </button>

        <mat-menu #userMenu class="premium-menu" xPosition="before">
          <div class="menu-profile" (click)="$event.stopPropagation()">
            <div class="user-av-lg avatar-gradient" style="font-size:14px;font-weight:800">
              {{ initials }}
            </div>
            <div class="menu-user-info">
              <div class="menu-user-name">{{ auth.currentUser()?.fullName }}</div>
              <div class="menu-user-email">{{ auth.currentUser()?.email }}</div>
            </div>
          </div>
          <mat-divider />
          <button mat-menu-item routerLink="/settings">
            <mat-icon>settings</mat-icon> Settings
          </button>
          <button mat-menu-item>
            <mat-icon>person_outline</mat-icon> Profile
          </button>
          <mat-divider />
          <button mat-menu-item (click)="auth.logout()" class="menu-logout">
            <mat-icon>logout</mat-icon> Sign out
          </button>
        </mat-menu>
      </div>
    </header>
  `,
  styles: [`
    .navbar {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 var(--sp-3); height: 64px;   /* 64 = 8×8, always a clean 8px multiple */
      position: sticky; top: 0; z-index: 50;
      border-bottom: 1px solid var(--c-border);
      border-radius: 0;
      flex-shrink: 0;
    }

    .navbar-left, .navbar-right {
      display: flex; align-items: center; gap: 6px;
    }

    /* Icon button */
    .nav-icon-btn {
      width: 36px; height: 36px; border-radius: var(--r-md);
      border: none; background: transparent; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: var(--c-text-2); transition: all var(--t-fast);
      flex-shrink: 0;
      mat-icon { font-size: 20px; width: 20px; height: 20px; }
      &:hover { background: var(--c-surface-2); color: var(--c-text); }
    }

    /* Page info */
    .page-info {
      display: flex; align-items: center; gap: 8px; margin-left: 4px;
    }
    .page-icon {
      width: 28px; height: 28px; border-radius: var(--r-sm);
      display: flex; align-items: center; justify-content: center;
      mat-icon { font-size: 15px; width: 15px; height: 15px; color: white; }
    }
    .page-title {
      font-size: 15px; font-weight: 700; color: var(--c-text); letter-spacing: -0.2px;
    }

    /* Search */
    .search-trigger {
      display: flex; align-items: center; gap: 8px;
      padding: 7px 12px; border-radius: var(--r-full);
      border: 1.5px solid var(--c-border);
      background: var(--c-surface-2);
      cursor: pointer; color: var(--c-text-2);
      transition: all var(--t-fast); font-family: 'Plus Jakarta Sans', sans-serif;
      mat-icon { font-size: 16px; width: 16px; height: 16px; }
      &:hover { border-color: var(--brand); background: var(--brand-alpha); color: var(--brand); }
    }
    .search-hint {
      font-size: 12.5px; font-weight: 500; color: var(--c-text-3);
      @media (max-width: 900px) { display: none; }
    }
    .kbd {
      font-size: 10px; font-weight: 600;
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: 4px; padding: 1px 5px; color: var(--c-text-3);
      font-family: monospace;
      @media (max-width: 900px) { display: none; }
    }

    /* Theme toggle */
    .theme-icon-wrap {
      position: relative; width: 20px; height: 20px;
      .sun, .moon {
        position: absolute; font-size: 20px; width: 20px; height: 20px;
        transition: all var(--t-base);
      }
      .sun  { opacity: 1; transform: rotate(0deg) scale(1); }
      .moon { opacity: 0; transform: rotate(-90deg) scale(0.6); }
      &.dark {
        .sun  { opacity: 0; transform: rotate(90deg) scale(0.6); }
        .moon { opacity: 1; transform: rotate(0deg) scale(1); }
      }
    }

    /* Notifications */
    .notif-btn { position: relative; }
    .notif-dot {
      position: absolute; top: 7px; right: 7px;
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--danger);
      border: 2px solid var(--c-surface);
      animation: pulse-brand 2s ease-in-out infinite;
    }

    /* User pill */
    .user-pill {
      display: flex; align-items: center; gap: 8px;
      padding: 4px 10px 4px 4px; border-radius: var(--r-full);
      border: 1.5px solid var(--c-border);
      background: var(--c-surface);
      cursor: pointer; transition: all var(--t-fast);
      &:hover { border-color: var(--brand); background: var(--brand-alpha); }
    }
    .user-av {
      width: 28px; height: 28px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      color: white; flex-shrink: 0;
    }
    .user-av-lg {
      width: 42px; height: 42px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      color: white; flex-shrink: 0;
    }
    .user-name-pill { font-size: 13px; font-weight: 600; color: var(--c-text); }
    .pill-chevron { font-size: 16px; width: 16px; height: 16px; color: var(--c-text-3); }

    /* Menu */
    .menu-profile {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 16px 12px; cursor: default;
    }
    .menu-user-info { min-width: 0; }
    .menu-user-name  { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .menu-user-email { font-size: 12px; color: var(--c-text-2); margin-top: 1px; }
    .menu-logout { color: var(--danger) !important; mat-icon { color: var(--danger) !important; } }

    /* Impersonation mode */
    .navbar-impersonating {
      border-bottom-color: #f59e0b;
      background: color-mix(in srgb, var(--c-surface) 92%, #f59e0b 8%);
    }
    .imp-badge {
      display: flex; align-items: center; gap: 5px;
      background: linear-gradient(135deg,#f59e0b,#f97316);
      color: white; border-radius: 999px; padding: 4px 10px;
      font-size: 11.5px; font-weight: 700;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }

    /* Mobile */
    @media (max-width: 600px) {
      .page-title { display: none; }
      .page-icon  { display: none; }
    }
  `]
})
export class NavbarComponent {
  @Input() mini     = false;
  @Input() isMobile = false;
  @Output() menuToggle = new EventEmitter<void>();

  constructor(public auth: AuthService, public theme: ThemeService) {}

  get initials(): string {
    return (this.auth.currentUser()?.fullName || 'U')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  private get routeKey(): string {
    const parts = window.location.pathname.replace(/^\//, '').split('/');
    if (parts[0] === 'system-admin' && parts[1]) return parts[1];
    return parts[0];
  }

  get currentPage(): string {
    return this.pageMap[this.routeKey]?.label || 'Studio Pro';
  }

  get currentPageIcon(): string {
    return this.pageMap[this.routeKey]?.icon || 'photo_camera';
  }

  get currentPageColor(): string {
    return this.pageMap[this.routeKey]?.color || 'var(--grad-brand)';
  }

  private pageMap: Record<string, { label: string; icon: string; color: string }> = {
    // Studio / Employee routes
    dashboard:       { label: 'Dashboard',            icon: 'dashboard',           color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    clients:         { label: 'Clients',              icon: 'people',              color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    orders:          { label: 'Bookings',             icon: 'assignment',          color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
    payments:        { label: 'Payments',             icon: 'payment',             color: 'linear-gradient(135deg,#10b981,#059669)' },
    expenses:        { label: 'Expenses',             icon: 'receipt_long',        color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
    photos:          { label: 'Gallery',              icon: 'photo_library',       color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
    workflow:        { label: 'Workflow',             icon: 'timeline',            color: 'linear-gradient(135deg,#8b5cf6,#a855f7)' },
    albums:          { label: 'Albums',               icon: 'photo_album',         color: 'linear-gradient(135deg,#f43f5e,#ec4899)' },
    calendar:        { label: 'Calendar',             icon: 'calendar_month',      color: 'linear-gradient(135deg,#06b6d4,#10b981)' },
    reports:         { label: 'Reports',              icon: 'bar_chart',           color: 'linear-gradient(135deg,#6366f1,#06b6d4)' },
    settings:        { label: 'Settings',             icon: 'settings',            color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
    employees:       { label: 'Employees',            icon: 'badge',               color: 'linear-gradient(135deg,#3b82f6,#10b981)' },
    vendors:         { label: 'Vendors',              icon: 'storefront',          color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
    tasks:           { label: 'My Tasks',             icon: 'task_alt',            color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
    // System Admin routes
    'system-admin':  { label: 'Platform Admin',       icon: 'admin_panel_settings',color: 'linear-gradient(135deg,#1e1b4b,#312e81)' },
    studios:         { label: 'Studios',              icon: 'business',            color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
    subscriptions:   { label: 'Subscriptions',        icon: 'card_membership',     color: 'linear-gradient(135deg,#10b981,#059669)' },
    users:           { label: 'User Management',      icon: 'manage_accounts',     color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
    storage:         { label: 'Storage Management',   icon: 'storage',             color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
    support:         { label: 'Support Center',       icon: 'support_agent',       color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
  };
}
