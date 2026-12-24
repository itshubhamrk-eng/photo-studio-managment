import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { subscriptionGuard } from './core/guards/subscription.guard';

const FINANCE = roleGuard(['ROLE_STUDIO_ADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_ACCOUNTANT']);
const MANAGEMENT = roleGuard(['ROLE_STUDIO_ADMIN', 'ROLE_ADMIN', 'ROLE_MANAGER']);
const STUDIO_ADMIN = roleGuard(['ROLE_STUDIO_ADMIN', 'ROLE_ADMIN']);

export const routes: Routes = [
  /* ── Auth ─────────────────────────────────────────────────── */
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/auth.routes').then(m => m.authRoutes)
  },

  /* ── Shell (all authenticated pages) ──────────────────────── */
  {
    path: '',
    loadComponent: () => import('./layout/shell/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      /* ── Subscription (always accessible even when blocked) ─── */
      {
        path: 'subscription',
        loadComponent: () => import('./modules/subscription/subscription.component').then(m => m.SubscriptionComponent),
        title: 'Subscription',
        canActivate: [STUDIO_ADMIN]
      },

      /* ── Studio-level features (subscription-gated) ──────────── */
      {
        path: 'dashboard',
        loadComponent: () => import('./modules/dashboard/dashboard.component').then(m => m.DashboardComponent),
        title: 'Dashboard'
      },
      {
        path: 'clients',
        loadChildren: () => import('./modules/clients/clients.routes').then(m => m.clientRoutes),
        title: 'Clients',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'orders',
        loadChildren: () => import('./modules/orders/orders.routes').then(m => m.orderRoutes),
        title: 'Bookings',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'packages',
        loadChildren: () => import('./modules/packages/packages.routes').then(m => m.packageRoutes),
        title: 'Packages',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'payments',
        loadComponent: () => import('./modules/payments/payments.component').then(m => m.PaymentsComponent),
        title: 'Payments',
        canActivate: [FINANCE, subscriptionGuard]
      },
      {
        path: 'expenses',
        loadComponent: () => import('./modules/expenses/expenses.component').then(m => m.ExpensesComponent),
        title: 'Expenses',
        canActivate: [FINANCE, subscriptionGuard]
      },
      {
        path: 'workflow',
        loadComponent: () => import('./modules/workflow/workflow-list.component').then(m => m.WorkflowListComponent),
        title: 'Workflow',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'photos',
        loadChildren: () => import('./modules/photos/photos.routes').then(m => m.photoRoutes),
        title: 'Photos',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'albums',
        loadComponent: () => import('./modules/albums/albums.component').then(m => m.AlbumsComponent),
        title: 'Albums',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'highlight-reels',
        loadComponent: () => import('./modules/highlight-reels/highlight-reels.component').then(m => m.HighlightReelsComponent),
        title: 'Highlight Reels',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'calendar',
        loadComponent: () => import('./modules/calendar/calendar.component').then(m => m.CalendarViewComponent),
        title: 'Calendar',
        canActivate: [subscriptionGuard]
      },
      {
        path: 'reports',
        loadComponent: () => import('./modules/reports/reports.component').then(m => m.ReportsComponent),
        title: 'Reports',
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_STUDIO_ADMIN', 'ROLE_SYSTEM_ADMIN']), subscriptionGuard]
      },
      {
        path: 'settings',
        loadComponent: () => import('./modules/settings/settings.component').then(m => m.SettingsComponent),
        title: 'Settings'
      },

      /* ── Assets (studio-wide) ───────────────────────────── */
      {
        path: 'assets',
        loadChildren: () => import('./modules/assets/assets.routes').then(m => m.assetRoutes),
        title: 'Assets',
        canActivate: [subscriptionGuard]
      },

      /* ── Employees (studio-wide) ─────────────────────────── */
      {
        path: 'employees',
        loadChildren: () => import('./modules/employees/employees.routes').then(m => m.employeeRoutes),
        title: 'Employees',
        canActivate: [MANAGEMENT]
      },

      /* ── Attendance (studio-wide) ─────────────────────────── */
      {
        path: 'attendance',
        loadComponent: () => import('./modules/attendance/attendance.component').then(m => m.AttendanceComponent),
        title: 'Attendance'
      },

      /* ── Support Center (studio admins raise tickets here) ─ */
      {
        path: 'support-center',
        loadChildren: () => import('./modules/support-center/support-center.routes').then(m => m.supportCenterRoutes),
        title: 'Support Center'
      },

      /* ── Leads / CRM ─────────────────────────────────────── */
      {
        path: 'leads',
        loadChildren: () => import('./modules/leads/leads.routes').then(m => m.leadRoutes),
        title: 'Leads',
        canActivate: [MANAGEMENT, subscriptionGuard]
      },

      /* ── Studio Website Configuration ───────────────────── */
      {
        path: 'website',
        loadChildren: () => import('./modules/website/website.routes').then(m => m.websiteRoutes),
        title: 'Website',
        canActivate: [STUDIO_ADMIN, subscriptionGuard]
      },

      /* ── Vendors (studio-wide) ───────────────────────────── */
      {
        path: 'vendors',
        loadComponent: () => import('./modules/vendors/vendors.component').then(m => m.VendorsComponent),
        title: 'Vendors'
      },

      /* ── Tasks (employee & studio) ───────────────────────── */
      {
        path: 'tasks',
        loadComponent: () => import('./modules/tasks/tasks.component').then(m => m.TasksComponent),
        title: 'Tasks'
      },

      /* ── System Admin (ROLE_SYSTEM_ADMIN only) ───────────── */
      {
        path: 'system-admin',
        loadChildren: () => import('./modules/system-admin/system-admin.routes').then(m => m.systemAdminRoutes),
        canActivate: [roleGuard(['ROLE_SYSTEM_ADMIN'])],
        title: 'System Admin'
      }
    ]
  },

  /* ── Client Portal (public) ───────────────────────────────── */
  {
    path: 'client-portal',
    loadChildren: () => import('./modules/client-portal/client-portal.routes').then(m => m.clientPortalRoutes)
  },

  /* ── Client Photo Selection (public; link key + 6-digit code) ── */
  {
    path: 'select/:key',
    loadComponent: () => import('./modules/photo-selection/client-selection.component').then(m => m.ClientSelectionComponent),
    title: 'Select your photos'
  },

  /* ── Public Studio Website (no auth) ─────────────────────── */
  {
    path: 'studio/:slug',
    loadComponent: () => import('./modules/studio-website/studio-inquiry.component').then(m => m.StudioInquiryComponent),
    title: 'Studio Website'
  },

  { path: '**', redirectTo: 'dashboard' }
];
