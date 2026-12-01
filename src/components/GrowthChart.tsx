import { useState } from 'react';
import { Entry } from '../types';

interface SelectedPoint {
  entry: Entry;
  value: number;
  key: 'height' | 'weight';
}

interface GrowthChartProps {
  data: Entry[];
  keyType: 'height' | 'weight';
  color: string;
  gradientId: string;
}

const plotLeft = 58;
const plotRight = 272;
const plotTop = 15;
const plotBottom = 100;

const createSmoothCurve = (points: { x: number; y: number }[]): string => {
  const slopes = points.slice(1).map((point, index) =>
    (point.y - points[index].y) / (point.x - points[index].x)
  );
  const lastIndex = points.length - 1;
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === lastIndex) return slopes[lastIndex - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    // Flatten the tangent at a peak, valley, or plateau to avoid overshoot.
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });

  const path = ['M', points[0].x, points[0].y];
  for (let index = 0; index < lastIndex; index++) {
    const start = points[index];
    const end = points[index + 1];
    const offset = (end.x - start.x) / 3;
    path.push(
      'C',
      start.x + offset, start.y + offset * tangents[index],
      end.x - offset, end.y - offset * tangents[index + 1],
      end.x, end.y,
    );
  }
  return path.join(' ');
};

const generateYAxisTicks = (min: number, max: number, key: 'height' | 'weight') => {
  const minimumStep = key === 'height' ? 5 : 0.5;
  const step = Math.max(minimumStep, Math.ceil((max - min) / (5 * minimumStep)) * minimumStep);
  const first = Math.floor(min / step);
  const last = Math.ceil(max / step);
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step);
};

const formatValue = (value: number, key: 'height' | 'weight'): string => {
  if (key === 'height') {
    return `${value.toFixed(1)}cm`;
  }
  return `${value.toFixed(2)}kg`;
};

export const GrowthChart = ({ data, keyType, color, gradientId }: GrowthChartProps) => {
  const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(null);

  const values = data.map(e => e[keyType]!);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;
  const padding = range * 0.1;
  const yTicks = generateYAxisTicks(minVal - padding, maxVal + padding, keyType);
  const axisMin = yTicks[0];
  const axisMax = yTicks[yTicks.length - 1];
  const getY = (value: number) =>
    plotBottom - ((value - axisMin) / (axisMax - axisMin)) * (plotBottom - plotTop);

  const points = data.map((entry, index) => ({
    x: plotLeft + (index / (data.length - 1)) * (plotRight - plotLeft),
    y: getY(entry[keyType]!),
    entry,
  }));

  const linePath = createSmoothCurve(points);
  const areaPath = `${linePath} L ${plotRight} ${plotBottom} L ${plotLeft} ${plotBottom} Z`;

  const handlePointClick = (entry: Entry) => {
    const value = entry[keyType]!;
    if (selectedPoint?.entry.id === entry.id) {
      setSelectedPoint(null);
    } else {
      setSelectedPoint({ entry, value, key: keyType });
    }
  };

  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <rect x={plotLeft} y={plotTop} width={plotRight - plotLeft} height={plotBottom - plotTop} fill="none" stroke="#e5e7eb" strokeWidth="1" />

      {yTicks.map((tick, index) => {
        const y = getY(tick);
        return (
          <g key={`y-grid-${index}`}>
            <line x1={plotLeft} y1={y} x2={plotRight} y2={y} stroke="#f0f0f0" strokeWidth="1" />
            <line x1={plotLeft - 4} y1={y} x2={plotLeft} y2={y} stroke="#9ca3af" strokeWidth="1.5" />
            <text
              x={plotLeft - 7}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fontWeight="500"
              fill="#4b5563"
            >
              {formatValue(tick, keyType)}
            </text>
          </g>
        );
      })}

      {(() => {
        const labelCount = Math.min(data.length, 5);
        const displayIndices = Array.from({ length: labelCount }, (_, index) =>
          Math.round(index * (data.length - 1) / (labelCount - 1))
        );

        return displayIndices.map((index) => {
          const { x } = points[index];
          return (
            <g key={`x-tick-${index}`}>
              <line x1={x} y1="100" x2={x} y2="108" stroke="#9ca3af" strokeWidth="1.5" />
              <text
                x={x}
                y="122"
                textAnchor="middle"
                fontSize="10"
                fontWeight="500"
                fill="#4b5563"
              >
                {data[index].daysOld}天
              </text>
            </g>
          );
        });
      })()}

      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((point) => {
        const isSelected = selectedPoint?.entry.id === point.entry.id;
        return (
          <g key={point.entry.id} style={{ cursor: 'pointer' }} onClick={() => handlePointClick(point.entry)}>
            <circle cx={point.x} cy={point.y} r="6" fill="transparent" />
            <circle
              cx={point.x}
              cy={point.y}
              r={isSelected ? 3.5 : 1.75}
              fill={isSelected ? "white" : color}
              stroke={color}
              strokeWidth={isSelected ? 1.5 : 0}
              style={{ transition: 'all 0.2s ease' }}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={isSelected ? 1.25 : 0}
              fill={color}
              pointerEvents="none"
            />
          </g>
        );
      })}
      {selectedPoint && (() => {
        const selectedPointData = points.find(p => p.entry.id === selectedPoint.entry.id);
        if (!selectedPointData) return null;
        const labelX = selectedPointData.x + 80 <= 296
          ? selectedPointData.x + 10
          : selectedPointData.x - 80;
        const labelY = Math.max(4, selectedPointData.y - 25);
        return (
          <g style={{ pointerEvents: 'none' }}>
            <line x1={selectedPointData.x} y1={selectedPointData.y} x2={selectedPointData.x} y2="100" stroke={color} strokeWidth="1" strokeDasharray="3,3" />
            <line x1={plotLeft} y1={selectedPointData.y} x2={selectedPointData.x} y2={selectedPointData.y} stroke={color} strokeWidth="1" strokeDasharray="3,3" />
            <rect
              x={labelX}
              y={labelY}
              width="70"
              height="40"
              rx="4"
              fill="white"
              stroke={color}
              strokeWidth="1"
              filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
            />
            <text
              x={labelX + 35}
              y={labelY + 15}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill={color}
            >
              {formatValue(selectedPointData.entry[keyType]!, keyType)}
            </text>
            <text
              x={labelX + 35}
              y={labelY + 30}
              textAnchor="middle"
              fontSize="9"
              fill="#6b7280"
            >
              {selectedPointData.entry.daysOld}天
            </text>
          </g>
        );
      })()}
    </>
  );
};
