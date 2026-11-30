import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { provideMockAuth } from './app/core/auth/dev/provide-mock-auth';
import { provideLocalDataAccess } from './app/core/data-access/local';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideLocalDataAccess(),
    provideMockAuth()
  ]
}).catch(err => console.error(err));
