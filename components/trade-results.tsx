'use client';

import { useEffect, useState } from 'react';
import type { ContractMode, OpenPosition } from '../lib/types';

type Trades = Record<string, OpenPosition>;

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** Today's trades and limits, saved in this browser for each account. */
export function useSession(positions: OpenPosition[], accountId: string) {
  const key = `session:${accountId}:${new Date().toDateString()}`;
  const [day, setDay] = useState<{ key: string; trades: Trades }>({ key: '', trades: {} });
  const [limits, setLimits] = useState({ loss: '', count: '' });

  useEffect(() => setLimits(read('session-limits', { loss: '', count: '' })), []);
  useEffect(() => setDay({ key, trades: read<Trades>(key, {}) }), [key]);
  useEffect(() => {
    if (day.key !== key) return;
    // With no open trades Deriv sends an empty record, so skip incomplete ones.
    const fresh = positions.filter(p => p.contract_id && p.contract_type);
    if (!fresh.length) return;
    const trades = { ...day.trades };
    fresh.forEach(p => (trades[p.contract_id] = p));
    write(key, trades);
    setDay({ key, trades });
  }, [positions, key, day.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = Object.values(day.trades).sort((a, b) => b.date_start - a.date_start);
  const net = list.reduce((sum, p) => sum + (p.is_sold ? Number(p.profit) : 0), 0);
  const atRisk = list.reduce((sum, p) => sum + (p.is_sold ? 0 : Number(p.buy_price)), 0);

  return {
    list,
    net,
    limits,
    setLimit(name: 'loss' | 'count', value: string) {
      const next = { ...limits, [name]: value };
      setLimits(next);
      write('session-limits', next);
    },
    blockReason(stake: number): string | null {
      if (Number(limits.count) > 0 && list.length >= Number(limits.count))
        return 'You have reached your trade limit for today.';
      if (Number(limits.loss) > 0 && Math.max(0, -net) + atRisk + stake > Number(limits.loss))
        return 'This trade could take you past your loss limit for today.';
      return null;
    },
  };
}

export function winChance(mode: ContractMode, digit: number) {
  return {
    DIGITMATCH: 10,
    DIGITDIFF: 90,
    DIGITOVER: (9 - digit) * 10,
    DIGITUNDER: digit * 10,
    DIGITEVEN: 50,
    DIGITODD: 50,
  }[mode];
}

interface Props {
  session: ReturnType<typeof useSession>;
  chance: number;
  stake: number;
  payout?: number;
}

export function TradeResults({ session, chance, stake, payout }: Props) {
  const { list, net, limits, setLimit } = session;
  const blocked = session.blockReason(stake);
  const box = 'rounded-lg border border-border p-3 text-sm';
  const field = 'mt-1 w-full rounded-md border border-border bg-background px-2 py-1';

  return (
    <div className="flex flex-col gap-3">
      <div className={box}>
        <div className="flex justify-between">
          <span>Today on this device</span>
          <span className={`font-bold ${net < 0 ? 'text-red-500' : ''}`}>
            {net > 0 ? '+' : ''}
            {net.toFixed(2)} · {list.length} trades
          </span>
        </div>
        <div className="mt-2 flex gap-2">
          {(['loss', 'count'] as const).map(name => (
            <label key={name} className="flex-1 text-xs text-muted-foreground">
              {name === 'loss' ? 'Loss limit' : 'Trade limit'}
              <input
                className={field}
                type="number"
                min="0"
                placeholder="None"
                value={limits[name]}
                onChange={e => setLimit(name, e.target.value)}
              />
            </label>
          ))}
        </div>
        {blocked && <p className="mt-2 font-bold text-red-500">Buying paused. {blocked}</p>}
      </div>

      <div className={box}>
        <p>Win chance: about {chance}%</p>
        {!!payout && (
          <p>Break-even needs: {((stake / payout) * 100).toFixed(1)}%</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Digit percentages show past ticks. They don’t predict the next digit. Trading can lose
          money.
        </p>
      </div>

      {list.length > 0 && (
        <div className={box} aria-live="polite">
          <p className="mb-2 text-xs text-muted-foreground">Your latest trades</p>
          {list.slice(0, 5).map(p => {
            const profit = Number(p.profit);
            return (
              <div key={p.contract_id} className="flex justify-between gap-3 py-1">
                <span>
                  {p.contract_type.replace('DIGIT', '')} {p.barrier ?? ''} · {p.buy_price}{' '}
                  {p.currency}
                </span>
                <span
                  className={`font-bold ${!p.is_sold ? 'text-muted-foreground' : profit > 0 ? 'text-green-500' : 'text-red-500'}`}
                >
                  {!p.is_sold
                    ? `Running, pays ${p.payout}`
                    : `${profit > 0 ? 'Won +' : 'Lost '}${profit.toFixed(2)}`}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <details className={box}>
        <summary className="cursor-pointer">Help: how each trade works</summary>
        <p className="mt-2">Matches / Differs: the last digit is, or isn’t, your digit.</p>
        <p>Over / Under: the last digit is higher, or lower, than your digit.</p>
        <p>Even / Odd: the last digit is even, or odd.</p>
        <p className="mt-2">The last digit is taken from the final tick of the trade.</p>
      </details>
    </div>
  );
}
