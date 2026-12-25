import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  icon: string;
  label: string;
  route: string;
  color?: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule, MatTooltipModule],
  template: `
    <nav class="sidebar" [class.mini]="mini">

      <!-- Logo -->
      <a class="sidebar-logo" [routerLink]="homePath" aria-label="Dashboard" (click)="mobile && navSelected.emit()">
        <div class="logo-icon" [class.logo-sysadmin]="auth.isSystemAdmin()">
          <mat-icon>{{ auth.isSystemAdmin() ? 'admin_panel_settings' : 'photo_camera' }}</mat-icon>
          <div class="logo-glow"></div>
        </div>
        @if (!mini) {
          <div class="logo-text animate-fade-in">
            <span class="logo-name">Studio<span class="text-grad">Pro</span></span>
            <span class="logo-tagline">{{ auth.isSystemAdmin() ? 'Platform Admin' : 'Photography Suite' }}</span>
          </div>
        }
      </a>

      <!-- Scroll area -->
      <div class="sidebar-scroll">

        <!-- User card -->
        @if (!mini) {
          <div class="user-card animate-fade-in" [class.sysadmin-card]="auth.isSystemAdmin()">
            <div class="user-avatar avatar-gradient avatar-status"
              style="width:38px;height:38px;font-size:14px">
              {{ initials }}
            </div>
            <div class="user-info">
              <div class="user-name truncate">{{ auth.currentUser()?.fullName }}</div>
              <div class="user-role">
                <span class="role-pill" [class.role-studioadmin]="!auth.isSystemAdmin() && auth.isStudioAdmin()">
                  {{ roleLabel }}
                </span>
              </div>
            </div>
            @if (!auth.isSystemAdmin() && auth.studioName) {
              <div class="studio-tag truncate" [title]="auth.studioName">{{ auth.studioName }}</div>
            }
          </div>
        } @else {
          <div class="mini-avatar-wrap">
            <div class="user-avatar avatar-gradient avatar-status"
              style="width:38px;height:38px;font-size:14px"
              [matTooltip]="auth.currentUser()?.fullName || ''" matTooltipPosition="right">
              {{ initials }}
            </div>
          </div>
        }

        <!-- Nav sections -->
        @for (section of visibleSections; track section.label) {
          @if (!mini) {
            <div class="nav-section-label">{{ section.label }}</div>
          } @else if (!$first) {
            <div class="mini-divider"></div>
          }
          <div class="nav-list">
            @for (item of section.items; track item.route) {
              <a class="nav-item"
                [routerLink]="item.route"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{exact: false}"
                [matTooltip]="mini ? item.label : ''" [attr.aria-label]="item.label"
                matTooltipPosition="right"
                (click)="mobile && navSelected.emit()">
                <div class="nav-icon" [style.background]="item.color">
                  <mat-icon>{{ item.icon }}</mat-icon>
                </div>
                @if (!mini) { <span class="nav-label">{{ item.label }}</span> }
                <div class="nav-active-bar"></div>
              </a>
            }
          </div>
        }

      </div>

      <!-- Bottom -->
      <div class="sidebar-bottom">
        <div class="mini-divider"></div>
        <button class="nav-item logout-btn"
          aria-label="Sign out" (click)="auth.logout()"
          [matTooltip]="mini ? 'Sign out' : ''" matTooltipPosition="right">
          <div class="nav-icon logout-icon"><mat-icon>logout</mat-icon></div>
          @if (!mini) { <span class="nav-label">Sign out</span> }
        </button>
        @if (!mobile) {
          <button class="collapse-btn" (click)="toggleMini.emit()"
            [matTooltip]="mini ? 'Expand' : 'Collapse'" matTooltipPosition="right" [attr.aria-label]="mini ? 'Expand' : 'Collapse'">
            <mat-icon>{{ mini ? 'chevron_right' : 'chevron_left' }}</mat-icon>
          </button>
        }
      </div>
    </nav>
  `,
  styles: [`
    .sidebar {
      height: 100%; background: var(--sidebar-bg);
      backdrop-filter: blur(24px) saturate(180%);
      -webkit-backdrop-filter: blur(24px) saturate(180%);
      border-right: 1px solid var(--c-border);
      display: flex; flex-direction: column; overflow: hidden;
      transition: width var(--t-slow);
    }

    /* Logo */
    .sidebar-logo { display:flex; text-decoration:none; align-items:center; gap:10px; padding:16px 14px; cursor:pointer; min-height:62px; flex-shrink:0; transition:opacity var(--t-fast); &:hover { opacity:0.85; } }
    .logo-icon { width:36px; height:36px; border-radius:var(--r-lg); background:var(--grad-brand); display:flex; align-items:center; justify-content:center; flex-shrink:0; position:relative; box-shadow:0 4px 12px rgba(99,102,241,0.35); mat-icon { font-size:20px; width:20px; height:20px; color:white; z-index:1; position:relative; } }
    .logo-icon.logo-sysadmin { background:linear-gradient(135deg,#1e1b4b,#312e81); box-shadow:0 4px 12px rgba(30,27,75,0.5); }
    .logo-glow { position:absolute; inset:-4px; border-radius:calc(var(--r-lg) + 4px); background:var(--grad-brand); opacity:0.15; filter:blur(8px); }
    .logo-name { font-size:16px; font-weight:800; display:block; color:var(--c-text); letter-spacing:-0.3px; }
    .logo-tagline { font-size:11px; color:var(--c-text-3); font-weight:500; letter-spacing:0.4px; display:block; margin-top:1px; }

    /* Scroll */
    .sidebar-scroll { flex:1; overflow-y:auto; overflow-x:hidden; padding:0 0 8px; &::-webkit-scrollbar { width:0; } }

    /* User card */
    .user-card { display:flex; align-items:center; gap:10px; padding:10px 14px; margin:8px 8px 4px; border-radius:var(--r-lg); background:var(--c-surface-2); border:1px solid var(--c-border); flex-wrap:wrap; }
    .user-card.sysadmin-card { background:rgba(30,27,75,0.15); border-color:rgba(99,102,241,0.2); }
    .user-info { flex:1; min-width:0; }
    .user-name { font-size:13px; font-weight:700; color:var(--c-text); line-height:1.3; }
    .user-role { margin-top:2px; }
    .role-pill { font-size:11px; font-weight:700; padding:2px 8px; border-radius:var(--r-full); background:var(--c-surface); color:var(--brand-text); }
    .role-studioadmin { background:var(--c-surface); color:var(--success-text); }
    .studio-tag { font-size:11px; font-weight:600; padding:2px 7px; background:var(--brand-alpha); color:var(--brand-text); border-radius:var(--r-full); width:100%; }
    .mini-avatar-wrap { display:flex; justify-content:center; padding:8px 0 4px; }
    .mini-divider { height:1px; background:var(--c-border); margin:8px 10px; }

    /* Nav section label */
    .nav-section-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1.2px; color:var(--c-text-3); padding:0 16px; margin:14px 0 4px; }

    /* Nav list */
    .nav-list { padding:0 var(--sp-1); display:flex; flex-direction:column; gap:2px; }

    /* Nav item */
    .nav-item {
      display:flex; align-items:center; gap:10px;
      padding:7px 8px; border-radius:var(--r-md);
      cursor:pointer; border:none; background:transparent;
      color:var(--c-text-2); text-decoration:none;
      transition:all var(--t-fast);
      font-family:'Plus Jakarta Sans',sans-serif; font-size:13px; font-weight:500; width:100%;
      position:relative; overflow:hidden;
      &:hover { background:var(--c-surface-2); color:var(--c-text); .nav-icon { transform:scale(1.05); } }
    }
    .nav-item.active {
      background:rgba(99,102,241,0.08); color:var(--brand-text); font-weight:700;
      .nav-icon { box-shadow:0 4px 12px rgba(99,102,241,0.3); }
      .nav-active-bar { opacity:1; }
    }
    .nav-active-bar { position:absolute; left:0; top:20%; bottom:20%; width:3px; border-radius:0 var(--r-full) var(--r-full) 0; background:var(--grad-brand); opacity:0; transition:opacity var(--t-fast); }
    .nav-icon { width:32px; height:32px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; background:transparent; transition:all var(--t-base); mat-icon { font-size:18px; width:18px; height:18px; color:white; } }
    .nav-label { flex:1; text-align:left; }

    /* Logout */
    .logout-btn { margin:0 var(--sp-1); width:calc(100% - 16px); .nav-icon { background:transparent !important; } &:hover { background:rgba(239,68,68,0.08) !important; color:var(--danger-text) !important; .logout-icon { background:rgba(239,68,68,0.12) !important; } } }
    .logout-icon { mat-icon { color:var(--danger-text) !important; } }

    /* Bottom */
    .sidebar-bottom { padding:4px 0 8px; flex-shrink:0; }
    .collapse-btn { width:calc(100% - 12px); height:32px; margin:6px 6px 0; background:transparent; border:1px dashed var(--c-border); border-radius:var(--r-md); cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; justify-content:center; transition:all var(--t-fast); mat-icon { font-size:18px; } &:hover { background:var(--c-surface-2); color:var(--c-text-2); border-color:var(--c-border-2); } }

    /* Mini mode */
    .sidebar.mini {
      .nav-item { justify-content:center; padding:7px 0; }
      .nav-label { display:none; }
      .nav-list { padding:0 6px; }
      .collapse-btn { margin:6px auto 0; width:40px; }
      .sidebar-logo { justify-content:center; padding:16px 0; }
    }
  `]
})
export class SidebarComponent {
  @Input() mini   = false;
  @Input() mobile = false;
  @Output() toggleMini  = new EventEmitter<void>();
  @Output() navSelected = new EventEmitter<void>();

