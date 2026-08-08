import { Routes } from '@angular/router';

export const assetRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./asset-list/asset-list.component').then(m => m.AssetListComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./asset-dashboard/asset-dashboard.component').then(m => m.AssetDashboardComponent)
  },
  {
    path: 'new',
    loadComponent: () => import('./asset-form/asset-form.component').then(m => m.AssetFormComponent)
  },
  {
    path: 'assignments',
    loadComponent: () => import('./asset-assign/asset-assign.component').then(m => m.AssetAssignComponent)
  },
  {
    path: 'maintenance',
    loadComponent: () => import('./asset-maintenance/asset-maintenance.component').then(m => m.AssetMaintenanceComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./asset-detail/asset-detail.component').then(m => m.AssetDetailComponent)
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./asset-form/asset-form.component').then(m => m.AssetFormComponent)
  }
];
