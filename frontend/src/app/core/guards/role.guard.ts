import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard = (roles: string[]): CanActivateFn => () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (auth.hasAnyRole(roles)) return true;

  /* SYSTEM_ADMIN can access everything except client-portal */
  if (auth.isSystemAdmin()) return true;

  /* Redirect to appropriate home based on role */
  const home = auth.isSystemAdmin() ? '/system-admin/dashboard' : '/dashboard';
  router.navigate([home]);
  return false;
};
