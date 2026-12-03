import { ageInDays, percentileLabel } from '../lib/growthInsights';
import { useState } from 'react';
import { getGrowthPercentile, growthPercentiles } from '../lib/growthStandards';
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
  gender: string;
  birthDate: string | null;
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

export const GrowthChart = ({ data, keyType, color, gradientId, gender, birthDate }: GrowthChartProps) => {
  const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(null);

  const getAge = (entry: Entry) => ageInDays(entry, birthDate);
  const references = growthPercentiles.map(percentile => ({
    ...percentile,
    values: data.map(entry => getGrowthPercentile(gender, keyType, getAge(entry), percentile.z)),
  }));
  const referenceValues = references.flatMap(reference => reference.values.filter(value => value !== undefined));
  const values = [...data.map(e => e[keyType]!), ...referenceValues];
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
                {getAge(data[index])}天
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
      {references.map(reference => {
        const referencePoints = points.flatMap((point, index) => {
          const value = reference.values[index];
          return value === undefined ? [] : [{ x: point.x, y: getY(value) }];
        });
        if (referencePoints.length === 0) return null;
        if (referencePoints.length === 1) {
          const [point] = referencePoints;
          return <circle key={reference.label} cx={point.x} cy={point.y} r="2" fill={reference.color} />;
        }
        return (
          <path key={reference.label} d={createSmoothCurve(referencePoints)} fill="none"
            stroke={reference.color} strokeWidth="1.5" strokeDasharray={reference.dash} pointerEvents="none" />
        );
      })}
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
        const index = points.findIndex(p => p.entry.id === selectedPoint.entry.id);
        if (index < 0) return null;
        const selectedPointData = points[index];
        const measurement = selectedPointData.entry[keyType]!;
        const comparisons = references.flatMap(reference => {
          const value = reference.values[index];
          return value === undefined ? [] : [{ label: reference.label, color: reference.color, value }];
        });
        const labelWidth = comparisons.length ? 104 : 70;
        const preferredX = selectedPointData.x + 10;
        const labelX = preferredX + labelWidth <= 296
          ? preferredX
          : Math.max(4, selectedPointData.x - labelWidth - 10);
        const labelHeight = 40 + comparisons.length * 12;
        const labelY = Math.max(4, Math.min(selectedPointData.y - 25, 126 - labelHeight));
        return (
          <g style={{ pointerEvents: 'none' }}>
            <line x1={selectedPointData.x} y1={selectedPointData.y} x2={selectedPointData.x} y2="100" stroke={color} strokeWidth="1" strokeDasharray="3,3" />
            <line x1={plotLeft} y1={selectedPointData.y} x2={selectedPointData.x} y2={selectedPointData.y} stroke={color} strokeWidth="1" strokeDasharray="3,3" />
            <rect
              x={labelX}
              y={labelY}
              width={labelWidth}
              height={labelHeight}
              rx="4"
              fill="white"
              stroke={color}
              strokeWidth="1"
              filter="drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
            />
            <text
              x={labelX + labelWidth / 2}
              y={labelY + 15}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill={color}
            >
              {formatValue(selectedPointData.entry[keyType]!, keyType)}
            </text>
            <text
              x={labelX + labelWidth / 2}
              y={labelY + 28}
              textAnchor="middle"
              fontSize="9"
              fill="#6b7280"
            >
              {getAge(selectedPointData.entry)}天 {percentileLabel(gender, keyType, getAge(selectedPointData.entry), measurement)}
            </text>
            {comparisons.map(({ label, color: referenceColor, value }, row) => {
              const difference = Number((measurement - value).toFixed(keyType === 'height' ? 1 : 2));
              const delta = difference === 0 ? '持平'
                : `${difference > 0 ? '+' : '−'}${formatValue(Math.abs(difference), keyType)}`;
              return (
                <text key={label} x={labelX + labelWidth / 2} y={labelY + 41 + row * 12}
                  textAnchor="middle" fontSize="8" fill={referenceColor}>
                  {label} {formatValue(value, keyType)}（{delta}）
                </text>
              );
            })}
          </g>
        );
      })()}
    </>
  );
};
