import { Routes } from '@angular/router';

export const packageRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./packages-list/packages-list.component').then(m => m.PackagesListComponent)
  },
  {
    path: 'new',
    loadComponent: () => import('./package-form/package-form.component').then(m => m.PackageFormComponent)
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./package-form/package-form.component').then(m => m.PackageFormComponent)
  }
];
