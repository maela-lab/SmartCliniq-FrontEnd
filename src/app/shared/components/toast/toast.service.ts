import { Injectable, signal } from '@angular/core';

import { Toast, ToastType } from '@shared/components/toast/toast.models';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private readonly items = signal<Toast[]>([]);

  readonly toasts = this.items.asReadonly();

  private readonly defaultDurationMs = 5000;

  success(message: string, durationMs = this.defaultDurationMs): void {
    this.show(message, 'success', durationMs);
  }

  error(message: string, durationMs = this.defaultDurationMs): void {
    this.show(message, 'error', durationMs);
  }

  info(message: string, durationMs = this.defaultDurationMs): void {
    this.show(message, 'info', durationMs);
  }

  warning(message: string, durationMs = this.defaultDurationMs): void {
    this.show(message, 'warning', durationMs);
  }

  show(message: string, type: ToastType = 'info', durationMs = this.defaultDurationMs): void {
    const toast: Toast = {
      id: crypto.randomUUID(),
      message,
      type,
    };

    this.items.update((current) => [...current, toast]);

    if (durationMs > 0) {
      window.setTimeout(() => this.dismiss(toast.id), durationMs);
    }
  }

  dismiss(id: string): void {
    this.items.update((current) => current.filter((toast) => toast.id !== id));
  }
}
