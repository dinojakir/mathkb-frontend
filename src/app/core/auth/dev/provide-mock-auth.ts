import { Provider } from '@angular/core';
import { AuthGateway } from '../auth.gateway';
import { MockAuthGateway } from './mock-auth.gateway';

export function provideMockAuth(): Provider[] {
  return [{ provide: AuthGateway, useClass: MockAuthGateway }];
}
