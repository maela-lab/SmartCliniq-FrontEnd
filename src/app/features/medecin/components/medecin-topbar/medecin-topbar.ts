import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { filter } from 'rxjs';

import { icons } from '@core/icons/fontawesome.icons';
import { UtilisateurDto } from '@core/models/auth.models';
import { AuthService } from '@core/services/auth/auth.service';
import { PortalProfileMenuComponent } from '@shared/components/portal-profile-menu/portal-profile-menu.component';
import { readRouteDataFromRouter } from '@shared/utils/portal-route.util';

@Component({
  selector: 'app-medecin-topbar',
  imports: [FaIconComponent, PortalProfileMenuComponent],
  templateUrl: './medecin-topbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block shrink-0',
  },
})
export class MedecinTopbar {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  private readonly defaultPageTitle = 'Mon agenda';
  private readonly defaultSearchPlaceholder = 'Rechercher un patient, un rendez-vous...';

  protected readonly icons = icons;
  protected readonly user = signal<UtilisateurDto | null>(this.authService.getCurrentUser());
  protected readonly pageTitle = signal(this.defaultPageTitle);
  protected readonly searchPlaceholder = signal(this.defaultSearchPlaceholder);
  private readonly profileMenu = viewChild(PortalProfileMenuComponent);
  protected readonly isNotificationsOpen = signal(false);
  protected readonly fakeNotifications = [
    {
      id: 'notif-1',
      title: 'Nouveau rendez-vous',
      message: 'Un patient a réservé un créneau demain à 14:00.',
    },
    {
      id: 'notif-2',
      title: 'Message patient',
      message: 'Une nouvelle question a été envoyée depuis l\'espace patient.',
    },
  ];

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

  protected toggleNotificationsDropdown(): void {
    const nextOpen = !this.isNotificationsOpen();

    if (nextOpen) {
      this.profileMenu()?.close();
    }

    this.isNotificationsOpen.set(nextOpen);
  }

  protected onProfileMenuOpenChange(isOpen: boolean): void {
    if (isOpen) {
      this.isNotificationsOpen.set(false);
    }
  }

  private syncRouteMeta(): void {
    this.pageTitle.set(readRouteDataFromRouter(this.router, 'pageTitle', this.defaultPageTitle));
    this.searchPlaceholder.set(
      readRouteDataFromRouter(this.router, 'searchPlaceholder', this.defaultSearchPlaceholder),
    );
  }
}
