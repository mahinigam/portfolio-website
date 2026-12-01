import type { MetricTuple } from '../types/portfolio'

interface MetricsProps {
  metrics: readonly MetricTuple[]
  variant?: 'band' | 'rows'
}

export default function Metrics({ metrics, variant = 'band' }: MetricsProps) {
  if (variant === 'rows') {
    return (
      <dl className="border-t border-line">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-6 border-b border-line py-2.5"
          >
            <dt className="font-display text-[12px] text-muted">{label}</dt>
            <dd className="data-face tabular text-right text-[12px] text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <dl className="grid grid-cols-2 border-t border-line md:grid-cols-4">
      {metrics.map(([label, value]) => (
        <div key={label} className="border-b border-line py-4 pr-4 md:border-b-0 md:border-r md:last:border-r-0 md:pl-4 md:first:pl-0">
          <dd className="font-display text-[19px] font-medium leading-tight tracking-[-0.02em] text-ink">
            {value}
          </dd>
          <dt className="mt-1.5 font-display text-[12px] text-muted">{label}</dt>
        </div>
      ))}
    </dl>
  )
}
