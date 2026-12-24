import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

interface BottomNavItem {
  icon: string;
  label: string;
  route: string;
}

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule],
  template: `
    <nav class="bottom-nav">
      @for (item of navItems; track item.route) {
        <a class="bn-item" [routerLink]="item.route" routerLinkActive="active"
          #rla="routerLinkActive" [routerLinkActiveOptions]="{exact: false}">
          <div class="bn-icon-wrap">
            <div class="bn-pill" [class.show]="rla.isActive"></div>
            <div class="bn-icon">
              <mat-icon>{{ item.icon }}</mat-icon>
            </div>
          </div>
          <span class="bn-label" [class.active-label]="rla.isActive">{{ item.label }}</span>
        </a>
      }
    </nav>
  `,
  styles: [`
    .bottom-nav {
      position: fixed; bottom: 0; left: 0; right: 0; z-index: 400;
      display: flex; align-items: stretch; justify-content: space-around;
      background: var(--glass-bg);
      backdrop-filter: blur(24px) saturate(200%);
      -webkit-backdrop-filter: blur(24px) saturate(200%);
      border-top: 1px solid var(--glass-border);
      padding: 6px 0 12px;
      box-shadow: 0 -4px 32px rgba(0,0,0,0.08), 0 -1px 0 rgba(255,255,255,0.5) inset;
    }

    .bn-item {
      display: flex; flex-direction: column; align-items: center; gap: 3px;
      flex: 1; padding: 4px 0; text-decoration: none;
      color: var(--c-text-3); transition: color var(--t-fast);
      -webkit-tap-highlight-color: transparent; cursor: pointer;
      border: none; background: none;
    }

    .bn-icon-wrap {
      position: relative; width: 44px; height: 30px;
      display: flex; align-items: center; justify-content: center;
    }

    .bn-pill {
      position: absolute; inset: 0; border-radius: var(--r-full);
      background: rgba(99,102,241,0.12);
      transform: scaleX(0); transition: transform var(--t-spring);
      &.show { transform: scaleX(1); }
    }

    .bn-icon {
      position: relative; z-index: 1;
      mat-icon { font-size: 22px; width: 22px; height: 22px; transition: transform var(--t-spring); }
    }

    .bn-label {
      font-size: 11px; font-weight: 500; line-height: 1.1;
      transition: color var(--t-fast), font-weight var(--t-fast);
      &.active-label { font-weight: 700; }
    }

    .bn-item.active {
      color: var(--brand-text);
      .bn-icon mat-icon { transform: scale(1.1); }
    }
  `]
})
export class BottomNavComponent {

  constructor(private auth: AuthService) {}

  get navItems(): BottomNavItem[] {
    if (this.auth.isSystemAdmin()) return this.systemAdminNav;
    if (this.auth.isStudioAdmin()) return this.studioAdminNav;
    if (!this.auth.studioId) return this.employeeNav.filter(i => ['/dashboard', '/settings'].includes(i.route));
    return this.employeeNav;
  }

  private readonly systemAdminNav: BottomNavItem[] = [
    { icon: 'dashboard',        label: 'Dashboard', route: '/system-admin/dashboard' },
    { icon: 'business',         label: 'Studios',   route: '/system-admin/studios' },
    { icon: 'card_membership',  label: 'Plans',     route: '/system-admin/subscriptions' },
    { icon: 'support_agent',    label: 'Support',   route: '/system-admin/support' },
    { icon: 'settings',         label: 'Settings',  route: '/settings' },
  ];

  private readonly studioAdminNav: BottomNavItem[] = [
    { icon: 'dashboard',      label: 'Home',     route: '/dashboard' },
    { icon: 'assignment',     label: 'Bookings', route: '/orders' },
    { icon: 'photo_library',  label: 'Gallery',  route: '/photos' },
    { icon: 'calendar_month', label: 'Calendar', route: '/calendar' },
    { icon: 'settings',       label: 'Settings', route: '/settings' },
  ];

  private readonly employeeNav: BottomNavItem[] = [
    { icon: 'dashboard',      label: 'Home',     route: '/dashboard' },
    { icon: 'assignment',     label: 'Projects', route: '/orders' },
    { icon: 'task_alt',       label: 'Tasks',    route: '/tasks' },
    { icon: 'calendar_month', label: 'Calendar', route: '/calendar' },
    { icon: 'person',         label: 'Profile',  route: '/settings' },
  ];
}
