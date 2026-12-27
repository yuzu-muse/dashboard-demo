import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/* Hand-rolled hourly SVG chart (no chart dependency, no horizontal scroll).
   The viewBox width is the measured container width so 1 unit = 1 CSS px;
   thinning and domains are pure helpers below so they are unit-testable. */

export type HourlyMetric = "temp" | "precip" | "wind";

export interface HourlyChartEntry {
  timeIso: string;
  condition: string;
  tempC: number;
  rainChancePct: number | null;
  windKmh: number | null;
}

export interface ChartPoint {
  x: number;
  y: number | null;
}

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function hourLabel(timeIso: string, isNow: boolean): string {
  if (isNow) return "Now";
  const hour = Number.parseInt(timeIso.slice(11, 13), 10);
  return `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;
}

export function dayLabel(timeIso: string): string {
  const day = Number.parseInt(timeIso.slice(8, 10), 10);
  const month = MONTH_SHORT[Number.parseInt(timeIso.slice(5, 7), 10) - 1];
  return `${day} ${month}`;
}

export function isDayBoundary(
  hours: Pick<HourlyChartEntry, "timeIso">[],
  index: number,
): boolean {
  return (
    index > 0 &&
    hours[index]?.timeIso.slice(0, 10) !==
      hours[index - 1]?.timeIso.slice(0, 10)
  );
}

/* A tick is labelled every `step` slots, always at index 0, and always at a
   midnight day boundary (that label is never thinned away). The last tick is
   never forced. */
export function isLabelTick(
  index: number,
  step: number,
  dayBoundary: boolean,
  nearBoundary = false,
): boolean {
  if (index === 0 || dayBoundary) return true;
  if (nearBoundary) return false;
  return index % step === 0;
}

/* slotWidth = containerWidth / hourCount; step = max(2, ceil(44 / slotWidth)).
   At 326px for 24 hours slotWidth is ~13.6px, so step is 4. */
export function labelStepForWidth(
  containerWidthPx: number,
  hourCount: number,
): number {
  if (hourCount <= 0 || containerWidthPx <= 0) return 2;
  const slotWidth = containerWidthPx / hourCount;
  return Math.max(2, Math.ceil(44 / slotWidth));
}

/* Padded domain: min - 1 / max + 1, nulls ignored. A flat series (min === max)
   still gets a 2-unit range from the padding, so the scale never divides by
   zero. All-null falls back to 0-1. */
export function paddedDomain(values: (number | null)[]): {
  min: number;
  max: number;
} {
  const present = values.filter((v): v is number => v != null);
  if (present.length === 0) return { min: 0, max: 1 };
  return {
    min: Math.min(...present) - 1,
    max: Math.max(...present) + 1,
  };
}

export const PRECIP_DOMAIN = { min: 0, max: 100 };

export function metricValue(
  entry: HourlyChartEntry,
  metric: HourlyMetric,
): number | null {
  if (metric === "temp") return entry.tempC;
  if (metric === "precip") return entry.rainChancePct;
  return entry.windKmh;
}

export function formatMetricValue(metric: HourlyMetric, value: number): string {
  if (metric === "temp") return `${value}°`;
  if (metric === "precip") return `${value}%`;
  return `${value}`;
}

function fmt(n: number): string {
  return `${Math.round(n * 10) / 10}`;
}

/* Line path with breaks at null points: a null restarts the path with M. */
export function linePath(points: ChartPoint[]): string {
  const parts: string[] = [];
  let penDown = false;
  for (const point of points) {
    if (point.y == null) {
      penDown = false;
      continue;
    }
    parts.push(
      penDown
        ? `L ${fmt(point.x)} ${fmt(point.y)}`
        : `M ${fmt(point.x)} ${fmt(point.y)}`,
    );
    penDown = true;
  }
  return parts.join(" ");
}

/* Area path: one closed sub-path per contiguous non-null segment, closing
   down to the baseline. */
export function areaPath(points: ChartPoint[], baselineY: number): string {
  const parts: string[] = [];
  let segment: ChartPoint[] = [];
  const flush = () => {
    const valid = segment.filter(
      (p): p is ChartPoint & { y: number } => p.y != null,
    );
    if (valid.length > 0) {
      const first = valid[0];
      const last = valid[valid.length - 1];
      if (first && last) {
        const rest = valid
          .slice(1)
          .map((p) => `L ${fmt(p.x)} ${fmt(p.y)}`)
          .join(" ");
        const mid = rest ? ` ${rest}` : "";
        parts.push(
          `M ${fmt(first.x)} ${fmt(first.y)}${mid} L ${fmt(last.x)} ${fmt(baselineY)} L ${fmt(first.x)} ${fmt(baselineY)} Z`,
        );
      }
    }
    segment = [];
  };
  for (const point of points) {
    if (point.y == null) {
      flush();
    } else {
      segment.push(point);
    }
  }
  flush();
  return parts.join(" ");
}

const PAD_X = 8;
const TOP_PAD = 22;
const PLOT_HEIGHT = 92;
const HOUR_LABEL_Y = TOP_PAD + PLOT_HEIGHT + 20;
const DAY_LABEL_Y = HOUR_LABEL_Y + 16;
const CHART_HEIGHT = DAY_LABEL_Y + 6;

const METRICS: {
  key: HourlyMetric;
  label: string;
  ariaLabel: string;
}[] = [
  { key: "temp", label: "Temperature", ariaLabel: "Temperature" },
  { key: "precip", label: "Precipitation", ariaLabel: "Precipitation" },
  { key: "wind", label: "Wind", ariaLabel: "Wind" },
];

const METRIC_STYLE: Record<HourlyMetric, { stroke: string; fill: string }> = {
  temp: { stroke: "var(--primary)", fill: "var(--chart-1)" },
  precip: { stroke: "var(--chart-2)", fill: "var(--chart-2)" },
  wind: { stroke: "var(--chart-3)", fill: "var(--chart-3)" },
};

/* boundaryLabel overrides the derived day label at a midnight boundary
   (the demo passes "Next day" because its placeholder data has no dates). */
export function HourlyChart({
  hours,
  metric,
  onMetricChange,
  boundaryLabel,
}: {
  hours: HourlyChartEntry[];
  metric: HourlyMetric;
  onMetricChange: (metric: HourlyMetric) => void;
  boundaryLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const next = el.getBoundingClientRect().width;
      if (next > 0) setWidth(Math.round(next));
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const count = hours.length;
  const plotWidth = Math.max(0, width - PAD_X * 2);
  const slotWidth = count > 0 ? plotWidth / count : 0;
  const step = labelStepForWidth(plotWidth, count);
  const boundaryIndex = hours.findIndex((_, i) => isDayBoundary(hours, i));
  const values = hours.map((entry) => metricValue(entry, metric));
  const domain = metric === "precip" ? PRECIP_DOMAIN : paddedDomain(values);
  const range = domain.max - domain.min;
  const baselineY = TOP_PAD + PLOT_HEIGHT;
  const xFor = (index: number) => PAD_X + slotWidth * (index + 0.5);
  const yFor = (value: number) =>
    TOP_PAD + PLOT_HEIGHT * (1 - (value - domain.min) / range);
  const points: ChartPoint[] = hours.map((entry, index) => {
    const value = metricValue(entry, metric);
    return { x: xFor(index), y: value == null ? null : yFor(value) };
  });
  const activeMetric = METRIC_STYLE[metric];
  const barWidth = Math.max(2, slotWidth * 0.6);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div
        role="tablist"
        aria-label="Hourly forecast metric"
        className="flex min-w-0 gap-1"
      >
        {METRICS.map((m) => {
          const active = metric === m.key;
          return (
            <button
              key={m.key}
              type="button"
              role="tab"
              id={`hourly-tab-${m.key}`}
              aria-controls="hourly-panel"
              aria-selected={active}
              aria-label={m.ariaLabel}
              onClick={() => onMetricChange(m.key)}
              className={cn(
                "min-h-11 shrink-0 rounded-none px-3 text-sm",
                active
                  ? "border-primary border-b-2 font-semibold"
                  : "text-muted-foreground hover:text-foreground border-b-2 border-transparent",
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <div
        ref={containerRef}
        id="hourly-panel"
        role="tabpanel"
        aria-labelledby={`hourly-tab-${metric}`}
        className="w-full min-w-0"
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
          width={width}
          height={CHART_HEIGHT}
          className="block w-full"
        >
          {hours.map((entry, index) => {
            if (!isDayBoundary(hours, index)) return null;
            const x = PAD_X + slotWidth * index;
            return (
              <line
                key={`boundary-${entry.timeIso}`}
                x1={x}
                x2={x}
                y1={TOP_PAD}
                y2={baselineY}
                stroke="var(--border)"
                strokeWidth="1"
              />
            );
          })}
          {metric === "precip" ? (
            values.map((value, index) => {
              if (value == null) return null;
              const y = yFor(value);
              return (
                <rect
                  key={hours[index]?.timeIso}
                  x={xFor(index) - barWidth / 2}
                  y={y}
                  width={barWidth}
                  height={Math.max(0, baselineY - y)}
                  fill={activeMetric.fill}
                />
              );
            })
          ) : (
            <>
              <path
                d={areaPath(points, baselineY)}
                fill={activeMetric.fill}
                fillOpacity="0.25"
                stroke="none"
              />
              <path
                d={linePath(points)}
                fill="none"
                stroke={activeMetric.stroke}
                strokeWidth="2"
              />
            </>
          )}
          {hours.map((entry, index) => {
            const boundary = isDayBoundary(hours, index);
            const nearBoundary =
              boundaryIndex > 0 &&
              Math.abs(index - boundaryIndex) * slotWidth < 44;
            if (!isLabelTick(index, step, boundary, nearBoundary)) return null;
            const value = values[index];
            const x = xFor(index);
            const labelX = Math.min(Math.max(x, 14), width - 14);
            return (
              <g key={entry.timeIso}>
                {value != null && (
                  <text
                    x={labelX}
                    y={yFor(value) - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--muted-foreground)"
                  >
                    {formatMetricValue(metric, value)}
                  </text>
                )}
                <text
                  x={labelX}
                  y={HOUR_LABEL_Y}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--muted-foreground)"
                >
                  {hourLabel(entry.timeIso, index === 0)}
                </text>
                {boundary && (
                  <text
                    x={labelX}
                    y={DAY_LABEL_Y}
                    textAnchor="middle"
                    fontSize="11"
                    fill="var(--muted-foreground)"
                  >
                    {boundaryLabel ?? dayLabel(entry.timeIso)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="sr-only">
        <table>
          <caption>
            Hourly forecast for the next 24 hours: time, condition, temperature,
            rain chance and wind for each hour.
          </caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Condition</th>
              <th scope="col">Temperature (°C)</th>
              <th scope="col">Rain chance (%)</th>
              <th scope="col">Wind (km/h)</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((entry, index) => (
              <tr key={entry.timeIso}>
                <td>
                  {index === 0
                    ? "Now"
                    : isDayBoundary(hours, index)
                      ? `${boundaryLabel ?? dayLabel(entry.timeIso)}, ${hourLabel(entry.timeIso, false)}`
                      : hourLabel(entry.timeIso, false)}
                </td>
                <td>{entry.condition}</td>
                <td>{entry.tempC}</td>
                <td>{entry.rainChancePct ?? "—"}</td>
                <td>{entry.windKmh ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
