import { useId, useState } from 'react'

/*
 * SalesChart — a "heavy" widget that is code-split with React.lazy().
 * It lives in its own file so Vite emits it as a separate chunk that is only
 * downloaded when <SalesChart /> is rendered for the first time.
 * (React.lazy requires a DEFAULT export.)
 */

const DATA = [
  { month: 'Jan', value: 42 },
  { month: 'Feb', value: 51 },
  { month: 'Mar', value: 47 },
  { month: 'Apr', value: 63 },
  { month: 'May', value: 58 },
  { month: 'Jun', value: 71 },
  { month: 'Jul', value: 66 },
  { month: 'Aug', value: 79 },
  { month: 'Sep', value: 74 },
  { month: 'Oct', value: 88 },
  { month: 'Nov', value: 93 },
  { month: 'Dec', value: 101 },
]

const WIDTH = 360
const HEIGHT = 160
const CHART_BOTTOM = 136
const SLOT = WIDTH / DATA.length
const BAR = 16

export default function SalesChart() {
  const [active, setActive] = useState(null)
  // SVG ids are global to the document — useId keeps gradients unique if the chart renders twice.
  const gradientId = `sales-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const max = Math.max(...DATA.map((d) => d.value))
  const total = DATA.reduce((sum, d) => sum + d.value, 0)
  const highlighted = active === null ? null : DATA[active]

  return (
    <div className="stack-sm fade-in">
      <div className="row between">
        <div>
          <div className="tiny subtle">Revenue · FY 2026</div>
          <div className="bold tabular" style={{ fontSize: 22 }}>
            {highlighted ? `₹${highlighted.value} L · ${highlighted.month}` : `₹${total} L`}
          </div>
        </div>
        <span className="badge" data-tone="green">
          ▲ 18.4%
        </span>
      </div>

      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width="100%" role="img" aria-label="Monthly revenue bar chart">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1="0"
            x2={WIDTH}
            y1={CHART_BOTTOM - ratio * 120}
            y2={CHART_BOTTOM - ratio * 120}
            stroke="currentColor"
            strokeOpacity="0.08"
            strokeDasharray="3 4"
          />
        ))}

        {DATA.map((d, i) => {
          const h = (d.value / max) * 120
          const x = i * SLOT + (SLOT - BAR) / 2
          return (
            <g key={d.month} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} style={{ cursor: 'pointer' }}>
              <rect x={i * SLOT} y="0" width={SLOT} height={HEIGHT} fill="transparent" />
              <rect
                x={x}
                y={CHART_BOTTOM - h}
                width={BAR}
                height={h}
                rx="5"
                fill={`url(#${gradientId})`}
                opacity={active === null || active === i ? 1 : 0.35}
                style={{ transition: 'opacity 0.2s' }}
              />
              <text x={x + BAR / 2} y={HEIGHT - 6} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.5">
                {d.month}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
