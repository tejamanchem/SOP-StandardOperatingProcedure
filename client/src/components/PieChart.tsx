import React, { useState } from 'react';

export interface PieChartSlice {
  label: string;
  value: number;
  color: string;
}

interface Props {
  data: PieChartSlice[];
  size?: number;
  innerRadius?: number; // 0 for pie, >0 for donut
  title?: string;
  onSliceClick?: (slice: PieChartSlice) => void;
  showLegend?: boolean;
  valueSuffix?: string;
}

export const PieChart: React.FC<Props> = ({
  data,
  size = 180,
  innerRadius = 55,
  title,
  onSliceClick,
  showLegend = true,
  valueSuffix = '',
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const total = data.reduce((acc, curr) => acc + curr.value, 0);

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-slate-400 text-xs">
        <div
          className="rounded-full border-2 border-dashed border-slate-200 flex items-center justify-center mb-2"
          style={{ width: size * 0.75, height: size * 0.75 }}
        >
          <span className="text-[11px]">No data</span>
        </div>
        <span>No recorded tasks in this category</span>
      </div>
    );
  }

  // Calculate SVG arc paths
  const center = size / 2;
  const radius = (size / 2) - 8;

  let accumulatedAngle = -Math.PI / 2; // start from top

  const slices = data.map((item, idx) => {
    const percentage = total > 0 ? (item.value / total) * 100 : 0;
    const sliceAngle = (item.value / total) * 2 * Math.PI;

    const startAngle = accumulatedAngle;
    const endAngle = accumulatedAngle + sliceAngle;
    accumulatedAngle = endAngle;

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const x3 = center + innerRadius * Math.cos(endAngle);
    const y3 = center + innerRadius * Math.sin(endAngle);
    const x4 = center + innerRadius * Math.cos(startAngle);
    const y4 = center + innerRadius * Math.sin(startAngle);

    const largeArcFlag = sliceAngle > Math.PI ? 1 : 0;

    const pathData =
      innerRadius > 0
        ? `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4} Z`
        : `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

    return {
      ...item,
      percentage: Math.round(percentage),
      pathData,
      index: idx,
    };
  });

  const activeSlice = hoveredIndex !== null ? slices[hoveredIndex] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-around gap-4">
      {/* SVG Container */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="overflow-visible">
          {slices.map((slice, i) => {
            const isHovered = hoveredIndex === i;
            return (
              <path
                key={i}
                d={slice.pathData}
                fill={slice.color}
                className="transition-all duration-150 cursor-pointer hover:opacity-90"
                style={{
                  transformOrigin: `${center}px ${center}px`,
                  transform: isHovered ? 'scale(1.04)' : 'scale(1)',
                  filter: isHovered ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.15))' : 'none',
                }}
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onSliceClick && onSliceClick(slice)}
              />
            );
          })}
        </svg>

        {/* Center Donut Label */}
        {innerRadius > 0 && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center"
            style={{ width: size, height: size }}
          >
            {activeSlice ? (
              <>
                <span className="text-lg font-bold text-slate-900 leading-none">
                  {activeSlice.value}
                </span>
                <span className="text-[10px] text-slate-500 font-medium mt-0.5 max-w-[80px] truncate">
                  {activeSlice.percentage}%
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-slate-900 leading-none">{total}</span>
                <span className="text-[10px] text-slate-400 font-medium mt-0.5">{title || 'Total'}</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Legend & Details */}
      {showLegend && (
        <div className="flex-1 w-full space-y-1.5 text-xs min-w-0">
          {slices.map((slice, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                onClick={() => onSliceClick && onSliceClick(slice)}
                className={`flex items-center justify-between p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isHovered ? 'bg-slate-100 font-semibold text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate">{slice.label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-right font-mono text-[11px]">
                  <span className="text-slate-900 font-bold">{slice.value}{valueSuffix}</span>
                  <span className="text-slate-400 w-8">({slice.percentage}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
