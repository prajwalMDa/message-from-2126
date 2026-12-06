interface ReticleRingsProps {
  opened: boolean
  lightTheme?: boolean
}

export function ReticleRings({ opened, lightTheme = true }: ReticleRingsProps) {
  const stroke = lightTheme ? 'rgba(20, 25, 35, 0.24)' : 'rgba(242, 240, 234, 0.22)'
  const accent = '#00F0B5'

  return (
    <div className={`reticle-rings ${opened ? 'reticle-rings--opened' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 600 600" className="reticle-rings__svg">
        {/* Outer rotating dashed ring */}
        <circle
          cx="300"
          cy="300"
          r="276"
          fill="none"
          stroke={stroke}
          strokeWidth="1"
          strokeDasharray="4 10"
          className="reticle-spin-slow"
        />

        {/* Dual concentric century arcs */}
        <path
          d="M 74 300 A 226 226 0 0 1 300 74"
          fill="none"
          stroke={stroke}
          strokeWidth="1.4"
          className="reticle-spin-med"
        />
        <path
          d="M 526 300 A 226 226 0 0 1 300 526"
          fill="none"
          stroke={accent}
          strokeOpacity="0.55"
          strokeWidth="1.4"
          className="reticle-spin-med"
        />

        {/* Inner targeting brackets */}
        <path
          d="M 135 215 A 185 185 0 0 1 215 135"
          fill="none"
          stroke={stroke}
          strokeWidth="2"
        />
        <path
          d="M 465 385 A 185 185 0 0 1 385 465"
          fill="none"
          stroke={stroke}
          strokeWidth="2"
        />

        {/* Crosshair ticks */}
        <line x1="300" y1="16" x2="300" y2="38" stroke={accent} strokeWidth="1.5" />
        <line x1="300" y1="562" x2="300" y2="584" stroke={accent} strokeWidth="1.5" />
        <line x1="16" y1="300" x2="38" y2="300" stroke={stroke} strokeWidth="1.5" />
        <line x1="562" y1="300" x2="584" y2="300" stroke={stroke} strokeWidth="1.5" />
      </svg>
    </div>
  )
}
