import { useEffect, useRef, useState } from 'react';
import type { WeekPoint } from '../lib/stats';
import { formatHours } from '../lib/stats';
import { formatShort } from '../lib/dates';

const H = 168;
const PAD = { top: 12, right: 4, bottom: 22, left: 30 };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(320);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Bar with 4px rounded top, square at the baseline. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function niceMax(v: number) {
  const steps = [2, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
  return steps.find((s) => s >= v) ?? Math.ceil(v / 10) * 10;
}

export function WeeklyChart({ data, targetHours }: { data: WeekPoint[]; targetHours: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const hours = data.map((d) => d.minutes / 60);
  const yMax = niceMax(Math.max(targetHours, ...hours, 1));
  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / data.length;
  const gap = 2;
  const barW = Math.max(2, slot - gap);
  const y = (h: number) => PAD.top + plotH - (h / yMax) * plotH;
  const labelEvery = Math.ceil(data.length / Math.max(2, Math.floor(plotW / 56)));
  const ticks = [0, yMax / 2, yMax];

  const hovered = hover != null ? data[hover] : null;
  const tipLeft = hover != null ? Math.min(Math.max(PAD.left + slot * hover + slot / 2, 60), width - 60) : 0;

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      <svg width={width} height={H} role="img" aria-label={`Weekly hours for the last ${data.length} weeks, target ${targetHours} hours`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className={t === 0 ? 'chart-axis' : 'chart-grid'} />
            <text x={PAD.left - 6} y={y(t)} className="chart-tick" textAnchor="end" dominantBaseline="middle">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = hours[i];
          const x = PAD.left + slot * i + gap / 2;
          const top = y(h);
          return (
            <g key={d.week}>
              {h > 0 && <path d={barPath(x, top, barW, PAD.top + plotH - top)} className={`chart-bar ${hover === i ? 'is-hover' : ''}`} />}
              {/* hit target: full column height */}
              <rect
                x={PAD.left + slot * i}
                y={PAD.top}
                width={slot}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onClick={() => setHover(hover === i ? null : i)}
              />
              {i % labelEvery === (data.length - 1) % labelEvery && (
                <text x={PAD.left + slot * i + slot / 2} y={H - 6} className="chart-tick" textAnchor="middle">
                  {formatShort(d.week)}
                </text>
              )}
            </g>
          );
        })}
        <line x1={PAD.left} x2={width - PAD.right} y1={y(targetHours)} y2={y(targetHours)} className="chart-target" />
        <text x={width - PAD.right} y={y(targetHours) - 4} className="chart-tick" textAnchor="end">
          target {targetHours} h
        </text>
      </svg>
      {hovered && (
        <div className="chart-tip" style={{ left: tipLeft }}>
          <div className="muted">Week of {formatShort(hovered.week)}</div>
          <strong>{formatHours(hovered.minutes)}</strong>
        </div>
      )}
    </div>
  );
}