  constructor(public auth: AuthService) {}

  get homePath(): string {
    return this.auth.isSystemAdmin() ? '/system-admin/dashboard' : '/dashboard';
  }

  get visibleSections(): NavSection[] {
    if (this.auth.isSystemAdmin()) return this.systemAdminSections;
    if (this.auth.isStudioAdmin()) return this.studioAdminSections;
    if (!this.auth.studioId) {
      return [{ label: 'Account', items: this.employeeSections.flatMap(s => s.items).filter(i => ['/dashboard', '/settings'].includes(i.route)) }];
    }
    return this.employeeSections.filter(s => s.items.length > 0);
  }

  /* ── SYSTEM ADMIN — Platform Management ──────────────── */
  private readonly systemAdminSections: NavSection[] = [
    {
      label: 'Platform',
      items: [
        { icon: 'dashboard',           label: 'Dashboard',         route: '/system-admin/dashboard',      color: 'linear-gradient(135deg,#1e1b4b,#312e81)' },
        { icon: 'business',            label: 'Studios',           route: '/system-admin/studios',        color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
      ]
    },
    {
      label: 'Billing',
      items: [
        { icon: 'card_membership',     label: 'Subscriptions',     route: '/system-admin/subscriptions',  color: 'linear-gradient(135deg,#10b981,#059669)' },
      ]
    },
    {
      label: 'Management',
      items: [
        { icon: 'manage_accounts',     label: 'Users',             route: '/system-admin/users',          color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
        { icon: 'storage',             label: 'Storage',           route: '/system-admin/storage',        color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
      ]
    },
    {
      label: 'Analytics',
      items: [
        { icon: 'bar_chart',           label: 'Reports',           route: '/system-admin/reports',        color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
      ]
    },
    {
      label: 'Support',
      items: [
        { icon: 'support_agent',       label: 'Support Center',    route: '/system-admin/support',        color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
      ]
    },
    {
      label: 'System',
      items: [
        { icon: 'settings',            label: 'Settings',          route: '/settings',                    color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
      ]
    },
  ];

  /* ── STUDIO ADMIN — Full Business Dashboard ──────────── */
  private get studioAdminSections(): NavSection[] {
    return [
      {
        label: 'Main',
        items: [
          { icon: 'dashboard',      label: 'Dashboard',   route: '/dashboard',  color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
          { icon: 'contacts',       label: 'Leads',       route: '/leads',      color: 'linear-gradient(135deg,#f43f5e,#f97316)' },
          { icon: 'people',         label: 'Clients',     route: '/clients',    color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
          { icon: 'assignment',     label: 'Bookings',    route: '/orders',     color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
          { icon: 'card_giftcard',  label: 'Packages',    route: '/packages',   color: 'linear-gradient(135deg,#f97316,#f43f5e)' },
          { icon: 'calendar_month', label: 'Calendar',    route: '/calendar',   color: 'linear-gradient(135deg,#06b6d4,#10b981)' },
        ]
      },
      {
        label: 'Studio Work',
        items: [
          { icon: 'task_alt',       label: 'Tasks',       route: '/tasks',      color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
          { icon: 'photo_library',  label: 'Gallery',     route: '/photos',     color: 'linear-gradient(135deg,#a855f7,#ec4899)' },
          { icon: 'photo_album',    label: 'Albums',      route: '/albums',     color: 'linear-gradient(135deg,#f43f5e,#ec4899)' },
          { icon: 'movie',          label: 'Highlight Reels', route: '/highlight-reels', color: 'linear-gradient(135deg,#ec4899,#f97316)' },
          { icon: 'timeline',       label: 'Workflow',    route: '/workflow',   color: 'linear-gradient(135deg,#8b5cf6,#a855f7)' },
        ]
      },
      {
        label: 'Finance',
        items: [
          { icon: 'payment',        label: 'Payments',    route: '/payments',   color: 'linear-gradient(135deg,#10b981,#059669)' },
          { icon: 'receipt_long',   label: 'Expenses',    route: '/expenses',   color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
        ]
      },
      {
        label: 'Team & Vendors',
        items: [
          { icon: 'badge',          label: 'Employees',   route: '/employees',  color: 'linear-gradient(135deg,#3b82f6,#10b981)' },
          { icon: 'fact_check',     label: 'Attendance',  route: '/attendance', color: 'linear-gradient(135deg,#3b82f6,#10b981)' },
          { icon: 'storefront',     label: 'Vendors',     route: '/vendors',    color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
          { icon: 'inventory_2',    label: 'Assets',      route: '/assets',     color: 'linear-gradient(135deg,#8b5cf6,#6366f1)' },
        ]
      },
      {
        label: 'Admin',
        items: [
          { icon: 'bar_chart',      label: 'Reports',     route: '/reports',   color: 'linear-gradient(135deg,#6366f1,#06b6d4)' },
          { icon: 'language',       label: 'Website',     route: '/website',   color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
          { icon: 'settings',       label: 'Settings',    route: '/settings',  color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
        ]
      },
      {
        label: 'Help',
        items: [
          { icon: 'support_agent',  label: 'Support',     route: '/support-center',  color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
        ]
      },
    ];
  }

  /* ── EMPLOYEE — Task-focused, no admin/finance ───────── */
  private get employeeSections(): NavSection[] {
    const canPhotos = this.auth.isPhotographer() || this.auth.isVideographer() || this.auth.isEditor() || this.auth.isManager();
    const canAlbums = this.auth.isAlbumDesigner() || this.auth.isManager();
    const canFinance = this.auth.isAccountant() || this.auth.isManager();

    return [
      {
        label: 'My Work',
        items: [
          { icon: 'dashboard',      label: 'Dashboard',     route: '/dashboard',  color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
          { icon: 'assignment',     label: 'My Projects',   route: '/orders',     color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
          { icon: 'task_alt',       label: 'Tasks',         route: '/tasks',      color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
          { icon: 'calendar_month', label: 'Calendar',      route: '/calendar',   color: 'linear-gradient(135deg,#06b6d4,#10b981)' },
          { icon: 'fact_check',     label: 'Attendance',    route: '/attendance', color: 'linear-gradient(135deg,#3b82f6,#10b981)' },
        ]
      },
      {
        label: 'Studio',
        items: [
          ...(canPhotos  ? [{ icon: 'photo_library', label: 'Photos',   route: '/photos',    color: 'linear-gradient(135deg,#a855f7,#ec4899)' }] : []),
          ...(canAlbums  ? [{ icon: 'photo_album',   label: 'Albums',   route: '/albums',    color: 'linear-gradient(135deg,#f43f5e,#ec4899)' }] : []),
          ...(canPhotos  ? [{ icon: 'movie', label: 'Highlight Reels', route: '/highlight-reels', color: 'linear-gradient(135deg,#ec4899,#f97316)' }] : []),
          { icon: 'timeline',       label: 'Workflow',      route: '/workflow',   color: 'linear-gradient(135deg,#8b5cf6,#a855f7)' },
          { icon: 'inventory_2',    label: 'Assets',        route: '/assets',     color: 'linear-gradient(135deg,#8b5cf6,#6366f1)' },
        ]
      },
      {
        label: this.auth.isManager() ? 'Business' : 'Finance',
        items: [
          ...(this.auth.isManager() ? [
            { icon: 'contacts',     label: 'Leads',         route: '/leads',      color: 'linear-gradient(135deg,#f43f5e,#f97316)' },
            { icon: 'people',       label: 'Clients',       route: '/clients',    color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
            { icon: 'badge',        label: 'Employees',     route: '/employees',  color: 'linear-gradient(135deg,#3b82f6,#10b981)' },
          ] : []),
          ...(canFinance ? [
            { icon: 'payment',      label: 'Payments',      route: '/payments',   color: 'linear-gradient(135deg,#10b981,#059669)' },
            { icon: 'receipt_long', label: 'Expenses',      route: '/expenses',   color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
          ] : [])
        ]
      },
      {
        label: 'Account',
        items: [
          { icon: 'settings',       label: 'Profile',       route: '/settings',        color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
          { icon: 'support_agent',  label: 'Support',       route: '/support-center',  color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
        ]
      },
    ];
  }

  get initials(): string {
    return (this.auth.currentUser()?.fullName || 'U')
      .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  get roleLabel(): string {
    if (this.auth.isSystemAdmin())   return 'System Admin';
    if (this.auth.isStudioAdmin())   return 'Studio Admin';
    if (this.auth.isManager())       return 'Manager';
    if (this.auth.isPhotographer())  return 'Photographer';
    if (this.auth.isVideographer())  return 'Videographer';
    if (this.auth.isEditor())        return 'Photo Editor';
    if (this.auth.isAlbumDesigner()) return 'Album Designer';
    if (this.auth.isAccountant())    return 'Accountant';
    if (this.auth.isFreelancer())    return 'Freelancer';
    return 'Member';
  }
}
