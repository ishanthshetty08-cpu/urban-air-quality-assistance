import React, { useMemo, useState } from 'react';
import type { HourlyAirPoint, TimeWindowInsight } from '../types/air';

interface HourlyForecastChartProps {
  hourly: HourlyAirPoint[];
  bestWindow: TimeWindowInsight | null;
  peakWindow: TimeWindowInsight | null;
  loading: boolean;
}

export const HourlyForecastChart: React.FC<HourlyForecastChartProps> = ({
  hourly,
  bestWindow,
  peakWindow,
  loading,
}) => {
  const [metric, setMetric] = useState<'usAqi' | 'pm25'>('usAqi');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const points = useMemo(() => hourly.slice(0, 24), [hourly]);
  const safeIdx = Math.min(selectedIdx, Math.max(0, points.length - 1));
  const activePoint = points[safeIdx] ?? null;

  const chartData = useMemo(() => {
    const values = points.map((p) => (metric === 'usAqi' ? p.usAqi ?? 0 : p.pm25 ?? 0));
    const maxRaw = Math.max(...values, metric === 'usAqi' ? 120 : 40);
    const yMax = Math.ceil(maxRaw / 20) * 20;
    const width = 640;
    const height = 180;
    const padX = 28;
    const padTop = 18;
    const padBottom = 26;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;

    const coords = points.map((p, i) => {
      const val = metric === 'usAqi' ? p.usAqi ?? 0 : p.pm25 ?? 0;
      const x = padX + (points.length > 1 ? (i / (points.length - 1)) * innerW : 0);
      const y = padTop + innerH - Math.min(1, val / yMax) * innerH;
      return { x, y, val, point: p };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(
            1
          )} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
        : '';

    const thresholdVal = metric === 'usAqi' ? 100 : 35;
    const thresholdY =
      thresholdVal <= yMax ? padTop + innerH - (thresholdVal / yMax) * innerH : null;

    return { width, height, padX, padTop, padBottom, innerH, yMax, coords, linePath, areaPath, thresholdVal, thresholdY };
  }, [points, metric]);

  if (loading && points.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6">
        <div className="h-5 w-48 rounded bg-[#E8EFEA] dark:bg-[#173025] animate-pulse" />
        <div className="mt-4 h-44 w-full rounded-xl bg-[#F1F5F2] dark:bg-[#11251D] animate-pulse" />
      </div>
    );
  }

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6">
        <h3 className="text-base font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
          24-Hour Air Quality Outlook
        </h3>
        <p className="mt-2 text-sm text-[#4F665A] dark:text-[#90AA9B]">
          Hourly forecast data is unavailable for this request. Refresh or pick another location to view safest outdoor windows.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
            24-Hour Smog &amp; Exposure Outlook
          </h3>
          <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
            Tap or hover any hour to inspect modelled AQI and fine particulate levels
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-lg bg-[#EFF4F1] dark:bg-[#081410] p-1 border border-[#DCE5DF] dark:border-[#1B3328] self-start"
          role="group"
          aria-label="Chart metric"
        >
          <button
            type="button"
            onClick={() => setMetric('usAqi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metric === 'usAqi'
                ? 'bg-[#134E35] text-white dark:bg-[#8BE0A4] dark:text-[#07130F]'
                : 'text-[#4F665A] dark:text-[#96B0A1] hover:text-[#0F1F18] dark:hover:text-[#EDF6F0]'
            }`}
          >
            US AQI
          </button>
          <button
            type="button"
            onClick={() => setMetric('pm25')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metric === 'pm25'
                ? 'bg-[#134E35] text-white dark:bg-[#8BE0A4] dark:text-[#07130F]'
                : 'text-[#4F665A] dark:text-[#96B0A1] hover:text-[#0F1F18] dark:hover:text-[#EDF6F0]'
            }`}
          >
            PM2.5 µg/m³
          </button>
        </div>
      </div>

      {/* Selected Hour Readout Strip */}
      {activePoint && (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#E6EEE9] dark:border-[#182E24] py-2.5 text-xs">
          <span className="font-mono font-medium text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
            {activePoint.hourLabel}
          </span>
          <span className="text-[#4F665A] dark:text-[#90AA9B]">
            US AQI{' '}
            <strong className="font-mono text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {activePoint.usAqi ?? '—'}
            </strong>
          </span>
          <span className="text-[#4F665A] dark:text-[#90AA9B]">
            PM2.5{' '}
            <strong className="font-mono text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {activePoint.pm25 != null ? `${activePoint.pm25} µg/m³` : '—'}
            </strong>
          </span>
          <span className="text-[#4F665A] dark:text-[#90AA9B]">
            PM10{' '}
            <strong className="font-mono text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {activePoint.pm10 != null ? `${activePoint.pm10} µg/m³` : '—'}
            </strong>
          </span>
          <span className="text-[#4F665A] dark:text-[#90AA9B]">
            NO₂{' '}
            <strong className="font-mono text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {activePoint.no2 != null ? `${activePoint.no2} µg/m³` : '—'}
            </strong>
          </span>
        </div>
      )}

      {/* Responsive SVG Curve */}
      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartData.width} ${chartData.height}`}
          className="w-full min-w-[340px] h-44 sm:h-48 select-none"
          role="img"
          aria-label={`24-hour ${metric === 'usAqi' ? 'US AQI' : 'PM2.5'} forecast chart`}
        >
          <defs>
            <linearGradient id="airCurveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid & Threshold */}
          {[0, 0.5, 1].map((ratio) => {
            const y = chartData.padTop + chartData.innerH * (1 - ratio);
            const labelVal = Math.round(chartData.yMax * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={chartData.padX}
                  x2={chartData.width - chartData.padX}
                  y1={y}
                  y2={y}
                  className="stroke-[#E3ECE6] dark:stroke-[#193026]"
                  strokeWidth="1"
                />
                <text
                  x={4}
                  y={y + 4}
                  className="fill-[#6B8175] dark:fill-[#739181] text-[10px] font-mono"
                >
                  {labelVal}
                </text>
              </g>
            );
          })}

          {chartData.thresholdY != null && (
            <g>
              <line
                x1={chartData.padX}
                x2={chartData.width - chartData.padX}
                y1={chartData.thresholdY}
                y2={chartData.thresholdY}
                stroke="#F59E0B"
                strokeOpacity="0.6"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={chartData.width - chartData.padX - 4}
                y={chartData.thresholdY - 5}
                textAnchor="end"
                className="fill-[#B45309] dark:fill-[#FCD34D] text-[9px] font-mono"
              >
                {metric === 'usAqi' ? 'Moderate limit (100)' : 'Elevated PM2.5 (35)'}
              </text>
            </g>
          )}

          {/* Area and Line */}
          <path d={chartData.areaPath} fill="url(#airCurveFill)" />
          <path
            d={chartData.linePath}
            fill="none"
            className="stroke-[#15803D] dark:stroke-[#8BE0A4]"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Interactive Hit Targets */}
          {chartData.coords.map((c, idx) => {
            const isSelected = idx === safeIdx;
            return (
              <g key={c.point.time}>
                {isSelected && (
                  <line
                    x1={c.x}
                    x2={c.x}
                    y1={chartData.padTop}
                    y2={chartData.padTop + chartData.innerH}
                    className="stroke-[#15803D]/40 dark:stroke-[#8BE0A4]/40"
                    strokeWidth="1"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 4.5 : 2.2}
                  className={
                    isSelected
                      ? 'fill-[#134E35] dark:fill-[#8BE0A4] stroke-white dark:stroke-[#07130F]'
                      : 'fill-[#15803D]/60 dark:fill-[#8BE0A4]/60'
                  }
                  strokeWidth={isSelected ? 2 : 0}
                />
                <rect
                  x={c.x - 12}
                  y={chartData.padTop}
                  width={24}
                  height={chartData.innerH + chartData.padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => setSelectedIdx(idx)}
                />
                {idx % 4 === 0 && (
                  <text
                    x={c.x}
                    y={chartData.height - 6}
                    textAnchor="middle"
                    className="fill-[#6B8175] dark:fill-[#7A9787] text-[10px] font-mono"
                  >
                    {c.point.hourLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Safest vs Peak Window Summary */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#E6EEE9] dark:border-[#182E24]">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-[#15803D] dark:text-[#8BE0A4]">
            Cleanest daytime window
          </span>
          <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
            {bestWindow
              ? `${bestWindow.startLabel} – ${bestWindow.endLabel} · Avg ${bestWindow.avgAqi} US AQI`
              : 'No daytime window available'}
          </p>
          <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">
            Best slot for brief cross-ventilation, errands, or lower-intensity outdoor play.
          </p>
        </div>

        <div className="flex flex-col gap-1 sm:border-l sm:border-[#E6EEE9] sm:dark:border-[#182E24] sm:pl-4">
          <span className="text-xs font-medium text-[#C2410C] dark:text-[#FDBA74]">
            Peak smog window
          </span>
          <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
            {peakWindow
              ? `${peakWindow.startLabel} – ${peakWindow.endLabel} · Peak ${peakWindow.avgAqi} US AQI`
              : 'No peak window available'}
          </p>
          <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">
            Keep windows sealed, avoid outdoor jogging, and use N95/FFP2 protection if commuting.
          </p>
        </div>
      </div>
    </div>
  );
};
