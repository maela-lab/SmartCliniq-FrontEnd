export const environment = {
  API_URL: 'http://localhost:8000/api/v1',
  WS_CONNECT_URL: 'ws://localhost:8000/api/v1/ws/connect',
  AUTH_EXCLUDED_ROUTES: [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/logout',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/verify-two-factor',
    '/auth/resend-two-factor',
  ],
};
