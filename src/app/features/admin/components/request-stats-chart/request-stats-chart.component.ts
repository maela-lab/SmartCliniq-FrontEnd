import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexLegend,
  ApexMarkers,
  ApexPlotOptions,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  ChartComponent,
} from 'ng-apexcharts';

import {
  LOG_GRANULARITY_LABELS,
  LogGranularity,
  RequestLogStatsPoint,
} from '@shared/models/log.models';

const BAR_COLOR = '#0a4f8c';
const LINE_COLOR = '#7b6ef6';

@Component({
  selector: 'app-request-stats-chart',
  imports: [ChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './request-stats-chart.component.html',
})
export class RequestStatsChartComponent {
  readonly points = input<RequestLogStatsPoint[]>([]);
  readonly total = input(0);
  readonly loading = input(false);
  readonly granularity = input<LogGranularity>('hour');

  readonly granularityChange = output<LogGranularity>();

  protected readonly granularityOptions = Object.entries(LOG_GRANULARITY_LABELS).map(
    ([value, label]) => ({
      value: value as LogGranularity,
      label,
    }),
  );

  protected readonly chartSeries = computed<ApexAxisChartSeries>(() => {
    const counts = this.points().map((point) => point.count);
    return [
      {
        name: 'Volume',
        type: 'column',
        data: counts,
      },
      {
        name: 'Évolution',
        type: 'line',
        data: counts,
      },
    ];
  });

  protected readonly chartConfig = computed<ApexChart>(() => ({
    type: 'line',
    height: 340,
    fontFamily: 'inherit',
    toolbar: { show: false },
    animations: {
      enabled: true,
      easing: 'easeinout',
      speed: 500,
    },
  }));

  protected readonly chartColors = computed(() => [BAR_COLOR, LINE_COLOR]);

  protected readonly chartStroke = computed<ApexStroke>(() => ({
    width: [0, 3],
    curve: 'smooth',
  }));

  protected readonly chartMarkers = computed<ApexMarkers>(() => ({
    size: [0, 5],
    strokeWidth: 2,
    strokeColors: '#ffffff',
    hover: { sizeOffset: 2 },
  }));

  protected readonly chartPlotOptions = computed<ApexPlotOptions>(() => ({
    bar: {
      borderRadius: 8,
      borderRadiusApplication: 'end',
      columnWidth: '48%',
    },
  }));

  protected readonly chartDataLabels = computed<ApexDataLabels>(() => ({
    enabled: false,
  }));

  protected readonly chartFill = computed<ApexFill>(() => ({
    type: 'gradient',
    gradient: {
      shade: 'light',
      type: 'vertical',
      shadeIntensity: 0.35,
      opacityFrom: 0.95,
      opacityTo: 0.55,
      stops: [0, 100],
    },
  }));

  protected readonly chartXAxis = computed<ApexXAxis>(() => ({
    categories: this.points().map((point) => this.formatCategory(point.period)),
    axisBorder: { show: false },
    axisTicks: { show: false },
    labels: {
      style: {
        colors: '#5b7388',
        fontSize: '11px',
      },
      rotate: this.points().length > 12 ? -35 : 0,
      hideOverlappingLabels: true,
    },
  }));

  protected readonly chartYAxis = computed<ApexYAxis>(() => ({
    min: 0,
    labels: {
      style: {
        colors: '#5b7388',
        fontSize: '11px',
      },
      formatter: (value) => `${Math.round(value)}`,
    },
  }));

  protected readonly chartGrid = computed<ApexGrid>(() => ({
    borderColor: '#e8eef5',
    strokeDashArray: 4,
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
  }));

  protected readonly chartLegend = computed<ApexLegend>(() => ({
    show: true,
    position: 'top',
    horizontalAlign: 'left',
    fontSize: '12px',
    fontWeight: 500,
    labels: { colors: '#4f6980' },
    markers: {
      size: 6,
      shape: 'circle',
      offsetX: -2,
    },
  }));

  protected readonly chartTooltip = computed<ApexTooltip>(() => {
    const data = this.points();
    return {
      theme: 'light',
      shared: true,
      intersect: false,
      x: {
        formatter: (_value, opts) => data[opts.dataPointIndex]?.period ?? '',
      },
      y: {
        formatter: (value) => `${value} requête(s)`,
      },
    };
  });

  protected granularityLabel(): string {
    const labels: Record<LogGranularity, string> = {
      hour: 'par heure',
      day: 'par jour',
      month: 'par mois',
    };
    return labels[this.granularity()];
  }

  protected selectGranularity(value: LogGranularity): void {
    if (value === this.granularity()) return;
    this.granularityChange.emit(value);
  }

  private formatCategory(period: string): string {
    if (this.granularity() === 'hour' && period.includes(' ')) {
      const [, timePart] = period.split(' ');
      return timePart ?? period;
    }
    if (this.granularity() === 'day' && period.length >= 10) {
      const [, month, day] = period.split('-');
      return `${day}/${month}`;
    }
    if (this.granularity() === 'month' && period.length >= 7) {
      const [year, month] = period.split('-');
      const monthNames = [
        'Jan',
        'Fév',
        'Mar',
        'Avr',
        'Mai',
        'Juin',
        'Juil',
        'Aoû',
        'Sep',
        'Oct',
        'Nov',
        'Déc',
      ];
      const monthIndex = Number(month) - 1;
      return `${monthNames[monthIndex] ?? month} ${year}`;
    }
    return period.length <= 10 ? period : period.slice(5);
  }
}
