import React, { memo, useMemo, useState } from 'react';
import { BarChart3, ArrowUp, ArrowRight, Activity } from 'lucide-react';
import { formatCompactNumber } from '../utils/driveParser';

/**
 * Generates smooth SVG cubic Bezier path through chart coordinates.
 */
function buildSmoothPath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

const AnalyticsWidget = memo(function AnalyticsWidget({
  analytics,
  totalClicks: explicitTotalClicks,
  onViewDetail,
}) {
  const series = analytics?.weeklySeries || [];
  const todayIdx = (new Date().getDay() + 6) % 7;

  const defaultActiveIdx = useMemo(() => {
    let bestIdx = todayIdx < series.length ? todayIdx : 0;
    let bestVal = -1;
    series.forEach((s, i) => {
      const val = Number(s.clicks) || 0;
      if (val > bestVal) {
        bestVal = val;
        bestIdx = i;
      }
    });
    return bestVal > 0 ? bestIdx : todayIdx < series.length ? todayIdx : 0;
  }, [series, todayIdx]);

  const [hoveredIdx, setHoveredIdx] = useState(null);
  const activeIdx = hoveredIdx !== null ? hoveredIdx : defaultActiveIdx;

  const totalClicks =
    explicitTotalClicks !== undefined
      ? Number(explicitTotalClicks) || 0
      : Number(analytics?.baseTotalClicks) || 0;
  const visitors = Number(analytics?.visitors) || 0;
  const uniqueClicks = Number(analytics?.uniqueClicks) || 0;

  const todayClicks = Number(series[todayIdx]?.clicks) || 0;
  const todayVisitors = Number(series[todayIdx]?.visitors) || 0;
  const uniqueRatio = totalClicks > 0 ? Math.min(100, Math.round((uniqueClicks / totalClicks) * 100)) : 0;

  const chart = useMemo(() => {
    const width = 320;
    const height = 118;
    const padX = 16;
    const padTop = 34;
    const padBottom = 10;
    const innerH = height - padTop - padBottom;

    const values = series.map((s) => Number(s.clicks) || 0);
    const maxData = Math.max(...values, 0);
    const minVal = 0;
    const maxVal = maxData > 0 ? Math.max(maxData * 1.2, 4) : 1;
    const span = Math.max(1, maxVal - minVal);

    const pts = series.map((item, idx) => {
      const val = Number(item.clicks) || 0;
      const x =
        series.length > 1
          ? padX + (idx / (series.length - 1)) * (width - padX * 2)
          : width / 2;
      const y =
        maxData === 0
          ? height - padBottom
          : padTop + (1 - (val - minVal) / span) * innerH;
      return { ...item, clicks: val, x, y };
    });

    const linePath = buildSmoothPath(pts);
    const areaPath =
      pts.length > 1
        ? `${linePath} L ${pts[pts.length - 1].x} ${height} L ${pts[0].x} ${height} Z`
        : '';

    return { width, height, pts, linePath, areaPath, hasData: maxData > 0 };
  }, [series]);

  const activePoint = chart.pts[activeIdx] || chart.pts[0];

  return (
    <section className="rounded-3xl glass-card card-3d-surface card-3d-enter p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Analytics</h2>
        </div>

        <button
          type="button"
          onClick={onViewDetail}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
        >
          <span>Lihat Detail</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3 Real-Time KPI Metrics */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {formatCompactNumber(totalClicks)}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Total Klik
          </div>
          <div
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-0.5 ${
              todayClicks > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {todayClicks > 0 ? <ArrowUp className="w-3 h-3" /> : <Activity className="w-3 h-3" />}
            <span>{todayClicks > 0 ? `+${todayClicks} hari ini` : '0 hari ini'}</span>
          </div>
        </div>

        <div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {formatCompactNumber(visitors)}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Pengunjung
          </div>
          <div
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-0.5 ${
              todayVisitors > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <span>{todayVisitors > 0 ? `+${todayVisitors} sesi` : '0 sesi'}</span>
          </div>
        </div>

        <div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {formatCompactNumber(uniqueClicks)}
          </div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Klik Unik
          </div>
          <div
            className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-0.5 ${
              uniqueClicks > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <span>{`${uniqueRatio}% rasio`}</span>
          </div>
        </div>
      </div>

      {/* Interactive Smooth Area Chart */}
      <div className="relative pt-1">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="w-full h-32 overflow-visible select-none"
          role="img"
          aria-label="Grafik tren klik mingguan"
        >
          <defs>
            <linearGradient id="analyticsAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1668FF" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#1668FF" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal baseline */}
          <line
            x1="8"
            y1={chart.height - 8}
            x2={chart.width - 8}
            y2={chart.height - 8}
            stroke="currentColor"
            className="text-slate-200 dark:text-white/10"
            strokeWidth="1"
          />

          {/* Area Fill */}
          {chart.hasData && chart.areaPath && (
            <path d={chart.areaPath} fill="url(#analyticsAreaGrad)" />
          )}

          {/* Smooth Line */}
          {chart.linePath && (
            <path
              d={chart.linePath}
              fill="none"
              stroke={chart.hasData ? '#1668FF' : '#94a3b8'}
              strokeOpacity={chart.hasData ? 1 : 0.45}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          {/* Vertical guide on active node */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={activePoint.y}
              x2={activePoint.x}
              y2={chart.height - 8}
              stroke="#1668FF"
              strokeDasharray="3 3"
              strokeOpacity="0.35"
            />
          )}

          {/* Data nodes */}
          {chart.pts.map((pt, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <g
                key={pt.day}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
              >
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5.5 : 3.5}
                  fill={isSelected ? '#1668FF' : '#ffffff'}
                  stroke="#1668FF"
                  strokeWidth={isSelected ? 2.5 : 2}
                />
              </g>
            );
          })}

          {/* Floating Dark Navy Tooltip Pill */}
          {activePoint && (
            <g
              transform={`translate(${Math.min(
                Math.max(activePoint.x, 48),
                chart.width - 48
              )}, ${Math.max(activePoint.y - 18, 18)})`}
              className="pointer-events-none transition-transform duration-150"
            >
              <rect
                x="-44"
                y="-15"
                width="88"
                height="24"
                rx="12"
                fill="#071636"
                className="drop-shadow-md"
              />
              <text
                x="0"
                y="1"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10.5"
                fontWeight="700"
              >
                {`${activePoint.day}: ${formatCompactNumber(activePoint.clicks)} klik`}
              </text>
            </g>
          )}
        </svg>

        {/* X-Axis Day Labels */}
        <div className="grid grid-cols-7 text-center mt-1">
          {series.map((item, idx) => (
            <button
              key={item.day}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`text-[11px] font-medium transition-colors cursor-pointer ${
                idx === activeIdx
                  ? 'text-blue-600 dark:text-blue-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.day}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
});

export default AnalyticsWidget;
