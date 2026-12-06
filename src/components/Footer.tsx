import type { PageSection } from './Header'

interface FooterProps {
  onNavigate?: (section: PageSection) => void
}

export function Footer({ onNavigate }: FooterProps) {
  const jump = (section: PageSection) => {
    if (onNavigate) onNavigate(section)
  }

  return (
    <footer className="site-footer" id="footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <div className="team-badge">
              <span className="status-dot" />
              <span>Paradox</span>
            </div>
            <h3 className="display" style={{ fontSize: 'clamp(1.4rem, 2.4vw, 2rem)', marginBottom: '0.65rem' }}>
              A Message From 2126
            </h3>
            <p style={{ color: 'var(--ink-muted)', maxWidth: '42ch', lineHeight: 1.6, fontSize: 'var(--text-sm)' }}>
              Public cross-century communication portal preserving verified transmissions received in 2026 from the year 2126.
            </p>
          </div>

          <div>
            <p className="footer-label">Team Members</p>
            <ul className="footer-members">
              <li>Prajwal M D</li>
              <li>Prathik M</li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>© 2026 Team Paradox — Prajwal M D &amp; Prathik M · COGNEX UI/UX Design Battle (PS-04)</span>
          <button type="button" style={{ color: 'var(--c-cyan)' }} onClick={() => jump('portal')}>
            ↑ RETURN TO CARRIER LOCK
          </button>
        </div>
      </div>
    </footer>
  )
}
