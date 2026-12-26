'use client';

import { useEffect, useState } from 'react';
import type { OpenPosition } from '../lib/types';

/** Running and just-finished trades, shown on the trading page. */
export function TradeResults({ positions }: { positions: OpenPosition[] }) {
  const [seen, setSeen] = useState<OpenPosition[]>([]);

  // Finished contracts leave `positions` shortly after closing, so keep a copy.
  useEffect(() => {
    setSeen(prev => {
      const map = new Map(prev.map(p => [p.contract_id, p]));
      // With no open trades Deriv sends an empty record, so skip incomplete ones.
      positions.filter(p => p.contract_id && p.contract_type).forEach(p => map.set(p.contract_id, p));
      return Array.from(map.values())
        .sort((a, b) => b.date_start - a.date_start)
        .slice(0, 5);
    });
  }, [positions]);

  if (!seen.length) return null;

  return (
    <div className="rounded-lg border border-border p-3 text-sm" aria-live="polite">
      <p className="mb-2 text-xs text-muted-foreground">Your latest trades</p>
      {seen.map(p => {
        const done = !!p.is_sold;
        const profit = Number(p.profit);
        return (
          <div key={p.contract_id} className="flex justify-between gap-3 py-1">
            <span>
              {p.contract_type.replace('DIGIT', '')} {p.barrier ?? ''} · {p.buy_price} {p.currency}
            </span>
            <span
              className={`font-bold ${!done ? 'text-muted-foreground' : profit > 0 ? 'text-green-500' : 'text-red-500'}`}
            >
              {!done
                ? `Running, pays ${p.payout}`
                : `${profit > 0 ? 'Won +' : 'Lost '}${profit.toFixed(2)}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
