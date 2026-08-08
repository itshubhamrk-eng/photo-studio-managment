import { Routes } from '@angular/router';

export const photoRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./photos-gallery/photos-gallery.component').then(m => m.PhotosGalleryComponent)
  }
];
