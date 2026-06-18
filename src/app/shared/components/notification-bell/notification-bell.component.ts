import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { icons } from '@core/icons/fontawesome.icons';
import { NotificationService } from '@core/services/notification/notification.service';
import { NotificationDto } from '@core/models/notification.models';

@Component({
  selector: 'app-notification-bell',
  imports: [FaIconComponent, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-bell.component.html',
  host: {
    class: 'relative block shrink-0',
  },
})
export class NotificationBellComponent implements OnInit {
  readonly notificationsPageUrl = input('/notifications');
  readonly menuOpenChange = output<boolean>();

  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  protected readonly icons = icons;
  protected readonly isOpen = signal(false);
  protected readonly notifications = this.notificationService.recentNotifications;
  protected readonly unreadCount = this.notificationService.unreadCount;
  protected readonly loading = this.notificationService.loading;

  ngOnInit(): void {
    this.notificationService.init();
    this.registerOutsideClickHandler();
  }

  private registerOutsideClickHandler(): void {
    const onDocumentClick = (event: MouseEvent) => {
      if (!this.isOpen()) {
        return;
      }

      const target = event.target;
      if (target instanceof Node && !this.hostRef.nativeElement.contains(target)) {
        this.closeDropdown();
      }
    };

    document.addEventListener('click', onDocumentClick);
    this.destroyRef.onDestroy(() => document.removeEventListener('click', onDocumentClick));
  }

  protected badgeLabel(): string {
    const count = this.unreadCount();
    if (count > 9) return '9+';
    return String(count);
  }

  protected ariaLabel(): string {
    const count = this.unreadCount();
    if (count <= 0) return 'Notifications';
    return `Notifications, ${this.badgeLabel()} non lue(s)`;
  }

  protected toggleDropdown(): void {
    const nextOpen = !this.isOpen();
    if (nextOpen) {
      this.notificationService.loadRecent();
    }
    this.isOpen.set(nextOpen);
    this.menuOpenChange.emit(nextOpen);
  }

  closeDropdown(): void {
    if (!this.isOpen()) {
      return;
    }
    this.isOpen.set(false);
    this.menuOpenChange.emit(false);
  }

  protected openNotificationsPage(): void {
    this.closeDropdown();
    void this.router.navigateByUrl(this.notificationsPageUrl());
  }

  protected openNotification(notification: NotificationDto): void {
    if (!notification.read) {
      this.notificationService
        .markAsRead(notification.id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe();
    }

    this.closeDropdown();

    if (notification.action_url) {
      void this.router.navigateByUrl(notification.action_url);
    }
  }

  protected markAllAsRead(event: Event): void {
    event.stopPropagation();
    this.notificationService
      .markAllAsRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }
}
