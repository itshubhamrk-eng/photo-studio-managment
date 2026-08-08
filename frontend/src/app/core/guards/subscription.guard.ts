import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Blocks Studio Admin from accessing business modules when their subscription
 * is EXPIRED, SUSPENDED, or absent. System Admin is always allowed through.
 */
export const subscriptionGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  // System Admin bypasses subscription check entirely
  if (auth.isSystemAdmin()) return true;

  // Employees and clients are not bound by subscription gates
  if (!auth.isStudioAdmin()) return true;

  const user = auth.currentUser();
  if (!user) {
    router.navigate(['/auth/login']);
    return false;
  }

  const status = user.subscriptionStatus;

  if (!status || status === 'EXPIRED' || status === 'SUSPENDED' || status === 'CANCELLED') {
    router.navigate(['/subscription']);
    return false;
  }

  return true;
};
