'use client';

import type { ContractMode } from '../lib/types';

/** Turns to the latest last digit. Green digits win the current choice. */
export function DigitWheel({
  digit,
  mode,
  pick,
}: {
  digit: number | null;
  mode: ContractMode;
  pick: number;
}) {
  const wins = (d: number) =>
    ({
      DIGITMATCH: d === pick,
      DIGITDIFF: d !== pick,
      DIGITOVER: d > pick,
      DIGITUNDER: d < pick,
      DIGITEVEN: d % 2 === 0,
      DIGITODD: d % 2 === 1,
    })[mode];
  const point = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(100 + r * Math.cos(a)).toFixed(2)},${(100 + r * Math.sin(a)).toFixed(2)}`;
  };

  return (
    <svg
      viewBox="0 0 200 200"
      className="mx-auto w-full max-w-[240px]"
      role="img"
      aria-label={digit === null ? 'Digit wheel' : `Digit wheel, last digit ${digit}`}
    >
      <g
        style={{
          transform: `rotate(${-(digit ?? 0) * 36}deg)`,
          transformOrigin: '100px 100px',
          transition: 'transform .4s ease-out',
        }}
      >
        {Array.from({ length: 10 }, (_, d) => (
          <g key={d}>
            <path
              d={`M100,100 L${point(d * 36 - 18, 90)} A90,90 0 0 1 ${point(d * 36 + 18, 90)} Z`}
              fill={wins(d) ? '#15803d' : '#b91c1c'}
              stroke="#fff"
            />
            <text
              x="100"
              y="30"
              fill="#fff"
              fontSize="16"
              fontWeight="700"
              textAnchor="middle"
              transform={`rotate(${d * 36} 100 100)`}
            >
              {d}
            </text>
          </g>
        ))}
      </g>
      <path d="M91,0 H109 L100,18 Z" fill="#f59e0b" />
      <circle cx="100" cy="100" r="26" fill="#111827" stroke="#f59e0b" strokeWidth="3" />
      <text x="100" y="109" fill="#fff" fontSize="26" fontWeight="700" textAnchor="middle">
        {digit ?? '–'}
      </text>
    </svg>
  );
}
