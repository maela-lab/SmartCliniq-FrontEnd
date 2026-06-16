import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import { NotificationService } from '@core/services/notification/notification.service';
import { ToastService } from '@shared/components/toast/toast.service';
import {
  NOTIFICATION_TYPE_LABELS,
  NotificationDto,
  NotificationFilter,
  NotificationType,
} from '@shared/models/notification.models';

interface NotificationGroup {
  label: string;
  items: NotificationDto[];
}

const PAGE_SIZE = 20;

@Component({
  selector: 'app-portal-notifications-page',
  imports: [DatePipe, FormsModule, FaIconComponent],
  templateUrl: './portal-notifications-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full',
  },
})
export class PortalNotificationsPageComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly icons = icons;
  protected readonly typeLabels = NOTIFICATION_TYPE_LABELS;

  protected readonly notifications = signal<NotificationDto[]>([]);
  protected readonly total = signal(0);
  protected readonly unreadCount = signal(0);
  protected readonly loading = signal(true);
  protected readonly loadingMore = signal(false);
  protected readonly filter = signal<NotificationFilter>('all');
  protected readonly searchQuery = signal('');

  protected readonly readCount = computed(
    () => Math.max(0, this.total() - this.unreadCount()),
  );

  protected readonly filteredNotifications = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const mode = this.filter();

    return this.notifications().filter((notification) => {
      if (mode === 'unread' && notification.read) return false;
      if (mode === 'read' && !notification.read) return false;
      if (!query) return true;
      return (
        notification.title.toLowerCase().includes(query) ||
        notification.body.toLowerCase().includes(query) ||
        this.typeLabels[notification.type].toLowerCase().includes(query)
      );
    });
  });

  protected readonly groupedNotifications = computed<NotificationGroup[]>(() => {
    const groups = new Map<string, NotificationDto[]>();

    for (const notification of this.filteredNotifications()) {
      const label = this.dateGroupLabel(notification.created_at);
      const bucket = groups.get(label) ?? [];
      bucket.push(notification);
      groups.set(label, bucket);
    }

    const order = ['Aujourd\'hui', 'Hier', 'Cette semaine', 'Plus ancien'];
    return order
      .filter((label) => groups.has(label))
      .map((label) => ({ label, items: groups.get(label)! }));
  });

  protected readonly hasMore = computed(
    () => this.notifications().length < this.total(),
  );

  ngOnInit(): void {
    this.notificationService.init();
    this.loadNotifications();
  }

  protected setFilter(mode: NotificationFilter): void {
    if (this.filter() === mode) return;
    this.filter.set(mode);
    this.loadNotifications();
  }

  protected onSearchChange(value: string): void {
    this.searchQuery.set(value);
  }

  protected refresh(): void {
    this.loadNotifications();
  }

  protected loadMore(): void {
    if (!this.hasMore() || this.loadingMore()) return;
    this.loadingMore.set(true);

    this.notificationService
      .list({
        skip: this.notifications().length,
        limit: PAGE_SIZE,
        unreadOnly: this.filter() === 'unread',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifications.update((items) => [...items, ...response.notifications]);
          this.total.set(response.total);
          this.unreadCount.set(response.unread_count);
          this.loadingMore.set(false);
        },
        error: (error: Error) => {
          this.loadingMore.set(false);
          this.toastService.show(error.message, 'error');
        },
      });
  }

  protected openNotification(notification: NotificationDto): void {
    if (!notification.read) {
      this.markAsRead(notification);
    }

    if (notification.action_url) {
      void this.router.navigateByUrl(notification.action_url);
    }
  }

  protected markAsRead(notification: NotificationDto, event?: Event): void {
    event?.stopPropagation();
    if (notification.read) return;

    this.notificationService
      .markAsRead(notification.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.notifications.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.unreadCount.update((count) => Math.max(0, count - 1));
        },
        error: (error: Error) => this.toastService.show(error.message, 'error'),
      });
  }

  protected markAllAsRead(): void {
    this.notificationService
      .markAllAsRead()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.unreadCount.set(response.unread_count);
          this.notifications.update((items) => items.map((item) => ({ ...item, read: true })));
        },
        error: (error: Error) => this.toastService.show(error.message, 'error'),
      });
  }

  protected typeIcon(type: NotificationType): IconDefinition {
    const map: Record<NotificationType, IconDefinition> = {
      'rdv.booked': icons.calendarCheck,
      'rdv.status': icons.calendarDays,
      'message.new': icons.comment,
      system: icons.circleInfo,
      admin: icons.gear,
    };
    return map[type] ?? icons.bell;
  }

  protected typeBadgeClass(type: NotificationType): string {
    const map: Record<NotificationType, string> = {
      'rdv.booked': 'bg-[#e8f4ff] text-[#0a4f8c]',
      'rdv.status': 'bg-[#efeaff] text-[#6b46c1]',
      'message.new': 'bg-[#e8f8ef] text-[#1f7a4d]',
      system: 'bg-[#f3f7fb] text-[#4f6980]',
      admin: 'bg-[#fff4e5] text-[#b86b00]',
    };
    return map[type] ?? 'bg-[#eef7ff] text-[#0a4f8c]';
  }

  protected typeIconWrapClass(type: NotificationType): string {
    const map: Record<NotificationType, string> = {
      'rdv.booked': 'bg-[#dceeff] text-[#0a4f8c]',
      'rdv.status': 'bg-[#e8e0ff] text-[#6b46c1]',
      'message.new': 'bg-[#d9f5e6] text-[#1f7a4d]',
      system: 'bg-[#e8eef5] text-[#5b7388]',
      admin: 'bg-[#ffe8cc] text-[#b86b00]',
    };
    return map[type] ?? 'bg-[#dceeff] text-[#0a4f8c]';
  }

  protected relativeTime(value: string): string {
    const date = new Date(value);
    const diffMs = Date.now() - date.getTime();
    const minutes = Math.floor(diffMs / 60_000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Il y a ${hours} h`;

    const days = Math.floor(hours / 24);
    if (days === 1) return 'Hier';
    if (days < 7) return `Il y a ${days} jours`;

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private loadNotifications(): void {
    this.loading.set(true);

    this.notificationService
      .list({
        skip: 0,
        limit: PAGE_SIZE,
        unreadOnly: this.filter() === 'unread',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.notifications.set(response.notifications);
          this.total.set(response.total);
          this.unreadCount.set(response.unread_count);
          this.loading.set(false);
        },
        error: (error: Error) => {
          this.loading.set(false);
          this.toastService.show(error.message, 'error');
        },
      });
  }

  private dateGroupLabel(value: string): string {
    const date = new Date(value);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.floor(
      (startOfToday.getTime() - startOfDate.getTime()) / 86_400_000,
    );

    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return 'Cette semaine';
    return 'Plus ancien';
  }
}
