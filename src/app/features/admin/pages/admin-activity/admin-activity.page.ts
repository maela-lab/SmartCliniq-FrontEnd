import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { LogsTableComponent } from '@features/admin/components/logs-table/logs-table.component';
import { RequestStatsChartComponent } from '@features/admin/components/request-stats-chart/request-stats-chart.component';
import { AdminLogService } from '@features/admin/services/admin-log.service';
import { ToastService } from '@shared/components/toast/toast.service';
import {
  LOG_GRANULARITY_DAYS,
  LogGranularity,
  RequestLogDto,
  RequestLogStatsPoint,
} from '@shared/models/log.models';

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100] as const;

@Component({
  selector: 'app-admin-activity-page',
  imports: [FormsModule, DecimalPipe, RequestStatsChartComponent, LogsTableComponent],
  templateUrl: './admin-activity.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminActivityPage {
  private readonly adminLogService = inject(AdminLogService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchChanges$ = new Subject<string>();

  protected readonly pageSizeOptions = [...PAGE_SIZE_OPTIONS];

  protected readonly granularity = signal<LogGranularity>('hour');
  protected readonly statsPoints = signal<RequestLogStatsPoint[]>([]);
  protected readonly statsTotal = signal(0);
  protected readonly logs = signal<RequestLogDto[]>([]);
  protected readonly logsTotal = signal(0);
  protected readonly loadingStats = signal(true);
  protected readonly loadingLogs = signal(true);
  protected readonly searchQuery = signal('');
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal<number>(10);

  protected readonly totalErrors = computed(
    () => this.logs().filter((log) => log.status_code >= 400).length,
  );
  protected readonly successRate = computed(() => {
    const entries = this.logs();
    if (!entries.length) return 0;
    const successCount = entries.filter((log) => log.status_code < 400).length;
    return Math.round((successCount / entries.length) * 100);
  });
  protected readonly averageDurationMs = computed(() => {
    const entries = this.logs();
    if (!entries.length) return 0;
    const total = entries.reduce((sum, log) => sum + log.duration_ms, 0);
    return total / entries.length;
  });

  constructor() {
    this.searchChanges$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pageIndex.set(0);
        this.loadLogs();
      });

    this.loadData();
  }

  protected onGranularityChange(value: LogGranularity): void {
    this.granularity.set(value);
    this.pageIndex.set(0);
    this.loadData();
  }

  protected onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.searchChanges$.next(value);
  }

  protected onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.pageIndex.set(0);
    this.loadLogs();
  }

  protected goToPreviousPage(): void {
    if (this.pageIndex() === 0) return;
    this.pageIndex.update((value) => value - 1);
    this.loadLogs();
  }

  protected goToNextPage(): void {
    const maxPage = Math.max(0, Math.ceil(this.logsTotal() / this.pageSize()) - 1);
    if (this.pageIndex() >= maxPage) return;
    this.pageIndex.update((value) => value + 1);
    this.loadLogs();
  }

  protected refresh(): void {
    this.loadData();
  }

  private loadData(): void {
    this.loadStats();
    this.loadLogs();
  }

  private loadStats(): void {
    this.loadingStats.set(true);
    const granularity = this.granularity();
    const days = LOG_GRANULARITY_DAYS[granularity];

    this.adminLogService
      .getStats(granularity, days)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.statsPoints.set(response.points);
          this.statsTotal.set(response.total);
          this.loadingStats.set(false);
        },
        error: (error: Error) => {
          this.loadingStats.set(false);
          this.toastService.show(error.message, 'error');
        },
      });
  }

  private loadLogs(): void {
    this.loadingLogs.set(true);
    const granularity = this.granularity();
    const searchValue = this.searchQuery().trim();
    const skip = this.pageIndex() * this.pageSize();

    this.adminLogService
      .listLogs({
        skip,
        limit: this.pageSize(),
        days: LOG_GRANULARITY_DAYS[granularity],
        search: searchValue || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.logs.set(response.logs);
          this.logsTotal.set(response.total);

          const maxPage = Math.max(0, Math.ceil(response.total / this.pageSize()) - 1);
          if (this.pageIndex() > maxPage) {
            this.pageIndex.set(maxPage);
            this.loadLogs();
            return;
          }

          this.loadingLogs.set(false);
        },
        error: (error: Error) => {
          this.loadingLogs.set(false);
          this.toastService.show(error.message, 'error');
        },
      });
  }
}
