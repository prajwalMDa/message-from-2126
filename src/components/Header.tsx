import { useEffect, useState } from 'react'
import { Lock, Maximize2, Menu, Minimize2, X } from 'lucide-react'
import { EqualizerCanvas } from './EqualizerCanvas'
import { soundEngine } from '../audio/soundEngine'

export type PageSection = 'portal' | 'messages' | 'discoveries' | 'origin' | 'decode'

interface HeaderProps {
  activeSection: PageSection
  onNavigate: (section: PageSection) => void
  audioEnabled: boolean
  audioLocked?: boolean
  onToggleAudio: () => void
  lightTheme?: boolean
  locked?: boolean
  onLockedAttempt?: () => void
}

const NAV_ITEMS: { id: PageSection; label: string }[] = [
  { id: 'portal', label: 'Portal' },
  { id: 'discoveries', label: 'Discoveries' },
  { id: 'origin', label: 'The Story' },
  { id: 'decode', label: 'Decode' },
]

export function Header({
  activeSection,
  onNavigate,
  audioEnabled,
  audioLocked = false,
  onToggleAudio,
  lightTheme = false,
  locked = false,
  onLockedAttempt,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    syncFs()
    document.addEventListener('fullscreenchange', syncFs)
    return () => document.removeEventListener('fullscreenchange', syncFs)
  }, [])

  const toggleFullscreen = async () => {
    soundEngine.playClick()
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen denial in restricted embed contexts
    }
  }

  const handleNav = (id: PageSection) => {
    if (locked && id !== 'portal') {
      soundEngine.playClick()
      setMenuOpen(false)
      onLockedAttempt?.()
      return
    }
    soundEngine.playClick()
    onNavigate(id)
    setMenuOpen(false)
  }

  return (
    <>
      <header className={`site-header ${lightTheme ? 'site-header--light' : ''}`}>
        <div className="container site-header__inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => handleNav('portal')}
            data-tooltip="2126 Relay"
            onMouseEnter={() => soundEngine.playHover()}
          >
            <span className="brand-mark__rune">21</span>
            <span>A MESSAGE FROM 2126</span>
          </button>

          <nav className="header-nav" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const isItemLocked = locked && item.id !== 'portal'
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`header-nav__link ${activeSection === item.id ? 'header-nav__link--active' : ''} ${isItemLocked ? 'header-nav__link--locked' : ''}`}
                  onClick={() => handleNav(item.id)}
                  onMouseEnter={() => soundEngine.playHover()}
                  aria-disabled={isItemLocked}
                  data-tooltip={isItemLocked ? 'Press SPACE to unlock' : undefined}
                >
                  {isItemLocked && <Lock size={10} strokeWidth={2.2} className="nav-lock-icon" aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`audio-pill ${audioLocked ? 'audio-pill--locked' : ''}`}
              onClick={onToggleAudio}
              onMouseEnter={() => soundEngine.playHover()}
              aria-disabled={audioLocked}
              data-tooltip={
                audioLocked
                  ? 'Voice Locked Active'
                  : audioEnabled
                    ? 'Mute Audio'
                    : 'Enable Audio'
              }
              aria-label={
                audioLocked
                  ? 'Voice locked active during story'
                  : audioEnabled
                    ? 'Mute audio'
                    : 'Enable audio'
              }
            >
              <EqualizerCanvas active={audioLocked || audioEnabled} lightMode={lightTheme} />
              {audioLocked && <Lock size={10} strokeWidth={2.2} className="audio-pill__lock" aria-hidden="true" />}
            </button>

            <button
              type="button"
              className="btn-chamfer"
              data-tooltip={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Cinema Fullscreen Mode'}
              aria-pressed={isFullscreen}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                void toggleFullscreen()
              }}
            >
              {isFullscreen ? <Minimize2 size={13} strokeWidth={2.2} /> : <Maximize2 size={13} strokeWidth={2.2} />}
              <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => {
                soundEngine.playClick()
                setMenuOpen((prev) => !prev)
              }}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
              <span>{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile Navigation">
          <div className="mobile-drawer__links">
            {NAV_ITEMS.map((item) => {
              const isItemLocked = locked && item.id !== 'portal'
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-drawer__link ${activeSection === item.id ? 'mobile-drawer__link--active' : ''} ${isItemLocked ? 'mobile-drawer__link--locked' : ''}`}
                  onClick={() => handleNav(item.id)}
                  aria-disabled={isItemLocked}
                >
                  {isItemLocked && <Lock size={14} strokeWidth={2} className="nav-lock-icon" aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <button
              type="button"
              className="btn-chamfer"
              onClick={() => {
                void toggleFullscreen()
                setMenuOpen(false)
              }}
              aria-pressed={isFullscreen}
              style={{ width: '100%' }}
            >
              {isFullscreen ? <Minimize2 size={13} strokeWidth={2.2} /> : <Maximize2 size={13} strokeWidth={2.2} />}
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
            </button>
            <p className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              TEAM PARADOX · PRAJWAL M D &amp; PRATHIK M
            </p>
          </div>
        </div>
      )}
    </>
  )
}
