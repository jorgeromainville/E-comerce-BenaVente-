import { formatShortDay, maxSalesRevenue, salesBarPercent } from '../../logic/admin.ts';
import { formatCents, toCents } from '../../logic/money.ts';
import type { DashboardStats } from '../../lib/types';

interface SalesDayChartProps {
  days: DashboardStats['salesByDay'];
}

export function SalesDayChart({ days }: SalesDayChartProps) {
  const max = maxSalesRevenue(days);

  return (
    <div
      className="flex h-44 items-end gap-1.5 sm:gap-3"
      role="img"
      aria-label="Ingresos de los últimos 7 días en soles"
    >
      {days.map((day) => {
        const percent = salesBarPercent(day.revenuePEN, max);
        const amount = formatCents(toCents(day.revenuePEN), 'PEN').replace('S/ ', 'S/');
        const hasRevenue = day.revenuePEN > 0;
        return (
          <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="max-w-full truncate text-[9px] leading-none font-semibold tabular-nums text-tinta/60 sm:text-[11px]">
              {hasRevenue ? amount : '\u00a0'}
            </span>
            <div className="flex min-h-0 w-full flex-1 items-end justify-center">
              <div
                className={`w-full max-w-10 rounded-t-lg ${
                  hasRevenue ? 'bg-cobalto' : 'bg-tinta/8'
                }`}
                style={{ height: `${hasRevenue ? percent : 6}%` }}
                title={`${day.date}: ${amount} (${day.count} ${
                  day.count === 1 ? 'venta' : 'ventas'
                })`}
              />
            </div>
            <span className="text-[11px] font-medium whitespace-nowrap text-tinta/60">
              {formatShortDay(day.date)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
