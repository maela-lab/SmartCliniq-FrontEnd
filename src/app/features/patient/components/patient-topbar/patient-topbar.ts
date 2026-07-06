import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { NotificationBellComponent } from '@shared/components/notification-bell/notification-bell.component';
import { PortalProfileMenuComponent } from '@shared/components/portal-profile-menu/portal-profile-menu.component';
import { readRouteDataFromRouter } from '@shared/utils/portal-route.util';

@Component({
  selector: 'app-patient-topbar',
  imports: [PortalProfileMenuComponent, NotificationBellComponent],
  templateUrl: './patient-topbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block shrink-0',
  },
})
export class PatientTopbar {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  private readonly defaultPageTitle = 'Tableau de bord';

  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly pageTitle = signal(this.defaultPageTitle);
  private readonly profileMenu = viewChild(PortalProfileMenuComponent);
  private readonly notificationBell = viewChild(NotificationBellComponent);

  constructor() {
    this.authService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (me) => this.user.set(me),
      });

    this.syncRouteMeta();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.syncRouteMeta());
  }

  protected onProfileMenuOpenChange(isOpen: boolean): void {
    if (isOpen) {
      this.notificationBell()?.closeDropdown();
    }
  }

  protected onNotificationsOpenChange(isOpen: boolean): void {
    if (isOpen) {
      this.profileMenu()?.close();
    }
  }


  private syncRouteMeta(): void {
    this.pageTitle.set(readRouteDataFromRouter(this.router, 'pageTitle', this.defaultPageTitle));
  }
}
