import React, { useState } from 'react';

export interface BarSeries {
  key: string;
  label: string;
  color: string;
}

export interface BarDataPoint {
  label: string;
  sublabel?: string;
  [key: string]: any;
}

interface BarChartProps {
  data: BarDataPoint[];
  series: BarSeries[];
  height?: number;
  yAxisLabel?: string;
  valueSuffix?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  mode?: 'grouped' | 'stacked';
  onBarClick?: (item: BarDataPoint, seriesKey: string) => void;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  series,
  height = 240,
  yAxisLabel,
  valueSuffix = '',
  showLegend = true,
  showGrid = true,
  mode = 'grouped',
  onBarClick,
}) => {
  const [hoveredBar, setHoveredBar] = useState<{
    pointIndex: number;
    seriesKey: string;
    x: number;
    y: number;
    value: number;
    label: string;
    seriesLabel: string;
    seriesColor: string;
  } | null>(null);

  const [activeSeries, setActiveSeries] = useState<string[]>(series.map((s) => s.key));

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400 text-xs">
        No bar chart data available
      </div>
    );
  }

  // Filter series based on user toggle
  const visibleSeries = series.filter((s) => activeSeries.includes(s.key));

  // Calculate Max Value for scale
  let calculatedMax = 0;
  if (mode === 'stacked') {
    calculatedMax = Math.max(
      ...data.map((d) =>
        visibleSeries.reduce((sum, s) => sum + (Number(d[s.key]) || 0), 0)
      )
    );
  } else {
    calculatedMax = Math.max(
      ...data.flatMap((d) => visibleSeries.map((s) => Number(d[s.key]) || 0))
    );
  }

  // Round up to nice number
  const roundCeil = (val: number) => {
    if (val <= 5) return 5;
    if (val <= 10) return 10;
    if (val <= 25) return 25;
    if (val <= 50) return 50;
    if (val <= 100) return 100;
    const power = Math.pow(10, Math.floor(Math.log10(val)));
    return Math.ceil(val / power) * power;
  };

  const maxValue = Math.max(roundCeil(calculatedMax * 1.15), 10);

  // SVG Dimensions & Margins
  const paddingLeft = 40;
  const paddingRight = 16;
  const paddingTop = 20;
  const paddingBottom = 32;

  const width = 600; // SVG viewBox coordinate width
  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  // Grid tick lines (4 intervals)
  const ticksCount = 4;
  const ticks = Array.from({ length: ticksCount + 1 }, (_, i) => {
    const val = Math.round((maxValue / ticksCount) * i);
    const y = paddingTop + plotHeight - (val / maxValue) * plotHeight;
    return { val, y };
  });

  const groupWidth = plotWidth / data.length;
  const barGap = 4;
  const numSeries = visibleSeries.length;
  const availableGroupWidth = groupWidth * 0.76;
  const singleBarWidth =
    mode === 'stacked'
      ? Math.min(availableGroupWidth, 36)
      : Math.min((availableGroupWidth - barGap * (numSeries - 1)) / Math.max(numSeries, 1), 22);

  const toggleSeries = (key: string) => {
    if (activeSeries.includes(key)) {
      if (activeSeries.length > 1) {
        setActiveSeries(activeSeries.filter((k) => k !== key));
      }
    } else {
      setActiveSeries([...activeSeries, key]);
    }
  };

  return (
    <div className="w-full select-none">
      {/* Legend & Toggle Controls */}
      {showLegend && (
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3 text-xs">
          <div className="flex items-center gap-3 flex-wrap">
            {series.map((s) => {
              const isActive = activeSeries.includes(s.key);
              return (
                <button
                  key={s.key}
                  onClick={() => toggleSeries(s.key)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-slate-800 font-semibold'
                      : 'text-slate-400 opacity-60 line-through'
                  }`}
                  title={isActive ? `Click to hide ${s.label}` : `Click to show ${s.label}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-[11px]">{s.label}</span>
                </button>
              );
            })}
          </div>

          {yAxisLabel && (
            <span className="text-[11px] text-slate-400 font-mono italic">
              {yAxisLabel}
            </span>
          )}
        </div>
      )}

      {/* Responsive SVG Chart Container */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          style={{ maxHeight: height }}
        >
          {/* Y-Axis Grid Lines */}
          {showGrid &&
            ticks.map((t, i) => (
              <g key={i}>
                <line
                  x1={paddingLeft}
                  y1={t.y}
                  x2={width - paddingRight}
                  y2={t.y}
                  stroke={i === 0 ? '#CBD5E1' : '#F1F5F9'}
                  strokeDasharray={i === 0 ? 'none' : '3 3'}
                  strokeWidth={1}
                />
                <text
                  x={paddingLeft - 8}
                  y={t.y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94A3B8"
                  fontFamily="monospace"
                >
                  {t.val}
                </text>
              </g>
            ))}

          {/* Render Bars per Data Point */}
          {data.map((point, pIndex) => {
            const groupCenterX = paddingLeft + pIndex * groupWidth + groupWidth / 2;

            if (mode === 'stacked') {
              let currentY = paddingTop + plotHeight;
              return (
                <g key={pIndex} className="transition-opacity">
                  {visibleSeries.map((s) => {
                    const val = Number(point[s.key]) || 0;
                    if (val <= 0) return null;
                    const barH = (val / maxValue) * plotHeight;
                    const barY = currentY - barH;
                    currentY = barY;
                    const barX = groupCenterX - singleBarWidth / 2;

                    const isHovered =
                      hoveredBar?.pointIndex === pIndex && hoveredBar?.seriesKey === s.key;

                    return (
                      <rect
                        key={s.key}
                        x={barX}
                        y={barY}
                        width={singleBarWidth}
                        height={barH}
                        fill={s.color}
                        opacity={isHovered ? 1 : 0.9}
                        rx={2}
                        className="transition-all duration-150 cursor-pointer"
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredBar({
                            pointIndex: pIndex,
                            seriesKey: s.key,
                            x: barX + singleBarWidth / 2,
                            y: barY,
                            value: val,
                            label: point.label,
                            seriesLabel: s.label,
                            seriesColor: s.color,
                          });
                        }}
                        onMouseLeave={() => setHoveredBar(null)}
                        onClick={() => onBarClick && onBarClick(point, s.key)}
                      />
                    );
                  })}
                </g>
              );
            }

            // Grouped Bar Mode
            const totalGroupWidth =
              numSeries * singleBarWidth + (numSeries - 1) * barGap;
            const startX = groupCenterX - totalGroupWidth / 2;

            return (
              <g key={pIndex}>
                {visibleSeries.map((s, sIndex) => {
                  const val = Number(point[s.key]) || 0;
                  const barH = Math.max((val / maxValue) * plotHeight, val > 0 ? 3 : 0);
                  const barX = startX + sIndex * (singleBarWidth + barGap);
                  const barY = paddingTop + plotHeight - barH;

                  const isHovered =
                    hoveredBar?.pointIndex === pIndex && hoveredBar?.seriesKey === s.key;

                  return (
                    <g key={s.key}>
                      <rect
                        x={barX}
                        y={barY}
                        width={singleBarWidth}
                        height={barH}
                        fill={s.color}
                        rx={3}
                        opacity={isHovered ? 1 : 0.88}
                        className="transition-all duration-150 cursor-pointer"
                        style={{
                          transformOrigin: `${barX + singleBarWidth / 2}px ${paddingTop + plotHeight}px`,
                          transform: isHovered ? 'scaleY(1.03)' : 'scaleY(1)',
                          filter: isHovered ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.18))' : 'none',
                        }}
                        onMouseEnter={() => {
                          setHoveredBar({
                            pointIndex: pIndex,
                            seriesKey: s.key,
                            x: barX + singleBarWidth / 2,
                            y: barY,
                            value: val,
                            label: point.label,
                            seriesLabel: s.label,
                            seriesColor: s.color,
                          });
                        }}
                        onMouseLeave={() => setHoveredBar(null)}
                        onClick={() => onBarClick && onBarClick(point, s.key)}
                      />

                      {/* Small value label above bar when hovered or prominent */}
                      {isHovered && barH > 10 && (
                        <text
                          x={barX + singleBarWidth / 2}
                          y={barY - 5}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="bold"
                          fill="#1E293B"
                          fontFamily="monospace"
                        >
                          {val}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* X-Axis Category Label */}
                <text
                  x={groupCenterX}
                  y={height - paddingBottom + 16}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#475569"
                >
                  {point.label}
                </text>
                {point.sublabel && (
                  <text
                    x={groupCenterX}
                    y={height - paddingBottom + 28}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#94A3B8"
                    fontFamily="monospace"
                  >
                    {point.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip Box */}
        {hoveredBar && (
          <div
            className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-900 text-white rounded-lg px-2.5 py-1.5 shadow-xl text-xs whitespace-nowrap border border-slate-700/60"
            style={{
              left: `${(hoveredBar.x / width) * 100}%`,
              top: `${(hoveredBar.y / height) * 100}%`,
              marginTop: '-8px',
            }}
          >
            <div className="font-semibold text-slate-200 text-[11px] mb-0.5 flex items-center justify-between gap-3">
              <span>{hoveredBar.label}</span>
              <span className="font-mono text-[10px] text-slate-400">
                {hoveredBar.seriesLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: hoveredBar.seriesColor }}
              />
              <span className="text-white font-mono">
                {hoveredBar.value} {valueSuffix}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// Horizontal Bar Chart Component
// -------------------------------------------------------------

export interface HorizontalBarItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  maxValue?: number;
  secondaryValue?: number;
  secondaryLabel?: string;
  color?: string;
  target?: number; // e.g. 90% benchmark
  badgeText?: string;
  badgeType?: 'success' | 'warning' | 'danger' | 'neutral';
}

interface HorizontalBarChartProps {
  items: HorizontalBarItem[];
  valueSuffix?: string;
  targetLabel?: string;
  onItemClick?: (item: HorizontalBarItem) => void;
}

export const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({
  items,
  valueSuffix = '%',
  targetLabel = 'SLA Target',
  onItemClick,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-8 text-xs text-slate-400">
        No performance items to compare.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const isHovered = hoveredId === item.id;
        const max = item.maxValue || 100;
        const pct = Math.min(Math.max((item.value / max) * 100, 0), 100);
        const targetPct = item.target ? Math.min(Math.max((item.target / max) * 100, 0), 100) : null;
        const isTargetMet = item.target ? item.value >= item.target : true;

        const defaultColor = isTargetMet ? '#10B981' : '#F59E0B';
        const barColor = item.color || defaultColor;

        return (
          <div
            key={item.id}
            onMouseEnter={() => setHoveredId(item.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => onItemClick && onItemClick(item)}
            className={`p-3 rounded-xl border transition-all cursor-pointer ${
              isHovered
                ? 'bg-slate-50/80 border-slate-300 shadow-xs'
                : 'bg-white border-slate-200'
            }`}
          >
            {/* Top Row: Label, Code, and Value */}
            <div className="flex items-center justify-between text-xs mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-slate-900 truncate">{item.label}</span>
                {item.sublabel && (
                  <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    {item.sublabel}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.badgeText && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      item.badgeType === 'success' || (!item.badgeType && isTargetMet)
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : item.badgeType === 'danger'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {item.badgeText}
                  </span>
                )}
                <span className="font-mono font-bold text-slate-900 text-xs">
                  {item.value}
                  {valueSuffix}
                </span>
              </div>
            </div>

            {/* Horizontal Bar with Target Line */}
            <div className="relative w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: barColor,
                }}
              />

              {/* Target Benchmark Marker */}
              {targetPct !== null && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 z-10"
                  style={{ left: `${targetPct}%` }}
                  title={`${targetLabel}: ${item.target}${valueSuffix}`}
                />
              )}
            </div>

            {/* Sub-metrics row if provided */}
            {item.secondaryLabel && (
              <div className="flex justify-between items-center text-[11px] text-slate-500 font-mono mt-1.5">
                <span>{item.secondaryLabel}</span>
                {targetPct !== null && (
                  <span className="text-[10px] text-slate-400">
                    Target: {item.target}
                    {valueSuffix}
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
