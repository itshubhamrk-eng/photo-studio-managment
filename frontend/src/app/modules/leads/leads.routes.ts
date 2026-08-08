import { Routes } from '@angular/router';

export const leadRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./lead-dashboard/lead-dashboard.component').then(m => m.LeadDashboardComponent),
    title: 'Leads'
  },
  {
    path: ':id',
    loadComponent: () => import('./lead-detail/lead-detail.component').then(m => m.LeadDetailComponent),
    title: 'Lead Details'
  }
];
