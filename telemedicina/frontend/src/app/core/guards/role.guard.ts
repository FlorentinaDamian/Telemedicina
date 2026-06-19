import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const allowedRoles: string[] = route.data?.['roles'] ?? [];
  const user = inject(AuthService).getUser();
  if (user && allowedRoles.includes(user.tip)) return true;
  inject(Router).navigate(['/auth/login']);
  return false;
};
