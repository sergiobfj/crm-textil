// Grafismo autoral do piloto. A alternância dos cruzamentos representa uma trama real.
// Não é uma variação do logotipo oficial. Cores herdadas dos tokens da autenticação.
export function AuthWeave() {
  const warp = [
    { x: 115, start: 290 },
    { x: 245, start: 170 },
    { x: 375, start: 210 },
    { x: 505, start: 220 },
    { x: 635, start: 40 },
    { x: 765, start: -100 },
  ]
  const weft = [420, 550, 680, 810, 940, 1070]
  const bandWidth = 86

  function warpBand(thread, index, y, height, key) {
    return (
      <g key={key}>
        <rect x={thread.x} y={y} width={bandWidth} height={height} fill={index === 3 ? 'var(--orange)' : 'var(--ink)'} />
        <rect x={thread.x} y={y} width={bandWidth} height={height} fill="url(#auth-warp-grain)" />
      </g>
    )
  }

  return (
    <svg className="auth-weave" viewBox="0 0 800 1000" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="auth-warp-grain" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M2 0V7" stroke="var(--cream)" strokeOpacity=".38" />
        </pattern>
        <pattern id="auth-weft-grain" width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 2H7" stroke="var(--ink)" strokeOpacity=".3" />
        </pattern>
      </defs>
      <g transform="rotate(-28 440 620)">
        {warp.map((thread, index) => warpBand(thread, index, thread.start, 1400, `warp-${index}`))}
        {weft.map((y, index) => (
          <g key={`weft-${index}`}>
            <rect x={index === 0 ? 60 : -180} y={y} width="1300" height={bandWidth} fill="var(--mint)" />
            <rect x={index === 0 ? 60 : -180} y={y} width="1300" height={bandWidth} fill="url(#auth-weft-grain)" />
          </g>
        ))}
        {weft.flatMap((y, row) => warp.map((thread, col) => (
          (row + col) % 2 === 0 ? warpBand(thread, col, y - 1, bandWidth + 2, `cross-${row}-${col}`) : null
        )))}
      </g>
    </svg>
  )
}
