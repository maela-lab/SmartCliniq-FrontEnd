import { Data, Router } from '@angular/router';

export function getDeepestRouteData(router: Router): Data {
  let route = router.routerState.snapshot.root;

  while (route.firstChild) {
    route = route.firstChild;
  }

  return route.data ?? {};
}

export function readRouteDataFromRouter<T>(router: Router, key: string, fallback: T): T {
  const value = getDeepestRouteData(router)[key];
  return (value ?? fallback) as T;
}
