import { palette } from '../model/validation'
import { useChecks } from '../state/checks'

export function ChecksPlan() {
  const { zones, strips } = useChecks()
  return (
    <g pointerEvents="none">
      {palette.map((color, k) => (
        <path
          key={color}
          fill={color}
          opacity=".6"
          d={strips
            .filter(r => r.level === k)
            .map(r => 'M' + r.x + ' ' + r.y + 'h' + r.w + 'v' + r.d + 'h-' + r.w + 'Z')
            .join('')}
        />
      ))}
      {zones.map((z, k) => (
        <polygon
          key={k}
          points={z.poly.map(p => p.x + ',' + p.y).join(' ')}
          fill="currentColor"
          fillOpacity=".27"
          stroke="currentColor"
          strokeWidth="12"
          strokeDasharray="36 16"
          color={z.conflicts.length ? '#cb273c' : '#385bd0'}
        />
      ))}
    </g>
  )
}
