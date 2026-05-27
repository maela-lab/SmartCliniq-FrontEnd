import { Routes } from '@angular/router';
import {publicRoutes} from '@features/public/public.routes';


export const routes: Routes = [
  {
    path: '',
    loadChildren: () => publicRoutes,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
