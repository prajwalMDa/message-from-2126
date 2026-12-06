import { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, FolderOpen } from 'lucide-react'
import { soundEngine } from '../audio/soundEngine'
import { BOTS, TRANSMISSION_FILES, type BotId, type TransmissionFile } from '../data/transmissions'

interface FloatingFolderRailProps {
  activeBot: BotId
  activeFile: TransmissionFile
  railOpen?: boolean
  onOpenFile: (file: TransmissionFile) => void
}

export function FloatingFolderRail({ activeBot, activeFile, railOpen = true, onOpenFile }: FloatingFolderRailProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false })

  // Strictly isolate files to the currently active messenger (VECTOR hides LYRA files & vice versa)
  const visibleFiles = TRANSMISSION_FILES.filter((f) => f.botId === activeBot)
  const activeBotInfo = BOTS[activeBot]

  // Auto-center active folder smoothly inside rail when opened or switched
  useEffect(() => {
    if (!railOpen) return
    const track = trackRef.current
    if (!track) return
    const activeEl = track.querySelector<HTMLElement>(`[data-file-id="${activeFile.id}"]`)
    if (activeEl) {
      const targetLeft = activeEl.offsetLeft - (track.clientWidth - activeEl.offsetWidth) / 2
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    }
  }, [activeFile.id, activeBot, railOpen])

  const scrollByStep = (dir: -1 | 1) => {
    const track = trackRef.current
    if (!track) return
    soundEngine.playClick()
    track.scrollBy({ left: dir * 280, behavior: 'smooth' })
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const track = trackRef.current
    if (!track) return
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: track.scrollLeft,
      moved: false,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current
    if (!track || !dragState.current.active) return
    const dx = e.clientX - dragState.current.startX
    if (Math.abs(dx) > 12) dragState.current.moved = true
    track.scrollLeft = dragState.current.scrollLeft - dx
  }

  const handlePointerUp = () => {
    dragState.current.active = false
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const track = trackRef.current
    if (!track) return
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault()
      track.scrollLeft += e.deltaY * 0.9
    }
  }

  return (
    <div className="classified-rail-wrap">
      {/* Navigation Arrows (desktop) */}
      <div className="classified-rail-controls">
        <div className="rail-arrow-group">
          <button
            type="button"
            className="rail-arrow-btn"
            onClick={() => scrollByStep(-1)}
            aria-label="Scroll folders left"
            data-tooltip="Scroll Left"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="rail-arrow-btn"
            onClick={() => scrollByStep(1)}
            aria-label="Scroll folders right"
            data-tooltip="Scroll Right"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Horizontal Floating Classified Folders Stream */}
      <div
        ref={trackRef}
        className="classified-folder-track"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        role="tablist"
        aria-label={`${activeBotInfo.callsign} classified folders`}
      >
        {visibleFiles.map((file, idx) => {
          const isActive = file.id === activeFile.id
          const bot = BOTS[file.botId]
          const isCyan = file.botId === 'vector'

          return (
            <button
              key={file.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-file-id={file.id}
              className={`classified-folder ${isCyan ? 'classified-folder--cyan' : 'classified-folder--amber'} ${isActive ? 'classified-folder--active' : ''}`}
              style={{
                transitionDelay: railOpen ? `${idx * 42}ms` : '0ms',
              }}
              onClick={() => {
                if (dragState.current.moved) return
                onOpenFile(file)
              }}
              onMouseEnter={() => soundEngine.playHover()}
              data-tooltip={`Open ${file.code} (${bot.callsign})`}
            >
              <div
                className="classified-folder__tab mono"
                style={
                  isActive
                    ? { background: bot.accentHex, color: '#06080c' }
                    : undefined
                }
              >
                <FolderOpen size={11} />
                <span>{file.code}</span>
              </div>

              <div className="classified-folder__body">
                <div className="classified-folder__top mono">
                  <span style={{ color: bot.accentHex }}>{file.domain}</span>
                  <span>{file.yearMilestone}</span>
                </div>
                <strong className="classified-folder__title">{file.title}</strong>
                <div className="classified-folder__bottom mono">
                  <span>{bot.callsign}</span>
                  <span>{file.integrity}%</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
