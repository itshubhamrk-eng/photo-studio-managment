import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toastr = inject(ToastrService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0) {
        toastr.error('Cannot connect to server. Please check your connection.', 'Network Error');
      } else if (error.status === 403) {
        toastr.error('You do not have permission to perform this action.', 'Access Denied');
      } else if (error.status === 404) {
        toastr.warning('The requested resource was not found.', 'Not Found');
      } else if (error.status >= 500) {
        toastr.error('An unexpected server error occurred. Please try again.', 'Server Error');
      } else if (error.error?.message) {
        toastr.error(error.error.message, 'Error');
      }
      return throwError(() => error);
    })
  );
};
