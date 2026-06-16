import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { LOG_ACTION_LABELS, RequestLogDto } from '@shared/models/log.models';

@Component({
  selector: 'app-logs-table',
  imports: [DatePipe, DecimalPipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './logs-table.component.html',
  styles: [
    `
      .logs-scroll {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }

      .logs-scroll::-webkit-scrollbar {
        display: none;
      }
    `,
  ],
})
export class LogsTableComponent {
  readonly logs = input<RequestLogDto[]>([]);
  readonly total = input(0);
  readonly loading = input(false);
  readonly pageIndex = input(0);
  readonly pageSize = input(10);
  readonly pageSizeOptions = input<number[]>([5, 10, 20, 50, 100]);

  readonly pageSizeChange = output<number>();
  readonly previousPage = output<void>();
  readonly nextPage = output<void>();

  protected readonly actionLabels = LOG_ACTION_LABELS;

  protected totalPages(): number {
    const size = this.pageSize();
    if (!size) return 1;
    return Math.max(1, Math.ceil(this.total() / size));
  }

  protected rangeStart(): number {
    if (!this.total()) return 0;
    return this.pageIndex() * this.pageSize() + 1;
  }

  protected rangeEnd(): number {
    return Math.min(this.total(), (this.pageIndex() + 1) * this.pageSize());
  }

  protected canGoPrevious(): boolean {
    return this.pageIndex() > 0;
  }

  protected canGoNext(): boolean {
    return this.pageIndex() + 1 < this.totalPages();
  }

  protected userLabel(log: RequestLogDto): string {
    if (log.utilisateur_prenom || log.utilisateur_nom) {
      return `${log.utilisateur_prenom ?? ''} ${log.utilisateur_nom ?? ''}`.trim();
    }
    if (log.utilisateur_email) return log.utilisateur_email;
    return 'Anonyme';
  }

  protected statusClass(statusCode: number): string {
    if (statusCode >= 500) return 'bg-[#ffe8e8] text-[#c0392b]';
    if (statusCode >= 400) return 'bg-[#fff4e5] text-[#b86b00]';
    return 'bg-[#e8f8ef] text-[#1f7a4d]';
  }

  protected actionClass(action: string): string {
    if (action === 'delete') return 'bg-[#ffecee] text-[#b42318]';
    if (action === 'update') return 'bg-[#fff7e8] text-[#9a6700]';
    if (action === 'create') return 'bg-[#e8f8ef] text-[#1f7a4d]';
    if (action === 'auth') return 'bg-[#efeaff] text-[#6b46c1]';
    return 'bg-[#eef7ff] text-[#0a4f8c]';
  }

  protected onPageSizeChange(value: string | number): void {
    this.pageSizeChange.emit(Number(value));
  }
}
