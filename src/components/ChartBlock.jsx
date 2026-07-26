import './ChartBlock.css'

const PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', '#0ea5e9']
const WIDTH = 640
const HEIGHT = 300
const PADDING = { top: 28, right: 16, bottom: 36, left: 12 }

function ChartBlock({ spec, raw }) {
  const isValid =
    spec &&
    (spec.type === 'bar' || spec.type === 'line') &&
    Array.isArray(spec.categories) &&
    spec.categories.length > 0 &&
    Array.isArray(spec.series) &&
    spec.series.length > 0

  if (!isValid) {
    if (raw) {
      // eslint-disable-next-line no-console
      console.warn('[Chart] Could not parse chart block, skipping render:', raw)
    }
    return null
  }

  const { type, title, unit, categories, series } = spec
  const plotW = WIDTH - PADDING.left - PADDING.right
  const plotH = HEIGHT - PADDING.top - PADDING.bottom

  const allValues = series.flatMap((s) => (s.data || []).map(Number).filter((n) => !Number.isNaN(n)))
  const maxValue = Math.max(0, ...allValues)
  const minValue = Math.min(0, ...allValues)
  const range = maxValue - minValue || 1

  const yFor = (v) => PADDING.top + plotH - ((v - minValue) / range) * plotH
  const xStep = plotW / categories.length
  const baseline = yFor(0)

  return (
    <figure className="chart-block">
      <figcaption>
        {title}
        {unit && <span className="chart-unit"> ({unit})</span>}
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={title}>
        <line
          x1={PADDING.left}
          x2={WIDTH - PADDING.right}
          y1={baseline}
          y2={baseline}
          className="chart-axis"
        />

        {categories.map((cat, i) => (
          <text
            key={cat}
            x={PADDING.left + xStep * i + xStep / 2}
            y={HEIGHT - 12}
            textAnchor="middle"
            className="chart-tick"
          >
            {cat}
          </text>
        ))}

        {type === 'line'
          ? series.map((s, si) => {
              const points = (s.data || [])
                .map((v, i) => `${PADDING.left + xStep * i + xStep / 2},${yFor(Number(v) || 0)}`)
                .join(' ')
              return (
                <g key={s.name}>
                  <polyline
                    points={points}
                    fill="none"
                    stroke={PALETTE[si % PALETTE.length]}
                    strokeWidth="2.5"
                  />
                  {(s.data || []).map((v, i) => (
                    <circle
                      key={i}
                      cx={PADDING.left + xStep * i + xStep / 2}
                      cy={yFor(Number(v) || 0)}
                      r="3.5"
                      fill={PALETTE[si % PALETTE.length]}
                    />
                  ))}
                </g>
              )
            })
          : series.map((s, si) => {
              const groupW = xStep * 0.64
              const barW = groupW / series.length
              return (s.data || []).map((v, i) => {
                const val = Number(v) || 0
                const x = PADDING.left + xStep * i + (xStep - groupW) / 2 + barW * si
                const y = val >= 0 ? yFor(val) : baseline
                const h = Math.abs(yFor(val) - baseline)
                return (
                  <rect
                    key={`${s.name}-${i}`}
                    x={x}
                    y={y}
                    width={Math.max(barW - 4, 2)}
                    height={Math.max(h, 1)}
                    fill={PALETTE[si % PALETTE.length]}
                    rx="3"
                  />
                )
              })
            })}
      </svg>
      <div className="chart-legend">
        {series.map((s, si) => (
          <span className="chart-legend-item" key={s.name}>
            <span className="chart-swatch" style={{ background: PALETTE[si % PALETTE.length] }} />
            {s.name}
          </span>
        ))}
      </div>
    </figure>
  )
}

export default ChartBlock
