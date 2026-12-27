import { Activity, Info } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActivityMonthBucket, EventTypeCount } from '../../types/github';

export interface ActivityChartProps {
  timeline: ActivityMonthBucket[];
  eventTypeList: EventTypeCount[];
  totalEventsCount: number;
}

function ActivityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ActivityMonthBucket }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0]?.payload;
  if (!bucket) return null;

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs shadow-[var(--shadow-md)]">
      <p className="font-semibold text-[var(--text-primary)]">{bucket.monthKey}</p>
      <div className="mt-1 space-y-0.5 font-mono-data text-[11px] text-[var(--text-secondary)] tabular-nums">
        <p className="text-[var(--accent)]">
          Repos pushed: {bucket.pushedRepoCount}
        </p>
        <p>Public events: {bucket.eventCount}</p>
      </div>
    </div>
  );
}

export function ActivityChart({
  timeline,
  eventTypeList,
  totalEventsCount,
}: ActivityChartProps) {
  const maxEventCount = Math.max(1, ...eventTypeList.map((e) => e.count));

  return (
    <section
      aria-labelledby="activity-chart-heading"
      className="dp-surface flex h-full flex-col p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2
            id="activity-chart-heading"
            className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
          >
            <Activity className="h-4 w-4 text-[var(--status-live)]" aria-hidden="true" />
            Activity &amp; Push Timeline
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            12-month repository push recency (<code className="font-mono-data">pushed_at</code>) &amp; 30-day public events
          </p>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono-data text-[11px] text-[var(--text-secondary)] tabular-nums">
          {totalEventsCount} recent events
        </span>
      </div>

      {/* 12-Month Pushed At Area Chart */}
      <div className="h-[230px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={timeline}
            margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="dpPushGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border-subtle)"
              vertical={false}
              opacity={0.6}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<ActivityTooltip />} />
            <Area
              type="monotone"
              dataKey="pushedRepoCount"
              name="Repos pushed"
              stroke="var(--accent)"
              strokeWidth={2}
              fill="url(#dpPushGradient)"
              activeDot={{ r: 5, fill: 'var(--accent)', stroke: 'var(--bg-surface)', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* 30-day Public Events Breakdown */}
      <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Recent Public Events (Last 30 Days)
        </h3>

        {eventTypeList.length === 0 ? (
          <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs text-[var(--text-secondary)]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              No public events returned in GitHub&apos;s rolling 30-day events window. The 12-month{' '}
              <code className="font-mono-data">pushed_at</code> chart above still tracks when repositories were last updated.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {eventTypeList.slice(0, 6).map((evt) => {
              const pct = Math.max(4, Math.round((evt.count / maxEventCount) * 100));
              return (
                <div
                  key={evt.type}
                  className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--text-primary)]">
                      {evt.label}
                    </span>
                    <span className="font-mono-data text-[var(--text-secondary)] tabular-nums">
                      {evt.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-hover)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
