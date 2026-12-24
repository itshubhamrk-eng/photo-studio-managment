import { Component, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { NavbarComponent } from '../navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { BottomNavComponent } from '../bottom-nav/bottom-nav.component';
import { LoadingService } from '../../core/services/loading.service';
import { ImpersonationBannerComponent } from '../../shared/components/impersonation-banner/impersonation-banner.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, SidebarComponent, BottomNavComponent, ImpersonationBannerComponent],
  template: `
    <!-- Global loading bar -->
    @if (loading.isLoading()) {
      <div class="global-loader">
        <div class="loader-track">
          <div class="loader-bar"></div>
        </div>
      </div>
    }

    <div class="shell-layout" [class.sidebar-mini]="mini()" [class.is-mobile]="isMobile()">

      <!-- Desktop sidebar -->
      @if (!isMobile()) {
        <aside class="shell-sidebar">
          <app-sidebar [mini]="mini()" (toggleMini)="mini.set(!mini())" />
        </aside>
      }

      <!-- Mobile overlay backdrop -->
      @if (isMobile() && drawerOpen()) {
        <div class="mobile-overlay" (click)="drawerOpen.set(false)"></div>
        <aside class="shell-sidebar-mobile animate-slide-right">
          <app-sidebar [mini]="false" (toggleMini)="drawerOpen.set(false)" (navSelected)="drawerOpen.set(false)" [mobile]="true" />
        </aside>
      }

      <!-- Main content area -->
      <div class="shell-main">
        <div class="shell-top">
          <app-impersonation-banner />
          <app-navbar
            [mini]="mini()"
            [isMobile]="isMobile()"
            (menuToggle)="isMobile() ? drawerOpen.set(!drawerOpen()) : mini.set(!mini())" />
        </div>

        <main class="shell-content bg-mesh-subtle">
          <router-outlet />
        </main>
      </div>
    </div>

    <!-- Mobile bottom nav -->
    @if (isMobile()) {
      <app-bottom-nav />
    }
  `,
  styles: [`
    /* Loading bar */
    .global-loader {
      position: fixed; top: 0; left: 0; right: 0;
      z-index: 9999; height: 3px;
    }
    .loader-track {
      height: 100%;
      background: rgba(99,102,241,0.15);
      overflow: hidden;
    }
    .loader-bar {
      height: 100%;
      background: var(--grad-brand);
      animation: loader-anim 1.8s cubic-bezier(0.4,0,0.6,1) infinite;
    }
    @keyframes loader-anim {
      0%   { transform: translateX(-100%); width: 60%; }
      50%  { transform: translateX(40%);   width: 60%; }
      100% { transform: translateX(100%);  width: 80%; }
    }

    /* Layout */
    .shell-layout {
      display: flex;
      min-height: 100vh;
      background: var(--c-bg);
    }

    /* Desktop sidebar slot */
    .shell-sidebar {
      width: var(--sidebar-w);
      flex-shrink: 0;
      transition: width var(--t-slow);
      position: sticky; top: 0;
      height: 100vh;
      z-index: 100;
    }
    .shell-layout.sidebar-mini .shell-sidebar {
      width: var(--sidebar-w-mini);
    }

    /* Mobile sidebar (overlay) */
    .shell-sidebar-mobile {
      position: fixed; left: 0; top: 0; bottom: 0;
      width: 280px; z-index: 500;
    }

    /* Backdrop */
    .mobile-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.45);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      z-index: 499;
      animation: fade-in 0.2s ease both;
    }

    /* Main */
    .shell-main {
      flex: 1; min-width: 0;
      display: flex; flex-direction: column;
    }

    /* Header (and the "viewing as studio" banner) stays in view while the page scrolls */
    .shell-top { position: sticky; top: 0; z-index: 50; }

    .shell-content {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      min-height: 0;
    }

    /* Mobile bottom padding */
    .shell-layout.is-mobile .shell-content {
      padding-bottom: 76px;
    }
  `]
})
export class ShellComponent implements OnInit {
  mini       = signal(false);
  isMobile   = signal(false);
  drawerOpen = signal(false);

  constructor(private bp: BreakpointObserver, public loading: LoadingService) {}

  ngOnInit() {
    this.bp.observe([Breakpoints.Handset, Breakpoints.TabletPortrait])
      .subscribe(r => {
        this.isMobile.set(r.matches);
        if (r.matches) this.mini.set(false);
      });
  }
}
