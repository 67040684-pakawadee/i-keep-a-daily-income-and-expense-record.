import { CategorySummary } from '../types';
import { formatBaht } from '../utils/money';

interface DonutChartProps {
  items: CategorySummary[];
  totalSatang: number;
  centerLabel: string;
  activeCategoryId?: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
}

export function DonutChart({
  items,
  totalSatang,
  centerLabel,
  activeCategoryId,
  onSelectCategory,
}: DonutChartProps) {
  const size = 196;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeItem = activeCategoryId
    ? items.find((i) => i.category.id === activeCategoryId) || null
    : null;

  let cumulativeOffset = 0;
  const gap = items.length > 1 ? 2.5 : 0;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`แผนภูมิวงแหวน${centerLabel}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#EEF0F4"
          strokeWidth={strokeWidth}
        />
        {totalSatang > 0 &&
          items.map((item) => {
            const fraction = item.totalSatang / totalSatang;
            const rawLength = fraction * circumference;
            const segmentLength = Math.max(0, rawLength - gap);
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += rawLength;

            const isSelected = activeCategoryId === item.category.id;
            const isDimmed = Boolean(activeCategoryId) && !isSelected;

            return (
              <circle
                key={item.category.id}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.category.color}
                strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${segmentLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                opacity={isDimmed ? 0.3 : 1}
                className="transition-opacity duration-150 cursor-pointer focus:outline-none"
                onClick={() => {
                  if (!onSelectCategory) return;
                  onSelectCategory(isSelected ? null : item.category.id);
                }}
              />
            );
          })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pointer-events-none">
        <span className="text-xs font-medium text-slate-500 leading-snug max-w-[120px] truncate">
          {activeItem ? activeItem.category.name : centerLabel}
        </span>
        <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5 tracking-tight">
          {formatBaht(activeItem ? activeItem.totalSatang : totalSatang)}
        </span>
        {activeItem ? (
          <span className="text-xs text-slate-500 tabular-nums mt-0.5">
            {activeItem.percentage.toFixed(1)}%
          </span>
        ) : (
          <span className="text-xs text-slate-400 tabular-nums mt-0.5">
            {items.length} หมวดหมู่
          </span>
        )}
      </div>
    </div>
  );
}
