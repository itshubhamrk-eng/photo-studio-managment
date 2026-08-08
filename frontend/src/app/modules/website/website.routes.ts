import { Routes } from '@angular/router';

export const websiteRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./website-config/website-config.component').then(m => m.WebsiteConfigComponent),
    title: 'Website Settings'
  }
];
