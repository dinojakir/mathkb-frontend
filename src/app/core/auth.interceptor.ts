import { HttpInterceptorFn } from '@angular/common/http';
export const authInterceptor: HttpInterceptorFn = (req,next) => {
  const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('mathkb_access_token');
  return next(token ? req.clone({setHeaders:{Authorization:`Bearer ${token}`}}) : req);
};
