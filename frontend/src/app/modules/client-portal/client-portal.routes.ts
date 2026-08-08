import { Routes } from '@angular/router';

export const clientPortalRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./client-portal.component').then(m => m.ClientPortalComponent)
  }
];
