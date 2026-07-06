import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';

import { registerFontAwesomeIcons } from '@core/icons/fontawesome.icons';
import { authInterceptor, responseInterceptor } from '@core/interceptors/auth.interceptor';
import { NotificationService } from '@core/services/notification/notification.service';
import { WebSocketService } from '@core/services/websocket/websocket.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor, responseInterceptor])),
    provideRouter(routes),
    provideAppInitializer(() => {
      registerFontAwesomeIcons(inject(FaIconLibrary));
      inject(WebSocketService).init();
      inject(NotificationService).init();
    }),
  ],
};
