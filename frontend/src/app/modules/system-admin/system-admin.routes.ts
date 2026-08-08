import { Routes } from '@angular/router';

export const systemAdminRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () => import('./system-admin-dashboard/system-admin-dashboard.component')
      .then(m => m.SystemAdminDashboardComponent),
    title: 'Platform Dashboard'
  },
  {
    path: 'studios',
    loadComponent: () => import('./studios/studios-list/studios-list.component')
      .then(m => m.StudiosListComponent),
    title: 'Manage Studios'
  },
  {
    path: 'studios/new',
    loadComponent: () => import('./studios/studio-form/studio-form.component')
      .then(m => m.StudioFormComponent),
    title: 'Create Studio'
  },
  {
    path: 'studios/:id',
    loadComponent: () => import('./studios/studio-detail/studio-detail.component')
      .then(m => m.StudioDetailComponent),
    title: 'Studio Details'
  },
  {
    path: 'studios/:id/edit',
    loadComponent: () => import('./studios/studio-form/studio-form.component')
      .then(m => m.StudioFormComponent),
    title: 'Edit Studio'
  },
  {
    path: 'subscriptions',
    loadComponent: () => import('./subscriptions/subscriptions.component')
      .then(m => m.SubscriptionsComponent),
    title: 'Subscription Management'
  },
  {
    path: 'users',
    loadComponent: () => import('./user-management/user-management.component')
      .then(m => m.UserManagementComponent),
    title: 'User Management'
  },
  {
    path: 'storage',
    loadComponent: () => import('./storage/storage-management.component')
      .then(m => m.StorageManagementComponent),
    title: 'Storage Management'
  },
  {
    path: 'reports',
    loadComponent: () => import('./reports/system-reports.component')
      .then(m => m.SystemReportsComponent),
    title: 'Platform Reports'
  },
  {
    path: 'support',
    loadComponent: () => import('./support/support-center.component')
      .then(m => m.SupportCenterComponent),
    title: 'Support Center'
  }
];
