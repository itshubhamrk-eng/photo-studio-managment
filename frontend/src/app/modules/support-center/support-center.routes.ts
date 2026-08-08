import { Routes } from '@angular/router';

export const supportCenterRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./support-dashboard/support-dashboard.component')
      .then(m => m.SupportDashboardComponent),
    title: 'Support Center'
  },
  {
    path: 'new',
    loadComponent: () => import('./create-ticket/create-ticket.component')
      .then(m => m.CreateTicketComponent),
    title: 'Create Support Ticket'
  },
  {
    path: ':id',
    loadComponent: () => import('./ticket-detail/ticket-detail.component')
      .then(m => m.TicketDetailComponent),
    title: 'Ticket Details'
  }
];
