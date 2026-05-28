import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

import { icons } from '@core/icons/fontawesome.icons';
import type { ToastType } from '@shared/components/toast/toast.models';
import { ToastService } from '@shared/components/toast/toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [FaIconComponent],
  templateUrl: './toast-container.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastContainerComponent {
  protected readonly icons = icons;
  protected readonly toastService = inject(ToastService);

  protected toastClass(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'border-[#b7e8d4] bg-[#f4fbf7] text-[#0d5c45]';
      case 'error':
        return 'border-[#f3c4c4] bg-[#fff5f5] text-[#9b2c2c]';
      case 'warning':
        return 'border-[#f5e0b7] bg-[#fffaf0] text-[#8a5b00]';
      case 'info':
        return 'border-[#c5daec] bg-[#f7fbff] text-[#0d3358]';
    }
  }

  protected iconWrapperClass(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'bg-[#d4f0e4] text-[#0a7a5c]';
      case 'error':
        return 'bg-[#fde2e2] text-[#c33636]';
      case 'warning':
        return 'bg-[#fff0d4] text-[#b8860b]';
      case 'info':
        return 'bg-[#dce9f8] text-[#0a4f8c]';
    }
  }

  protected toastIcon(type: ToastType): IconDefinition {
    switch (type) {
      case 'success':
        return icons.circleCheck;
      case 'error':
        return icons.circleXmark;
      case 'warning':
        return icons.circleExclamation;
      case 'info':
        return icons.circleInfo;
    }
  }

  protected dismiss(id: string): void {
    this.toastService.dismiss(id);
  }
}
