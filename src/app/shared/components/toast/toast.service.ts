import { Injectable, signal } from '@angular/core';

import { Toast, ToastType } from '@shared/components/toast/toast.models';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private static readonly MAX_VISIBLE = 5;

  private readonly items = signal<Toast[]>([]);
  private readonly queue: Array<{ message: string; type: ToastType; durationMs: number }> = [];
  private readonly dismissTimers = new Map<string, ReturnType<typeof setTimeout>>();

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
    const pending = { message, type, durationMs };

    if (this.items().length < ToastService.MAX_VISIBLE) {
      this.displayToast(pending);
      return;
    }

    this.queue.push(pending);
  }

  dismiss(id: string): void {
    const timer = this.dismissTimers.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      this.dismissTimers.delete(id);
    }

    const hadToast = this.items().some((toast) => toast.id === id);
    if (!hadToast) {
      return;
    }

    this.items.update((current) => current.filter((toast) => toast.id !== id));
    this.promoteFromQueue();
  }

  private displayToast(pending: { message: string; type: ToastType; durationMs: number }): void {
    const toast: Toast = {
      id: crypto.randomUUID(),
      message: pending.message,
      type: pending.type,
    };

    this.items.update((current) => [...current, toast]);

    if (pending.durationMs > 0) {
      const timerId = window.setTimeout(() => this.dismiss(toast.id), pending.durationMs);
      this.dismissTimers.set(toast.id, timerId);
    }
  }

  private promoteFromQueue(): void {
    while (this.items().length < ToastService.MAX_VISIBLE && this.queue.length > 0) {
      const next = this.queue.shift();
      if (!next) {
        return;
      }

      this.displayToast(next);
    }
  }
}
